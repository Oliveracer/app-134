import { Platform, TextStyle, ViewStyle } from 'react-native';

/**
 * 平台特定的样式工具函数
 * 用于处理iOS和安卓的UI差异
 */

// 获取平台特定的字体大小
export const getFontSize = (iosSize: number, androidSizeDiff: number = -2): number => {
  return Platform.select({
    ios: iosSize,
    android: iosSize + androidSizeDiff,
  }) || iosSize;
};

// 获取平台特定的字体样式
export const getTextStyle = (isDark?: boolean, baseSize: number = 16): TextStyle => {
  // 确保baseSize是有效的正数
  const safeBaseSize = Math.max(1, baseSize || 16);
  
  return Platform.select({
    ios: {
      fontSize: safeBaseSize,
      fontWeight: '600' as const,
      lineHeight: safeBaseSize * 1.4,
    },
    android: {
      fontSize: Math.max(1, safeBaseSize - 1), // 确保字体大小不会小于1
      fontWeight: '500' as const,
      lineHeight: safeBaseSize * 1.5,
      includeFontPadding: false, // 安卓特有，减少额外的字体padding
    },
  }) || {};
};

// 获取平台特定的按钮样式
export const getButtonStyle = (): ViewStyle => {
  return Platform.select({
    ios: {
      // iOS使用shadow属性
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
    },
    android: {
      // 安卓使用elevation
      elevation: 3,
    },
  }) || {};
};

// 获取平台特定的卡片样式
export const getCardStyle = (isDark: boolean): ViewStyle => {
  return Platform.select({
    ios: {
      shadowColor: isDark ? '#000' : '#666',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.3 : 0.1,
      shadowRadius: 4,
    },
    android: {
      elevation: 4,
      // 安卓需要背景色才能显示elevation
      backgroundColor: isDark ? '#2D3748' : '#fff',
    },
  }) || {};
};

// 获取平台特定的输入框样式
export const getInputStyle = (isDark: boolean): TextStyle => {
  return Platform.select({
    ios: {
      fontSize: 16,
      paddingVertical: 12,
    },
    android: {
      fontSize: 15,
      paddingVertical: 10,
      textAlignVertical: 'center', // 安卓特有，确保文本垂直居中
    },
  }) || {};
};

// 获取平台特定的monospace字体
export const getMonospaceFont = (): string => {
  return Platform.select({
    ios: 'Courier',
    android: 'monospace',
  }) || 'monospace';
};

// 安全区域底部padding（用于有底部导航栏的情况）
export const getBottomPadding = (hasTabBar: boolean = true): number => {
  if (Platform.OS === 'ios') {
    return hasTabBar ? 80 : 20;
  }
  return hasTabBar ? 60 : 10;
};

// 获取平台特定的滚动视图属性
export const getScrollViewProps = () => {
  return Platform.select({
    ios: {
      bounces: true,
      bouncesZoom: true,
      alwaysBounceVertical: true,
      decelerationRate: 0.998,
      overScrollMode: 'always' as const,
    },
    android: {
      bounces: false,
      bouncesZoom: false,
      alwaysBounceVertical: false,
      decelerationRate: 'normal' as const,
      overScrollMode: 'never' as const,
      // 安卓上添加overScroll效果
      nestedScrollEnabled: true,
    },
  }) || {};
};