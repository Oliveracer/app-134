import { CHAINS, TokenInfo } from '../constants/rpc';
import { ethers } from 'ethers';

// ERC20 ABI（简化版）
const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function balanceOf(address) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
];

// 获取原生代币余额
export async function getNativeBalance(chainKey: string, address: string): Promise<string> {
  const chain = CHAINS[chainKey];
  if (!chain) throw new Error('不支持的链');

  try {
    const response = await fetch(chain.rpcUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_getBalance',
        params: [address, 'latest'],
        id: 1,
      }),
    });

    const data = await response.json();

    if (data.result) {
      const balanceInWei = BigInt(data.result);
      const balanceInEth = Number(balanceInWei) / Math.pow(10, chain.decimals);
      return balanceInEth.toFixed(6);
    }

    throw new Error('获取余额失败: 无效响应');
  } catch (error) {
    console.error(`获取${chain.name}余额失败:`, error);
    throw error; // 重新抛出异常，让调用者处理
  }
}

// 获取ERC20代币余额
export async function getTokenBalance(
  chainKey: string,
  tokenAddress: string,
  walletAddress: string,
  decimals: number
): Promise<string> {
  const chain = CHAINS[chainKey];
  if (!chain) throw new Error('不支持的链');

  try {
    // 构建 balanceOf 调用数据
    const data = '0x70a08231000000000000000000000000' + walletAddress.slice(2).padStart(40, '0');

    const response = await fetch(chain.rpcUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_call',
        params: [
          {
            to: tokenAddress,
            data: data,
          },
          'latest',
        ],
        id: 1,
      }),
    });

    const result = await response.json();

    if (result.result && result.result !== '0x') {
      const balanceInWei = BigInt(result.result);
      const balance = Number(balanceInWei) / Math.pow(10, decimals);
      return balance.toFixed(6);
    }

    throw new Error('获取代币余额失败: 无效响应');
  } catch (error) {
    console.error('获取代币余额失败:', error);
    throw error; // 重新抛出异常，让调用者处理
  }
}

// 获取代币信息
export async function getTokenInfo(chainKey: string, tokenAddress: string): Promise<TokenInfo | null> {
  const chain = CHAINS[chainKey];
  if (!chain) return null;

  try {
    // 获取 symbol
    const symbolResponse = await fetch(chain.rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_call',
        params: [{ to: tokenAddress, data: '0x95d89b41' }, 'latest'],
        id: 1,
      }),
    });

    // 获取 name
    const nameResponse = await fetch(chain.rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_call',
        params: [{ to: tokenAddress, data: '0x06fdde03' }, 'latest'],
        id: 2,
      }),
    });

    // 获取 decimals
    const decimalsResponse = await fetch(chain.rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_call',
        params: [{ to: tokenAddress, data: '0x313ce567' }, 'latest'],
        id: 3,
      }),
    });

    const [symbolData, nameData, decimalsData] = await Promise.all([
      symbolResponse.json(),
      nameResponse.json(),
      decimalsResponse.json(),
    ]);

    if (symbolData.result && nameData.result && decimalsData.result) {
      // 解析十六进制返回值
      const symbol = hexToString(symbolData.result);
      const name = hexToString(nameData.result);
      const decimals = parseInt(decimalsData.result, 16);

      return {
        address: tokenAddress,
        symbol: symbol || 'UNKNOWN',
        name: name || 'Unknown Token',
        decimals: decimals || 18,
      };
    }

    return null;
  } catch (error) {
    console.error('获取代币信息失败:', error);
    return null;
  }
}

// 获取地址的nonce
export async function getNonce(chainKey: string, address: string): Promise<number> {
  const chain = CHAINS[chainKey];
  if (!chain) throw new Error('不支持的链');

  try {
    const response = await fetch(chain.rpcUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_getTransactionCount',
        params: [address, 'latest'],
        id: 1,
      }),
    });

    const data = await response.json();
    if (data.result) {
      return parseInt(data.result, 16);
    }
    throw new Error('无法获取nonce');
  } catch (error) {
    console.error('获取nonce失败:', error);
    throw error;
  }
}

// 生成转账交易数据
export async function generateTransferData(
  chainKey: string,
  fromAddress: string,
  toAddress: string,
  amount: string,
  tokenAddress?: string,
  tokenDecimals?: number
): Promise<any> {
  const chain = CHAINS[chainKey];
  if (!chain) throw new Error('不支持的链');

  // 获取真实的nonce
  const nonce = await getNonce(chainKey, fromAddress);
  const gasPrice = '20000000000'; // 20 Gwei

  if (tokenAddress && tokenAddress !== '0x0000000000000000000000000000000000000000') {
    // ERC20 代币转账
    const decimals = tokenDecimals || 18; // 使用传入的decimals，默认18
    const amountInWei = BigInt(parseFloat(amount) * Math.pow(10, decimals));

    const transferData = '0xa9059cbb000000000000000000000000' +
      toAddress.slice(2).padStart(40, '0') +
      amountInWei.toString(16).padStart(64, '0');

    return {
      chainId: chain.id,
      nonce: nonce,
      to: tokenAddress,
      value: '0x0',
      gasLimit: '0x11170', // 70000 gas for ERC20 transfer
      gasPrice: gasPrice,
      data: transferData,
      from: fromAddress,
    };
  } else {
    // 原生代币转账
    const valueInWei = BigInt(parseFloat(amount) * Math.pow(10, chain.decimals));

    return {
      chainId: chain.id,
      nonce: nonce,
      to: toAddress,
      value: '0x' + valueInWei.toString(16),
      gasLimit: '0x5208', // 21000 gas for native transfer
      gasPrice: gasPrice,
      data: '0x',
      from: fromAddress,
    };
  }
}

// 辅助函数：十六进制字符串转字符串
function hexToString(hex: string): string {
  try {
    // 移除 0x 前缀和填充的零
    let cleanHex = hex.replace('0x', '');

    // 跳过长度字段（前64个字符）如果存在
    if (cleanHex.length > 64) {
      const lengthHex = cleanHex.slice(64, 128);
      const length = parseInt(lengthHex, 16) * 2;
      cleanHex = cleanHex.slice(128, 128 + length);
    }

    let result = '';
    for (let i = 0; i < cleanHex.length; i += 2) {
      const hexChar = cleanHex.substr(i, 2);
      const charCode = parseInt(hexChar, 16);
      if (charCode !== 0) {
        result += String.fromCharCode(charCode);
      }
    }

    return result.trim();
  } catch (error) {
    console.error('解析十六进制字符串失败:', error);
    return '';
  }
}

// 获取当前Gas价格
export async function getGasPrice(chainKey: string): Promise<string> {
  const chain = CHAINS[chainKey];
  if (!chain) throw new Error('不支持的链');

  try {
    const response = await fetch(chain.rpcUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_gasPrice',
        params: [],
        id: 1,
      }),
    });

    const data = await response.json();
    if (data.result) {
      return data.result;
    }
    // 默认返回20 Gwei
    return '0x4a817c800'; // 20 Gwei in hex
  } catch (error) {
    console.error('获取gas价格失败:', error);
    return '0x4a817c800'; // 默认20 Gwei
  }
}

// 计算主币最大可转账金额（扣除gas费）
export async function calculateMaxNativeAmount(
  chainKey: string,
  address: string
): Promise<string> {
  const chain = CHAINS[chainKey];
  if (!chain) throw new Error('不支持的链');

  try {
    // 获取余额
    const balance = await getNativeBalance(chainKey, address);
    const balanceInWei = BigInt(parseFloat(balance) * Math.pow(10, chain.decimals));

    // 获取当前gas价格
    const gasPriceHex = await getGasPrice(chainKey);
    const gasPrice = BigInt(gasPriceHex);

    // 主币转账的标准gas限制
    const gasLimit = 21000n;
    const gasCost = gasPrice * gasLimit;

    // 增加30%的gas缓冲，避免gas价格波动导致交易失败
    const gasCostWithBuffer = gasCost * 130n / 100n;

    // 如果余额不足支付gas费，返回0
    if (balanceInWei <= gasCostWithBuffer) {
      return '0';
    }

    // 计算最大可转账金额（余额 - gas费及缓冲）
    const maxAmountInWei = balanceInWei - gasCostWithBuffer;
    const maxAmount = Number(maxAmountInWei) / Math.pow(10, chain.decimals);

    // 保留6位小数
    return maxAmount.toFixed(6);
  } catch (error) {
    console.error('计算最大金额失败:', error);
    return '0';
  }
}

// 发送ERC20代币交易（仅用于内部钱包）
export async function sendTokenTransaction(
  chainKey: string,
  privateKey: string,
  tokenAddress: string,
  toAddress: string,
  amount: string,
  decimals: number
): Promise<any> {
  const chain = CHAINS[chainKey];
  if (!chain) throw new Error('不支持的链');

  try {
    // 创建provider和wallet
    const provider = new ethers.JsonRpcProvider(chain.rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);

    // 创建代币合约实例
    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, wallet);

    // 转换金额为最小单位
    const amountInWei = ethers.parseUnits(amount, decimals);

    // 获取当前gas价格
    const gasPrice = await getGasPrice(chainKey);

    // 检查代币余额是否足够
    const tokenBalance = await tokenContract.balanceOf(wallet.address);
    if (tokenBalance < amountInWei) {
      const balanceInToken = ethers.formatUnits(tokenBalance, decimals);
      throw new Error(`代币余额不足。当前余额: ${balanceInToken}，尝试转账: ${amount}`);
    }

    // 检查主币余额是否足够支付gas
    const nativeBalance = await provider.getBalance(wallet.address);
    const estimatedGasLimit = 70000n; // ERC20转账的预估gas
    const gasCost = BigInt(gasPrice) * estimatedGasLimit;

    if (nativeBalance < gasCost) {
      const balanceInEth = ethers.formatUnits(nativeBalance, chain.decimals);
      const gasCostInEth = ethers.formatUnits(gasCost, chain.decimals);
      throw new Error(`${chain.symbol}余额不足以支付gas费。当前余额: ${balanceInEth}，所需gas费: ${gasCostInEth}`);
    }

    console.log('发送代币交易:', {
      from: wallet.address,
      to: toAddress,
      amount: ethers.formatUnits(amountInWei, decimals),
      token: tokenAddress,
      chain: chain.name,
    });

    // 发送交易
    const tx = await tokenContract.transfer(toAddress, amountInWei, {
      gasPrice: BigInt(gasPrice),
      gasLimit: estimatedGasLimit,
    });

    console.log('交易已发送:', tx.hash);

    // 等待交易确认
    const receipt = await tx.wait(1);

    console.log('交易已确认:', receipt);

    return {
      hash: receipt.hash,
      blockNumber: receipt.blockNumber,
      from: receipt.from,
      to: receipt.to,
      gasUsed: receipt.gasUsed.toString(),
      status: receipt.status,
      chainId: chain.id,
    };
  } catch (error) {
    console.error('发送代币交易失败:', error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('发送代币交易失败');
  }
}

// 发送原生币交易（仅用于内部钱包）
export async function sendNativeTransaction(
  chainKey: string,
  privateKey: string,
  toAddress: string,
  amount: string
): Promise<any> {
  const chain = CHAINS[chainKey];
  if (!chain) throw new Error('不支持的链');

  try {
    // 创建provider和wallet
    const provider = new ethers.JsonRpcProvider(chain.rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);

    // 转换金额为Wei
    const valueInWei = ethers.parseUnits(amount, chain.decimals);

    // 获取当前gas价格
    const gasPrice = await getGasPrice(chainKey);

    // 检查余额是否足够
    const balance = await provider.getBalance(wallet.address);
    const gasLimit = 21000n; // 主币转账的标准gas限制
    const gasCost = BigInt(gasPrice) * gasLimit;
    const totalCost = valueInWei + gasCost;

    if (balance < totalCost) {
      const balanceInEth = ethers.formatUnits(balance, chain.decimals);
      const totalCostInEth = ethers.formatUnits(totalCost, chain.decimals);
      throw new Error(`余额不足。当前余额: ${balanceInEth} ${chain.symbol}, 所需: ${totalCostInEth} ${chain.symbol}`);
    }

    // 构建交易
    const tx = {
      to: toAddress,
      value: valueInWei,
      gasLimit: gasLimit,
      gasPrice: BigInt(gasPrice),
      chainId: chain.id,
    };

    console.log('发送交易:', {
      from: wallet.address,
      to: toAddress,
      value: ethers.formatUnits(valueInWei, chain.decimals),
      chain: chain.name,
    });

    // 发送交易
    const txResponse = await wallet.sendTransaction(tx);

    console.log('交易已发送:', txResponse.hash);

    // 等待交易确认（1个区块）
    const receipt = await txResponse.wait(1);

    console.log('交易已确认:', receipt);

    return {
      hash: receipt.hash,
      blockNumber: receipt.blockNumber,
      from: receipt.from,
      to: receipt.to,
      gasUsed: receipt.gasUsed.toString(),
      status: receipt.status,
      chainId: chain.id,
    };
  } catch (error) {
    console.error('发送交易失败:', error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('发送交易失败');
  }
}