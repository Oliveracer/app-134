# 前端完整购买流程示例（USDT 支付）

本文档给前端照着改造 `testbuy.html` 或其他页面时参考，覆盖了「创建订单 → 授权 USDT → 调用支付合约 → 回传 txHash → 轮询确认」的完整代码路径。示例基于当前线上配置：

- API Base：`https://iaskj.work/api`
- 支付合约（BNB Chain）：`0xD1265089bE1F35CdC21e5b70547Dbacfed713b2C`
- USDT 合约（BNB Chain，18 位小数）：`0x55d398326f99059fF775485246999027B3197955`
- RPC：`https://bsc-mainnet.nodereal.io/v1/a702c428f1ff4b20a63513e180e02ea9`

> **注意**：
> 1. 支付合约 `buyTravelCard` 在新版本中接受 `uint256 amount`，示例也兼容检测到旧版（无参）时自动切换。
> 2. 后端在支付确认后，会立即异步触发资产/佣金发放，并且每分钟再有一次 cron 兜底；在管理后台看到订单状态从 `processing` → `completed` 需要等待资产任务执行完。

---

## 1. 依赖与常量
```ts
import { ethers } from 'ethers';

const CONFIG = {
  API_BASE: 'https://iaskj.work/api',
  RPC_URL: 'https://bsc-mainnet.nodereal.io/v1/a702c428f1ff4b20a63513e180e02ea9',
  CHAIN_ID: '0x38', // BNB Smart Chain
  USDT_ADDRESS: '0x55d398326f99059fF775485246999027B3197955',
  PAYMENT_ADDRESS: '0xD1265089bE1F35CdC21e5b70547Dbacfed713b2C',
  TOKEN_DECIMALS: 18
};

const USDT_ABI = [
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)'
];

const PAYMENT_ABI = [
  'function buyTravelCard(uint256 amount) external',
  'function buyTravelCard() external'
];
```

---

## 2. 工具方法

```ts
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const payload = isJson ? await res.json() : await res.text();

  if (!res.ok) {
    const message = payload?.message || res.statusText || '请求失败';
    const error: any = new Error(message);
    error.code = payload?.code || res.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

function getOrderNo(order: any) {
  return order?.order_no || order?.orderNo || null;
}

function getOrderAmount(order: any) {
  if (!order) return null;
  return order.amount ?? order.totalAmount ?? null;
}
```

---

## 3. 主流程示例

```ts
export async function startTravelCardPurchase(inviteCodeInput: string, shippingInfo: {
  name: string;
  phone: string;
  address: string;
}) {
  if (!window.ethereum) throw new Error('未检测到钱包，请安装 MetaMask');

  // 1. 请求账户并切换到 BNB Chain
  const provider = new ethers.BrowserProvider(window.ethereum);
  await window.ethereum.request({ method: 'eth_requestAccounts' });
  const signer = await provider.getSigner();
  const wallet = await signer.getAddress();

  if ((await window.ethereum.request({ method: 'eth_chainId' })) !== CONFIG.CHAIN_ID) {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: CONFIG.CHAIN_ID }]
    });
  }


  // 3. 创建订单
  const orderRes = await fetchJson(`${CONFIG.API_BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wallet_address: wallet,
      invite_code: inviteCode, (可以先调用接口验证邀请码有效性)
      shipping_name: shippingInfo.name,
      shipping_phone: shippingInfo.phone,
      shipping_address: shippingInfo.address
    })
  });
  const order = orderRes.data;
  const orderNo = getOrderNo(order);
  if (!orderNo) throw new Error('订单号解析失败');

  // 4. 准备链上交互
  const usdt = new ethers.Contract(CONFIG.USDT_ADDRESS, USDT_ABI, signer);
  const payment = new ethers.Contract(CONFIG.PAYMENT_ADDRESS, PAYMENT_ABI, signer);
  const amountValue = getOrderAmount(order);
  if (!amountValue) throw new Error('订单金额不存在');
  const amountParsed = ethers.parseUnits(amountValue.toString(), CONFIG.TOKEN_DECIMALS);

  // 5. 授权 USDT
  const allowance = await usdt.allowance(wallet, CONFIG.PAYMENT_ADDRESS);
  if (allowance < amountParsed) {
    const approveTx = await usdt.approve(CONFIG.PAYMENT_ADDRESS, amountParsed);
    console.log('发送授权交易', approveTx.hash);
    await approveTx.wait();
  }

  // 6. 调用支付合约（兼容带参/无参）
  let useParamVariant = true;
  try {
    await payment.callStatic['buyTravelCard(uint256)'](amountParsed);
  } catch (error: any) {
    const msg = error?.shortMessage || error?.message || '';
    if (msg.includes('missing revert data') || msg.includes('CALL_EXCEPTION')) {
      useParamVariant = false;
    } else {
      throw error;
    }
  }

  if (!useParamVariant) {
    await payment.callStatic['buyTravelCard()']();
  }

  const payTx = useParamVariant
    ? await payment['buyTravelCard(uint256)'](amountParsed)
    : await payment['buyTravelCard()']();
  console.log('支付交易发送', payTx.hash);
  await payTx.wait();

  // 7. 回传交易哈希给后端
  await fetchJson(`${CONFIG.API_BASE}/orders/${orderNo}/confirm-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      buyer_address: wallet,
      payment_tx_hash: payTx.hash,
      paid_amount: Number.parseFloat(amountValue),
      confirmer: 'frontend'
    })
  });

  // 8. 轮询支付状态（默认 1 分钟内确认）
  for (let attempt = 1; attempt <= 30; attempt += 1) {
    await sleep(2000);
    const statusRes = await fetchJson(`${CONFIG.API_BASE}/orders/${orderNo}/payment-status?wallet_address=${wallet}`);
    const status = statusRes.data;
    console.log(`第 ${attempt} 次轮询:`, status.payment_status);
    if (status.payment_status === 'confirmed') {
      console.log('支付已确认，订单状态：', status.order_status);
      break;
    }
  }

  // 9. 可选：拉取订单详情或订单列表更新前端展示
  const detailRes = await fetchJson(`${CONFIG.API_BASE}/orders/${orderNo}?wallet_address=${wallet}`);
  console.log('最新订单详情', detailRes.data);
}
```

---

## 4. 关键行为与提示

1. **授权与支付是两笔交易**：前端应先监听 `approve` 交易完成，再调用合约支付；失败要在 UI 提示。
2. **金额精度**：USDT 在 BNB 链上为 18 位小数，所有 `parseUnits`、金额比较都必须以 18 位为准。后端环境变量 `PAYMENT_TOKEN_DECIMALS` 已改成 18，与前端保持一致。
3. **订单状态回写**：
   - 成功支付后马上看到 `payment_status = confirmed`、`order_status = processing`。
   - 资产/佣金分发由即时触发 + 每分钟 cron 处理，完成后会将订单置为 `completed`，并更新 NFT / ISA / LIF 的状态字段。
4. **错误处理**：
   - `fetchJson` 内部会把错误 message、status code 打印出来，方便定位哪个环节失败。
   - 轮询超时（30 次）需在页面提示用户稍后再查或联系支持，可额外提供“查看订单详情”按钮。
5. **接口防抖**：如果用户重复点击「支付」，后端会返回 `ORDER_ALREADY_EXISTS`，前端应提示有待支付订单并跳转到订单列表。

---

## 5. 给前端联调的建议

- 在集成前先使用 `testbuy.html` 验证钱包、RPC、合约配置完全可用。
- 集成到正式页面时，把上述函数拆分为多个步骤（创建订单、执行支付、轮询状态），便于更新进度条或提示。
- 保留日志或 toast，尤其是 `txHash`，方便用户扫码或前往 BscScan 查看交易详情。
- 若需要测试网演练，可改成对应的 RPC、合约地址，并将 `CHAIN_ID` 调整到测试链。

---

这个示例覆盖按钮点击后的全部动作，前端同学可以复制 `startTravelCardPurchase` 里的逻辑嵌入业务组件，同时结合自身状态管理/提示方案做 UI 优化。***
