import { Image } from 'expo-image';

/**
 * 获取代币图标
 * @param symbol 代币符号 (如: 'LIFE', 'ETH', 'BNB', 'USDT')
 * @returns 本地图片资源路径或默认图片
 */
export function getTokenImage(symbol: string): any {
  const upperSymbol = symbol.toUpperCase();

  // 根据代币符号返回对应的本地图片
  switch (upperSymbol) {
    case 'LIFE':
    case 'LIF':  // LIF代币使用和LIFE链相同的图标
      return require('../assets/pic/life.png');
    case 'ETH':
      return require('../assets/pic/eth.png');
    case 'BNB':
      return require('../assets/pic/bnb.png');
    case 'USDT':
      return require('../assets/pic/usdt.png');
    case 'IAS':
      return require('../assets/pic/ias.jpg');
    default:
      // 其他代币返回null，让UI层处理空图标
      return null;
  }
}

/**
 * 获取区块链网络图标
 * @param chainKey 区块链标识 (如: 'life', 'ethereum', 'bsc')
 * @returns 本地图片资源路径或默认图片
 */
export function getChainImage(chainKey: string): any {
  const lowerChainKey = chainKey.toLowerCase();

  // 根据链标识返回对应的本地图片
  switch (lowerChainKey) {
    case 'life':
      return require('../assets/pic/life.png');
    case 'ethereum':
      return require('../assets/pic/eth.png');
    case 'bsc':
      return require('../assets/pic/bnb.png');
    default:
      // 其他链返回默认图片
      return require('../assets/pic/life.png');
  }
}

/**
 * 获取自定义代币图标 (基于合约地址)
 * @param contractAddress 合约地址
 * @returns 本地图片资源路径或默认图片
 */
export function getCustomTokenImage(contractAddress: string): any {
  if (!contractAddress) {
    return require('../assets/pic/life.png');
  }

  // 对于自定义代币，目前统一返回默认图片
  // 如需支持特定自定义代币，需要在这里添加静态require语句
  return require('../assets/pic/life.png');
}

/**
 * 检查图片资源是否存在
 * @param imagePath 图片路径
 * @returns boolean
 */
export function checkImageExists(imagePath: string): boolean {
  // 简化实现，仅检查已知的图片文件
  const knownImages = [
    '../assets/pic/life.png',
    '../assets/pic/eth.png',
    '../assets/pic/bnb.png',
    '../assets/pic/usdt.png',
    '../assets/pic/ethereum-chain.png',
    '../assets/pic/bnb-chain.png'
  ];

  return knownImages.includes(imagePath);
}

/**
 * 获取所有可用的代币图标列表
 * @returns 代币符号数组
 */
export function getAvailableTokens(): string[] {
  return ['LIFE', 'LIF', 'ETH', 'BNB', 'USDT']; // 已有的代币图标
}

/**
 * 获取所有可用的区块链图标列表  
 * @returns 区块链标识数组
 */
export function getAvailableChains(): string[] {
  return ['life', 'ethereum', 'bsc']; // 已有的区块链图标
}

/**
 * 获取图片配置信息
 * @returns 图片配置对象
 */
export function getImagesConfig() {
  return {
    tokens: { LIFE: { filename: 'life.png' } },
    chains: { life: { filename: 'life.png' } },
    config: { defaultImage: 'life.png' }
  };
}

/**
 * 根据代币信息智能获取图标
 * @param tokenInfo 包含symbol、address等信息的代币对象
 * @returns 本地图片资源路径
 */
export function getTokenImageSmart(tokenInfo: { symbol?: string; address?: string; name?: string }): any {
  // 优先使用symbol获取图标
  if (tokenInfo.symbol) {
    const tokenImage = getTokenImage(tokenInfo.symbol);
    // 如果找到了匹配的图标（不是null），直接返回
    if (tokenImage !== null) {
      return tokenImage;
    }
  }

  // 如果symbol没有匹配，尝试使用合约地址
  if (tokenInfo.address && tokenInfo.address !== '0x0000000000000000000000000000000000000000') {
    return getCustomTokenImage(tokenInfo.address);
  }

  // 最后返回默认图片
  return require('../assets/pic/life.png');
}