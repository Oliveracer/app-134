/**
 * 格式化地址显示
 * @param address 完整地址
 * @returns 格式化后的地址（前6位...后4位）
 */
export function formatAddress(address: string): string {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/**
 * 格式化数字显示
 * @param value 数字字符串
 * @param decimals 小数位数
 * @returns 格式化后的数字
 */
export function formatNumber(value: string | number, decimals: number = 2): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;

  if (isNaN(num)) return '0';

  // 大数字缩写
  if (num >= 1e9) {
    return (num / 1e9).toFixed(2) + 'B';
  } else if (num >= 1e6) {
    return (num / 1e6).toFixed(2) + 'M';
  } else if (num >= 1e3) {
    return (num / 1e3).toFixed(2) + 'K';
  }

  // 普通数字
  return num.toFixed(decimals);
}

/**
 * 格式化更新时间
 * @param date 日期对象
 * @returns 格式化的时间字符串
 */
export function formatUpdateTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);

  if (seconds < 60) {
    return '刚刚';
  } else if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}分钟前`;
  } else if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)}小时前`;
  } else {
    return `${Math.floor(seconds / 86400)}天前`;
  }
}

/**
 * 格式化交易哈希
 * @param hash 交易哈希
 * @returns 格式化后的哈希
 */
export function formatTxHash(hash: string): string {
  if (!hash) return '';
  return `${hash.slice(0, 10)}...${hash.slice(-8)}`;
}

/**
 * 智能格式化余额显示（用于首页展示，支持大数字缩写）
 * @param balance 余额
 * @param decimals 小数位数（默认3位，匹配CNY格式）
 * @returns 格式化后的余额
 */
export function formatBalanceDisplay(balance: string | number | undefined, decimals: number = 3): string {
  if (balance === undefined || balance === null) {
    return '--';
  }

  const numBalance = typeof balance === 'string' ? parseFloat(balance) : balance;

  // 如果余额为0
  if (numBalance === 0 || isNaN(numBalance)) {
    return '0.00';
  }

  // 大数字缩写处理，使用3位小数
  if (numBalance >= 1e12) {
    // 万亿级别
    return (numBalance / 1e12).toFixed(3) + 'T';
  } else if (numBalance >= 1e9) {
    // 十亿级别
    return (numBalance / 1e9).toFixed(3) + 'B';
  } else if (numBalance >= 1e6) {
    // 百万级别
    return (numBalance / 1e6).toFixed(3) + 'M';
  } else if (numBalance >= 1e3) {
    // 千级别
    return (numBalance / 1e3).toFixed(3) + 'K';
  }

  // 小于1000的数字
  if (numBalance >= 1) {
    return numBalance.toFixed(2); // 保持2位小数
  }

  // 如果余额小于最小显示值
  const minDisplay = Math.pow(10, -decimals);
  if (numBalance < minDisplay && numBalance > 0) {
    return `<${minDisplay.toFixed(decimals)}`;
  }

  // 小于1的数字，使用4位小数
  return numBalance.toFixed(4);
}

/**
 * 获取余额显示的单位说明（用于提示用户）
 * @param balance 余额
 * @returns 单位说明
 */
export function getBalanceUnitDescription(balance: string | number | undefined): string {
  if (balance === undefined || balance === null) {
    return '';
  }

  const numBalance = typeof balance === 'string' ? parseFloat(balance) : balance;

  if (numBalance >= 1e12) {
    return 'T = 万亿';
  } else if (numBalance >= 1e9) {
    return 'B = 十亿';
  } else if (numBalance >= 1e6) {
    return 'M = 百万';
  } else if (numBalance >= 1e3) {
    return 'K = 千';
  }

  return '';
}

/**
 * 格式化余额（用于转账等精确场景）
 * @param balance 余额
 * @param decimals 小数位数（默认6位）
 * @returns 格式化后的余额
 */
export function formatBalancePrecise(balance: string | number | undefined, decimals: number = 6): string {
  if (balance === undefined || balance === null) {
    return '--';
  }

  const numBalance = typeof balance === 'string' ? parseFloat(balance) : balance;

  if (isNaN(numBalance)) {
    return '--';
  }

  return numBalance.toFixed(decimals);
}