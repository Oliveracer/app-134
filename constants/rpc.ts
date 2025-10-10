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
    rpcUrl: 'https://rpc.ankr.com/eth/a2a129770d47c473719e4dc326d987a62bda47f0431cb80066e33da710465192',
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
    rpcUrl: 'https://rpc.ankr.com/bsc/a2a129770d47c473719e4dc326d987a62bda47f0431cb80066e33da710465192',
    blockExplorer: 'https://bscscan.com',
    color: '#F0B90B',
    icon: 'diamond',
    logo: 'https://cryptologos.cc/logos/bnb-bnb-logo.png',
  },
};

// USDT 合约地址
export const USDT_CONTRACTS: Record<string, string> = {
  life: '0x8BdCaeaBe4cc30C3F32510880f310044f34DA3F3',
  ethereum: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
  bsc: '0x55d398326f99059fF775485246999027B3197955',
};

// 代币信息接口
export interface TokenInfo {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  balance?: string;
  logo?: string;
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