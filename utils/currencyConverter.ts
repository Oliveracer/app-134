import AsyncStorage from '@react-native-async-storage/async-storage';

// 定义汇率缓存键
const RATE_CACHE_KEYS = {
  BNB_USD: 'bnb_usd_rate',
  ETH_USD: 'eth_usd_rate',
  USD_CNY: 'usd_cny_rate',
  LAST_UPDATED: 'rates_last_updated',
};

// 24小时（毫秒）
const CACHE_DURATION = 24 * 60 * 60 * 1000;

/**
 * 检查汇率是否需要更新
 */
async function shouldUpdateRates(): Promise<boolean> {
  try {
    const lastUpdated = await AsyncStorage.getItem(RATE_CACHE_KEYS.LAST_UPDATED);
    if (!lastUpdated) return true;

    const lastUpdatedTime = parseInt(lastUpdated, 10);
    const currentTime = Date.now();

    return currentTime - lastUpdatedTime > CACHE_DURATION;
  } catch (error) {
    console.error('检查汇率更新失败:', error);
    return true;
  }
}

/**
 * 从API获取汇率并更新缓存
 */
async function updateRates(): Promise<void> {
  try {
    // 获取BNB对USD的汇率
    const bnbUsdResponse = await fetch('https://min-api.cryptocompare.com/data/price?fsym=BNB&tsyms=USD');
    const bnbUsdData = await bnbUsdResponse.json();
    const bnbUsdRate = bnbUsdData.USD;

    // 获取ETH对USD的汇率
    const ethUsdResponse = await fetch('https://min-api.cryptocompare.com/data/price?fsym=ETH&tsyms=USD');
    const ethUsdData = await ethUsdResponse.json();
    const ethUsdRate = ethUsdData.USD;

    // 获取USD对CNY的汇率
    const usdCnyResponse = await fetch('https://api.exchangerate-api.com/v4/latest/CNY');
    const usdCnyData = await usdCnyResponse.json();
    const usdCnyRate = 1 / usdCnyData.rates.USD; // 1 USD = ? CNY

    // 保存到缓存
    await AsyncStorage.setItem(RATE_CACHE_KEYS.BNB_USD, String(bnbUsdRate));
    await AsyncStorage.setItem(RATE_CACHE_KEYS.ETH_USD, String(ethUsdRate));
    await AsyncStorage.setItem(RATE_CACHE_KEYS.USD_CNY, String(usdCnyRate));
    await AsyncStorage.setItem(RATE_CACHE_KEYS.LAST_UPDATED, String(Date.now()));

    console.log('汇率更新成功');
  } catch (error) {
    console.error('更新汇率失败:', error);
  }
}

/**
 * 获取缓存的汇率
 */
async function getCachedRates(): Promise<{
  bnbUsdRate: number;
  ethUsdRate: number;
  usdCnyRate: number;
}> {
  try {
    // 检查是否需要更新
    const needUpdate = await shouldUpdateRates();
    if (needUpdate) {
      await updateRates();
    }

    // 从缓存获取汇率
    const bnbUsdRate = parseFloat(await AsyncStorage.getItem(RATE_CACHE_KEYS.BNB_USD) || '0');
    const ethUsdRate = parseFloat(await AsyncStorage.getItem(RATE_CACHE_KEYS.ETH_USD) || '0');
    const usdCnyRate = parseFloat(await AsyncStorage.getItem(RATE_CACHE_KEYS.USD_CNY) || '0');

    return {
      bnbUsdRate,
      ethUsdRate,
      usdCnyRate,
    };
  } catch (error) {
    console.error('获取缓存汇率失败:', error);
    return {
      bnbUsdRate: 0,
      ethUsdRate: 0,
      usdCnyRate: 0,
    };
  }
}

/**
 * 计算货币对应的人民币价值
 * @param chainKey 链的键名 (life, bsc, ethereum)
 * @param amount 数量
 * @returns 人民币价值
 */
export async function calculateCnyValue(chainKey: string, amount: number): Promise<number> {
  try {
    if (chainKey === 'life') {
      // Life币直接乘以4
      return amount * 4;
    } else if (chainKey === 'bsc' || chainKey === 'ethereum') {
      // 获取汇率
      const { bnbUsdRate, ethUsdRate, usdCnyRate } = await getCachedRates();

      if (usdCnyRate === 0) {
        console.error('获取USD/CNY汇率失败');
        return 0;
      }

      if (chainKey === 'bsc') {
        // BNB -> USD -> CNY
        return amount * bnbUsdRate * usdCnyRate;
      } else {
        // ETH -> USD -> CNY
        return amount * ethUsdRate * usdCnyRate;
      }
    } else {
      console.error('不支持的链:', chainKey);
      return 0;
    }
  } catch (error) {
    console.error('计算人民币价值失败:', error);
    return 0;
  }
}