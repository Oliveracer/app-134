/**
 * 响应式布局工具
 * 用于适配不同屏幕尺寸，确保在所有设备上都能正常显示
 */

import { Dimensions, PixelRatio, Platform } from 'react-native';

// 获取屏幕尺寸
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// 设计稿基准宽度（通常以iPhone为基准）
const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

/**
 * 根据屏幕宽度进行缩放
 * @param size 设计稿中的尺寸
 * @returns 缩放后的尺寸
 */
export const scaleWidth = (size: number): number => {
  return (SCREEN_WIDTH / BASE_WIDTH) * size;
};

/**
 * 根据屏幕高度进行缩放
 * @param size 设计稿中的尺寸
 * @returns 缩放后的尺寸
 */
export const scaleHeight = (size: number): number => {
  return (SCREEN_HEIGHT / BASE_HEIGHT) * size;
};

/**
 * 根据屏幕宽度进行缩放（带最大最小限制）
 * @param size 设计稿中的尺寸
 * @param min 最小值
 * @param max 最大值
 * @returns 缩放后的尺寸
 */
export const scaleSize = (size: number, min?: number, max?: number): number => {
  const scaled = scaleWidth(size);

  if (min !== undefined && scaled < min) {
    return min;
  }

  if (max !== undefined && scaled > max) {
    return max;
  }

  return scaled;
};

/**
 * 字体大小缩放（考虑像素密度）
 * @param size 设计稿中的字体大小
 * @returns 缩放后的字体大小
 */
export const scaleFontSize = (size: number): number => {
  const scale = SCREEN_WIDTH / BASE_WIDTH;
  const newSize = size * scale;

  if (Platform.OS === 'ios') {
    return Math.round(PixelRatio.roundToNearestPixel(newSize));
  }

  // Android字体缩放更保守一些
  return Math.round(PixelRatio.roundToNearestPixel(newSize)) - 1;
};

/**
 * 间距缩放（用于padding和margin）
 * @param size 设计稿中的间距
 * @returns 缩放后的间距
 */
export const scaleSpacing = (size: number): number => {
  return Math.round(scaleWidth(size));
};

/**
 * 根据屏幕宽度判断设备类型
 */
export const getDeviceType = (): 'small' | 'medium' | 'large' | 'xlarge' => {
  if (SCREEN_WIDTH < 360) {
    return 'small'; // 小屏手机
  } else if (SCREEN_WIDTH < 414) {
    return 'medium'; // 中等屏幕手机
  } else if (SCREEN_WIDTH < 768) {
    return 'large'; // 大屏手机
  } else {
    return 'xlarge'; // 平板
  }
};

/**
 * 判断是否是小屏设备
 */
export const isSmallDevice = (): boolean => {
  return SCREEN_WIDTH < 360;
};

/**
 * 判断是否是平板设备
 */
export const isTablet = (): boolean => {
  return SCREEN_WIDTH >= 768;
};

/**
 * 获取响应式的列数（用于网格布局）
 * @param minColumnWidth 最小列宽
 * @param gap 间距
 * @returns 列数
 */
export const getResponsiveColumns = (minColumnWidth: number, gap: number = 0): number => {
  const availableWidth = SCREEN_WIDTH - gap;
  const columns = Math.floor(availableWidth / (minColumnWidth + gap));
  return Math.max(1, columns);
};

/**
 * 获取响应式的容器宽度
 * @param maxWidth 最大宽度
 * @param padding 内边距
 * @returns 容器宽度
 */
export const getResponsiveContainerWidth = (maxWidth?: number, padding: number = 32): number => {
  const containerWidth = SCREEN_WIDTH - padding;

  if (maxWidth && containerWidth > maxWidth) {
    return maxWidth;
  }

  return containerWidth;
};

/**
 * 响应式尺寸对象
 * 根据设备类型返回不同的值
 */
export const responsiveSize = <T>(sizes: {
  small?: T;
  medium?: T;
  large?: T;
  xlarge?: T;
  default: T;
}): T => {
  const deviceType = getDeviceType();

  return sizes[deviceType] ?? sizes.default;
};

/**
 * 导出屏幕尺寸信息
 */
export const screenInfo = {
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
  pixelRatio: PixelRatio.get(),
  fontScale: PixelRatio.getFontScale(),
  isSmall: isSmallDevice(),
  isTablet: isTablet(),
  deviceType: getDeviceType(),
};

/**
 * 响应式样式生成器
 * 用于生成适配不同屏幕的样式对象
 */
export const createResponsiveStyle = <T extends Record<string, any>>(
  styleFunc: (helpers: {
    scale: typeof scaleWidth;
    scaleW: typeof scaleWidth;
    scaleH: typeof scaleHeight;
    scaleFont: typeof scaleFontSize;
    scaleSpace: typeof scaleSpacing;
    deviceType: ReturnType<typeof getDeviceType>;
    screen: typeof screenInfo;
  }) => T
): T => {
  return styleFunc({
    scale: scaleWidth,
    scaleW: scaleWidth,
    scaleH: scaleHeight,
    scaleFont: scaleFontSize,
    scaleSpace: scaleSpacing,
    deviceType: getDeviceType(),
    screen: screenInfo,
  });
};
