// 加密货币价格获取工具

const CRYPTO_COMPARE_API = 'https://min-api.cryptocompare.com/data/price';
const USD_TO_CNY = 7.15; // 美元兑人民币汇率
const LIFE_PRICE_CNY = 4; // LIFE固定价格为4人民币

export interface CryptoPrice {
  symbol: string;
  priceUSD: number;
  priceCNY: number;
}

// 价格缓存
const priceCache: Record<string, { price: number; timestamp: number }> = {};
const CACHE_DURATION = 5 * 60 * 1000; // 5分钟缓存

/**
 * 获取加密货币价格
 */
export async function getCryptoPrice(symbol: string): Promise<CryptoPrice> {
  // LIFE代币特殊处理
  if (symbol.toUpperCase() === 'LIFE' || symbol.toUpperCase() === 'LIF') {
    return {
      symbol: 'LIFE',
      priceUSD: LIFE_PRICE_CNY / USD_TO_CNY,
      priceCNY: LIFE_PRICE_CNY,
    };
  }

  // 检查缓存
  const cached = priceCache[symbol];
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    const priceCNY = cached.price * USD_TO_CNY;
    return {
      symbol,
      priceUSD: cached.price,
      priceCNY,
    };
  }

  try {
    const response = await fetch(`${CRYPTO_COMPARE_API}?fsym=${symbol}&tsyms=USD`, {
      headers: {
        'Accept': 'application/json',
      },
    });

    const data = await response.json();

    if (data.USD) {
      const priceUSD = data.USD;
      const priceCNY = priceUSD * USD_TO_CNY;

      // 更新缓存
      priceCache[symbol] = {
        price: priceUSD,
        timestamp: Date.now(),
      };

      return {
        symbol,
        priceUSD,
        priceCNY,
      };
    } else {
      throw new Error(`无法获取${symbol}价格`);
    }
  } catch (error) {
    console.error(`获取${symbol}价格失败:`, error);
    // 返回默认值
    return {
      symbol,
      priceUSD: 0,
      priceCNY: 0,
    };
  }
}

/**
 * 批量获取加密货币价格
 */
export async function getCryptoPrices(symbols: string[]): Promise<Record<string, CryptoPrice>> {
  const prices: Record<string, CryptoPrice> = {};

  // 并行获取所有价格
  const promises = symbols.map(symbol => getCryptoPrice(symbol));
  const results = await Promise.all(promises);

  results.forEach((price, index) => {
    prices[symbols[index].toUpperCase()] = price;
  });

  return prices;
}

/**
 * 格式化CNY价格显示
 */
export function formatCNYPrice(priceCNY: number): string {
  if (priceCNY >= 1000000000) {
    // 超过10亿，使用B
    return `¥${(priceCNY / 1000000000).toFixed(3)}B`;
  } else if (priceCNY >= 1000000) {
    // 超过100万，使用M
    return `¥${(priceCNY / 1000000).toFixed(3)}M`;
  } else if (priceCNY >= 1000) {
    // 超过1千，使用K
    return `¥${(priceCNY / 1000).toFixed(3)}K`;
  } else if (priceCNY >= 1) {
    return `¥${priceCNY.toFixed(2)}`;
  } else {
    return `¥${priceCNY.toFixed(4)}`;
  }
}

/**
 * 计算代币的CNY价值
 */
export function calculateTokenValueCNY(amount: string | undefined, priceCNY: number): number {
  if (!amount) return 0;
  const amountNum = parseFloat(amount) || 0;
  return amountNum * priceCNY;
}