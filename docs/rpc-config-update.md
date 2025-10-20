# RPC 配置更新说明

## 📅 更新日期
2025-10-20

## 📝 更新内容

根据文档 `D:\zhou1\code\10.11\app-134\docs\TEAM_LEADER_ORDER_API_FRONTEND_GUIDE(3).md` 中的配置，对项目中的 RPC 和合约地址进行了统一更新。

## 🔄 变更详情

### 1. USDT 合约地址更新

**文件：** `constants/rpc.ts`

**变更前：**
```javascript
life: '0x8BdCaeaBe4cc30C3F32510880f310044f34DA3F3'
```

**变更后：**
```javascript
life: '0xB9c04De2803d668277271eBcaE7239161fDAdEb1'
```

### 2. 新增 Escrow 托管合约地址

**文件：** `constants/rpc.ts`

```javascript
export const ESCROW_CONTRACT_ADDRESS = '0x5cAb4FeAbe4538F79F4519137F39e181C70D7D43';
```

### 3. 新增 C2C API 配置

**文件：** `constants/rpc.ts`

```javascript
export const C2C_API_CONFIG = {
  BASE_URL: 'https://life-mainnet.com/ctoc/v1/team-leader',
  ENDPOINTS: {
    ORDERS: '/orders',                    // 创建卖单
    BUY_ORDERS: '/buy-orders',           // 创建买单
    PAYMENT_METHODS: '/payment-methods', // 获取收款方式
  }
};
```

### 4. 新增 Escrow 合约 ABI

**文件：** `constants/rpc.ts`

添加了完整的 Escrow 合约 ABI，包含以下方法：
- `lockFunds` - 锁定 LIF 原生币
- `lockERC20Funds` - 锁定 ERC20 代币（如 USDT）
- `getContractLIFBalance` - 查询合约 LIF 余额
- `getContractERC20Balance` - 查询合约 ERC20 余额

### 5. 新增 ERC20 标准 ABI

**文件：** `constants/rpc.ts`

添加了 ERC20 标准 ABI，包含以下方法：
- `approve` - 授权
- `allowance` - 查询授权额度
- `balanceOf` - 查询余额
- `transfer` - 转账
- `decimals` - 查询精度
- `symbol` - 查询符号

### 6. 更新硬编码地址引用

**文件：** `app/(tabs)/index.tsx`

- 导入 `USDT_CONTRACTS` 常量
- 移除硬编码的 USDT 地址，改为使用 `USDT_CONTRACTS[actualChain]`

**变更前：**
```javascript
const usdtAddresses = {
  life: '0x8BdCaeaBe4cc30C3F32510880f310044f34DA3F3',
  ethereum: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
  bsc: '0x55d398326f99059fF775485246999027B3197955'
};
const defaultUsdtToken = {
  address: usdtAddresses[actualChain],
  // ...
};
```

**变更后：**
```javascript
import { CHAINS, DEFAULT_TOKENS, TokenInfo, USDT_CONTRACTS } from '@/constants/rpc';

const defaultUsdtToken = {
  address: USDT_CONTRACTS[actualChain],
  // ...
};
```

## 📊 配置速查表

| 项目 | 值 |
|-----|---|
| Life 链 RPC URL | `https://life-mainnet.com` |
| Life 链 USDT 合约 | `0xB9c04De2803d668277271eBcaE7239161fDAdEb1` |
| Escrow 托管合约 | `0x5cAb4FeAbe4538F79F4519137F39e181C70D7D43` |
| C2C API 基础 URL | `https://life-mainnet.com/ctoc/v1/team-leader` |

## 🎯 影响范围

- ✅ 所有使用 Life 链 USDT 的功能
- ✅ 未来的 C2C 团队长订单功能
- ✅ 代币转账和授权功能

## ⚠️ 重要提示

### USDT 精度配置

根据项目现有配置，Life 链上的 USDT 使用 **18 位小数**（与文档中提到的 6 位小数不同）。

**当前配置：**
```javascript
{
  address: USDT_CONTRACTS.life,
  symbol: 'USDT',
  name: 'Tether USD',
  decimals: 18,  // Life 链上 USDT 是 18 位小数
}
```

如果实际链上 USDT 合约是 6 位小数，需要同步更新：
1. `constants/rpc.ts` 中 `DEFAULT_TOKENS.life` 的 USDT decimals
2. `app/(tabs)/index.tsx` 中的 `usdtDecimals.life` 值

## 🔍 验证方法

可以通过以下方式验证 USDT 合约精度：

```javascript
import { ethers } from 'ethers';
import { USDT_CONTRACTS, ERC20_ABI } from '@/constants/rpc';

const provider = new ethers.JsonRpcProvider('https://life-mainnet.com');
const usdtContract = new ethers.Contract(
  USDT_CONTRACTS.life,
  ERC20_ABI,
  provider
);

const decimals = await usdtContract.decimals();
console.log('Life 链 USDT 精度:', decimals);
```

## 📚 参考文档

- 源文档：`D:\zhou1\code\10.11\app-134\docs\TEAM_LEADER_ORDER_API_FRONTEND_GUIDE(3).md`
- 完整 API 文档：https://life-mainnet.com/docs

## ✅ 测试检查项

- [ ] 验证 USDT 余额查询功能
- [ ] 验证 USDT 转账功能
- [ ] 验证 USDT 授权功能
- [ ] 测试 C2C 订单创建功能（待实现）
- [ ] 确认 USDT 精度配置正确

## 🔗 相关文件

- `constants/rpc.ts` - 主要配置文件
- `app/(tabs)/index.tsx` - 钱包首页
- `utils/blockchain.ts` - 区块链工具函数
- `docs/rpc-config-update.md` - 本文档

