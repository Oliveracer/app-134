// RPC 配置
export interface ChainConfig {
  id: number;
  name: string;
  symbol: string;
  decimals: number;
  rpcUrl: string;
  blockExplorer: string;
  color: string;
  icon: string;
  logo?: string;
}

export const CHAINS: Record<string, ChainConfig> = {
  life: {
    id: 2025,
    name: 'LIF',
    symbol: 'LIF',
    decimals: 18,
    rpcUrl: 'https://life-mainnet.com',
    blockExplorer: 'https://explorer.lifechain.io',
    color: '#8b5cf6',
    icon: 'heart',
    logo: 'https://lifeapp.store/logo.png',
  },
  ethereum: {
    id: 1,
    name: 'Ethereum',
    symbol: 'ETH',
    decimals: 18,
    rpcUrl: 'https://eth-mainnet.nodereal.io/v1/bc4858ae8bae4cc5a4282149cb76b860',
    blockExplorer: 'https://etherscan.io',
    color: '#38bdf8',
    icon: 'cube-outline',
    logo: 'https://cryptologos.cc/logos/ethereum-eth-logo.png',
  },
  bsc: {
    id: 56,
    name: 'BNB',
    symbol: 'BNB',
    decimals: 18,
    rpcUrl: 'https://bsc-mainnet.nodereal.io/v1/bc4858ae8bae4cc5a4282149cb76b860',
    blockExplorer: 'https://bscscan.com',
    color: '#F0B90B',
    icon: 'diamond',
    logo: 'https://cryptologos.cc/logos/bnb-bnb-logo.png',
  },
};

// USDT 合约地址
export const USDT_CONTRACTS: Record<string, string> = {
  life: '0xB9c04De2803d668277271eBcaE7239161fDAdEb1',
  ethereum: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
  bsc: '0x55d398326f99059fF775485246999027B3197955',
};

// Escrow 托管合约地址（用于C2C订单）
export const ESCROW_CONTRACT_ADDRESS = '0x5cAb4FeAbe4538F79F4519137F39e181C70D7D43';

// C2C 团队长订单 API 配置
export const C2C_API_CONFIG = {
  BASE_URL: 'https://life-mainnet.com/ctoc/v1/team-leader',
  ENDPOINTS: {
    ORDERS: '/orders',                    // 创建卖单
    BUY_ORDERS: '/buy-orders',           // 创建买单
    PAYMENT_METHODS: '/payment-methods', // 获取收款方式
  }
};

// Escrow 合约 ABI（用于锁定资产）
export const ESCROW_CONTRACT_ABI = [
  // lockFunds - 锁定LIF原生币
  {
    type: 'function',
    name: 'lockFunds',
    stateMutability: 'payable',
    payable: true,
    inputs: [{ name: 'orderId', type: 'string' }],
    outputs: []
  },
  // lockERC20Funds - 锁定ERC20代币（如USDT）
  {
    type: 'function',
    name: 'lockERC20Funds',
    constant: false,
    payable: false,
    inputs: [
      { name: 'token', type: 'address' },
      { name: 'amount', type: 'uint256' },
      { name: 'orderId', type: 'string' }
    ],
    outputs: [{ name: '', type: 'uint256' }]
  },
  // getContractLIFBalance - 查询合约LIF余额
  {
    type: 'function',
    name: 'getContractLIFBalance',
    constant: true,
    stateMutability: 'view',
    payable: false,
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }]
  },
  // getContractERC20Balance - 查询合约ERC20余额
  {
    type: 'function',
    name: 'getContractERC20Balance',
    constant: true,
    stateMutability: 'view',
    payable: false,
    inputs: [{ name: 'token', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }]
  }
];

// ERC20 标准 ABI（用于USDT等代币操作）
export const ERC20_ABI = [
  // approve - 授权
  {
    type: 'function',
    name: 'approve',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    outputs: [{ name: '', type: 'bool' }]
  },
  // allowance - 查询授权额度
  {
    type: 'function',
    name: 'allowance',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' }
    ],
    outputs: [{ name: '', type: 'uint256' }]
  },
  // balanceOf - 查询余额
  {
    type: 'function',
    name: 'balanceOf',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }]
  },
  // transfer - 转账
  {
    type: 'function',
    name: 'transfer',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    outputs: [{ name: '', type: 'bool' }]
  },
  // decimals - 查询精度
  {
    type: 'function',
    name: 'decimals',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint8' }]
  },
  // symbol - 查询符号
  {
    type: 'function',
    name: 'symbol',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'string' }]
  }
];

// 代币信息接口
export interface TokenInfo {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  balance?: string;
  logo?: string;
  chainKey?: string; // 代币所属链的key
}

// 默认代币列表
export const DEFAULT_TOKENS: Record<string, TokenInfo[]> = {
  life: [
    {
      address: '0x0000000000000000000000000000000000000000', // LIF
      symbol: 'LIF',
      name: 'LIF',
      decimals: 18,
    },
    {
      address: USDT_CONTRACTS.life,
      symbol: 'USDT',
      name: 'Tether USD',
      decimals: 18,
    },
  ],
  ethereum: [
    {
      address: '0x0000000000000000000000000000000000000000', // ETH
      symbol: 'ETH',
      name: 'Ethereum',
      decimals: 18,
    },
    {
      address: USDT_CONTRACTS.ethereum,
      symbol: 'USDT',
      name: 'Tether USD',
      decimals: 6,
    },
  ],
  bsc: [
    {
      address: '0x0000000000000000000000000000000000000000', // BNB
      symbol: 'BNB',
      name: 'BNB',
      decimals: 18,
    },
    {
      address: USDT_CONTRACTS.bsc,
      symbol: 'USDT',
      name: 'Tether USD',
      decimals: 18,
    },
    {
      address: '0x5b9D4EE3D8372bF01F8dE6aaAd6F77318d0F5E5c', // IAS
      symbol: 'IAS',
      name: 'IAS',
      decimals: 18,
    },
  ],
};