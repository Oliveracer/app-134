/**
 * C2C页面专用响应式布局工具
 * 提供统一的C2C页面布局规范和响应式适配
 */

import { Dimensions, Platform, ViewStyle, TextStyle } from 'react-native';
import {
  scaleWidth,
  scaleHeight,
  scaleFontSize,
  scaleSpacing,
  getDeviceType,
  isSmallDevice,
  isTablet,
  screenInfo,
} from './responsiveLayout';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * C2C页面标准间距规范
 */
export const C2C_SPACING = {
  // 页面边距
  pageHorizontal: scaleSpacing(16),
  pageVertical: scaleSpacing(16),

  // 卡片间距
  cardGap: scaleSpacing(12),
  cardPadding: scaleSpacing(16),
  cardRadius: scaleSpacing(12),

  // 内容间距
  sectionGap: scaleSpacing(24),
  itemGap: scaleSpacing(12),
  smallGap: scaleSpacing(8),
  tinyGap: scaleSpacing(4),

  // 输入框
  inputHeight: scaleHeight(48),
  inputPadding: scaleSpacing(12),

  // 按钮
  buttonHeight: scaleHeight(48),
  buttonPaddingH: scaleSpacing(24),
  buttonRadius: scaleSpacing(24),

  // 列表项
  listItemHeight: scaleHeight(64),
  listItemPadding: scaleSpacing(16),
};

/**
 * C2C页面标准字体规范
 */
export const C2C_FONTS = {
  // 标题字体
  titleLarge: scaleFontSize(24),
  titleMedium: scaleFontSize(20),
  titleSmall: scaleFontSize(18),

  // 正文字体
  bodyLarge: scaleFontSize(16),
  bodyMedium: scaleFontSize(14),
  bodySmall: scaleFontSize(12),

  // 说明文字
  caption: scaleFontSize(11),

  // 按钮文字
  button: scaleFontSize(16),

  // 标签文字
  label: scaleFontSize(13),
};

/**
 * C2C页面标准颜色规范
 */
export const C2C_COLORS = {
  // 主色调
  primary: '#8b5cf6',
  primaryLight: '#a78bfa',
  primaryDark: '#7c3aed',

  // 功能色
  success: '#22c55e',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',

  // 文字颜色
  textPrimary: '#0A130F',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  textInverse: '#FFFFFF',

  // 背景色
  bgPrimary: '#FFFFFF',
  bgSecondary: '#F9FAFB',
  bgTertiary: '#F3F4F6',
  bgCard: '#FFFFFF',

  // 边框色
  border: '#E5E7EB',
  borderLight: '#F3F4F6',

  // 分隔线
  divider: '#E5E7EB',
};

/**
 * 获取响应式容器样式
 */
export const getC2CContainerStyle = (options?: {
  maxWidth?: number;
  horizontalPadding?: number;
  verticalPadding?: number;
  backgroundColor?: string;
}): ViewStyle => {
  const {
    maxWidth,
    horizontalPadding = C2C_SPACING.pageHorizontal,
    verticalPadding = C2C_SPACING.pageVertical,
    backgroundColor = C2C_COLORS.bgPrimary,
  } = options || {};

  const baseStyle: ViewStyle = {
    flex: 1,
    backgroundColor,
    paddingHorizontal: horizontalPadding,
    paddingVertical: verticalPadding,
  };

  // 如果指定了最大宽度且当前屏幕宽度超过，则居中显示
  if (maxWidth && SCREEN_WIDTH > maxWidth) {
    return {
      ...baseStyle,
      width: maxWidth,
      alignSelf: 'center',
    };
  }

  return baseStyle;
};

/**
 * 获取响应式卡片样式
 */
export const getC2CCardStyle = (options?: {
  padding?: number;
  backgroundColor?: string;
  shadowEnabled?: boolean;
}): ViewStyle => {
  const {
    padding = C2C_SPACING.cardPadding,
    backgroundColor = C2C_COLORS.bgCard,
    shadowEnabled = true,
  } = options || {};

  const baseStyle: ViewStyle = {
    backgroundColor,
    borderRadius: C2C_SPACING.cardRadius,
    padding,
  };

  if (shadowEnabled && Platform.OS === 'ios') {
    return {
      ...baseStyle,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
    };
  }

  if (shadowEnabled && Platform.OS === 'android') {
    return {
      ...baseStyle,
      elevation: 2,
    };
  }

  return baseStyle;
};

/**
 * 获取响应式按钮样式
 */
export const getC2CButtonStyle = (options?: {
  variant?: 'primary' | 'secondary' | 'outline' | 'text';
  size?: 'small' | 'medium' | 'large';
  fullWidth?: boolean;
  disabled?: boolean;
}): ViewStyle => {
  const {
    variant = 'primary',
    size = 'medium',
    fullWidth = false,
    disabled = false,
  } = options || {};

  // 尺寸配置
  const sizeConfig = {
    small: {
      height: scaleHeight(36),
      paddingHorizontal: scaleSpacing(16),
      borderRadius: scaleSpacing(18),
    },
    medium: {
      height: C2C_SPACING.buttonHeight,
      paddingHorizontal: C2C_SPACING.buttonPaddingH,
      borderRadius: C2C_SPACING.buttonRadius,
    },
    large: {
      height: scaleHeight(56),
      paddingHorizontal: scaleSpacing(32),
      borderRadius: scaleSpacing(28),
    },
  };

  // 变体配置
  const variantConfig = {
    primary: {
      backgroundColor: disabled ? '#D1D5DB' : C2C_COLORS.primary,
    },
    secondary: {
      backgroundColor: disabled ? '#F3F4F6' : C2C_COLORS.bgSecondary,
    },
    outline: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: disabled ? '#D1D5DB' : C2C_COLORS.primary,
    },
    text: {
      backgroundColor: 'transparent',
    },
  };

  return {
    ...sizeConfig[size],
    ...variantConfig[variant],
    justifyContent: 'center',
    alignItems: 'center',
    ...(fullWidth && { width: '100%' }),
  };
};

/**
 * 获取响应式按钮文字样式
 */
export const getC2CButtonTextStyle = (options?: {
  variant?: 'primary' | 'secondary' | 'outline' | 'text';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
}): TextStyle => {
  const {
    variant = 'primary',
    size = 'medium',
    disabled = false,
  } = options || {};

  // 尺寸配置
  const sizeConfig = {
    small: { fontSize: scaleFontSize(14) },
    medium: { fontSize: C2C_FONTS.button },
    large: { fontSize: scaleFontSize(18) },
  };

  // 变体配置
  const variantConfig = {
    primary: {
      color: C2C_COLORS.textInverse,
      fontWeight: '600' as const,
    },
    secondary: {
      color: C2C_COLORS.textPrimary,
      fontWeight: '600' as const,
    },
    outline: {
      color: disabled ? '#9CA3AF' : C2C_COLORS.primary,
      fontWeight: '600' as const,
    },
    text: {
      color: disabled ? '#9CA3AF' : C2C_COLORS.primary,
      fontWeight: '500' as const,
    },
  };

  return {
    ...sizeConfig[size],
    ...variantConfig[variant],
    ...(disabled && variant === 'primary' && { color: '#9CA3AF' }),
  };
};

/**
 * 获取响应式输入框样式
 */
export const getC2CInputStyle = (options?: {
  height?: number;
  multiline?: boolean;
  error?: boolean;
}): ViewStyle => {
  const {
    height = C2C_SPACING.inputHeight,
    multiline = false,
    error = false,
  } = options || {};

  return {
    height: multiline ? undefined : height,
    minHeight: multiline ? scaleHeight(80) : height,
    paddingHorizontal: C2C_SPACING.inputPadding,
    paddingVertical: multiline ? C2C_SPACING.inputPadding : scaleSpacing(8),
    backgroundColor: C2C_COLORS.bgSecondary,
    borderRadius: scaleSpacing(8),
    borderWidth: 1,
    borderColor: error ? C2C_COLORS.error : 'transparent',
    fontSize: C2C_FONTS.bodyLarge,
    color: C2C_COLORS.textPrimary,
    ...(multiline && { textAlignVertical: 'top' }),
  };
};

/**
 * 获取响应式列表项样式
 */
export const getC2CListItemStyle = (options?: {
  height?: number;
  pressable?: boolean;
}): ViewStyle => {
  const {
    height = C2C_SPACING.listItemHeight,
    pressable = true,
  } = options || {};

  return {
    minHeight: height,
    paddingHorizontal: C2C_SPACING.listItemPadding,
    paddingVertical: scaleSpacing(12),
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C2C_COLORS.bgPrimary,
    ...(pressable && {
      borderBottomWidth: 1,
      borderBottomColor: C2C_COLORS.divider,
    }),
  };
};

/**
 * 获取响应式网格布局配置
 */
export const getC2CGridConfig = (options?: {
  minItemWidth?: number;
  gap?: number;
  columns?: number;
}) => {
  const {
    minItemWidth = scaleWidth(100),
    gap = C2C_SPACING.itemGap,
    columns,
  } = options || {};

  const deviceType = getDeviceType();

  // 根据设备类型自动计算列数
  let calculatedColumns = columns;
  if (!calculatedColumns) {
    if (deviceType === 'xlarge') {
      calculatedColumns = 4;
    } else if (deviceType === 'large') {
      calculatedColumns = 3;
    } else if (deviceType === 'medium') {
      calculatedColumns = 2;
    } else {
      calculatedColumns = 2;
    }
  }

  const totalGap = gap * (calculatedColumns - 1);
  const availableWidth = SCREEN_WIDTH - (C2C_SPACING.pageHorizontal * 2) - totalGap;
  const itemWidth = availableWidth / calculatedColumns;

  return {
    columns: calculatedColumns,
    itemWidth,
    gap,
  };
};

/**
 * 响应式文字截断
 */
export const getC2CTextTruncate = (maxLines: number = 1): TextStyle => {
  return {
    numberOfLines: maxLines,
    ellipsizeMode: 'tail' as const,
  };
};

/**
 * 响应式图片容器
 */
export const getC2CImageContainerStyle = (options?: {
  aspectRatio?: number;
  width?: number | string;
  borderRadius?: number;
}): ViewStyle => {
  const {
    aspectRatio = 16 / 9,
    width = '100%',
    borderRadius = scaleSpacing(8),
  } = options || {};

  return {
    width,
    aspectRatio,
    borderRadius,
    overflow: 'hidden',
    backgroundColor: C2C_COLORS.bgTertiary,
  };
};

/**
 * 响应式分隔线样式
 */
export const getC2CDividerStyle = (options?: {
  vertical?: boolean;
  spacing?: number;
}): ViewStyle => {
  const {
    vertical = false,
    spacing = C2C_SPACING.itemGap,
  } = options || {};

  if (vertical) {
    return {
      width: 1,
      height: '100%',
      backgroundColor: C2C_COLORS.divider,
      marginHorizontal: spacing,
    };
  }

  return {
    height: 1,
    width: '100%',
    backgroundColor: C2C_COLORS.divider,
    marginVertical: spacing,
  };
};

/**
 * 响应式标签样式
 */
export const getC2CTagStyle = (options?: {
  variant?: 'success' | 'warning' | 'error' | 'info' | 'default';
  size?: 'small' | 'medium';
}): ViewStyle => {
  const {
    variant = 'default',
    size = 'medium',
  } = options || {};

  const variantConfig = {
    success: { backgroundColor: '#DCFCE7', borderColor: C2C_COLORS.success },
    warning: { backgroundColor: '#FEF3C7', borderColor: C2C_COLORS.warning },
    error: { backgroundColor: '#FEE2E2', borderColor: C2C_COLORS.error },
    info: { backgroundColor: '#DBEAFE', borderColor: C2C_COLORS.info },
    default: { backgroundColor: C2C_COLORS.bgTertiary, borderColor: C2C_COLORS.border },
  };

  const sizeConfig = {
    small: {
      paddingHorizontal: scaleSpacing(8),
      paddingVertical: scaleSpacing(2),
      borderRadius: scaleSpacing(4),
    },
    medium: {
      paddingHorizontal: scaleSpacing(12),
      paddingVertical: scaleSpacing(4),
      borderRadius: scaleSpacing(6),
    },
  };

  return {
    ...sizeConfig[size],
    ...variantConfig[variant],
    borderWidth: 1,
    alignSelf: 'flex-start',
  };
};

/**
 * 响应式标签文字样式
 */
export const getC2CTagTextStyle = (options?: {
  variant?: 'success' | 'warning' | 'error' | 'info' | 'default';
  size?: 'small' | 'medium';
}): TextStyle => {
  const {
    variant = 'default',
    size = 'medium',
  } = options || {};

  const variantConfig = {
    success: { color: '#15803D' },
    warning: { color: '#92400E' },
    error: { color: '#991B1B' },
    info: { color: '#1E40AF' },
    default: { color: C2C_COLORS.textSecondary },
  };

  const sizeConfig = {
    small: { fontSize: scaleFontSize(10) },
    medium: { fontSize: C2C_FONTS.caption },
  };

  return {
    ...sizeConfig[size],
    ...variantConfig[variant],
    fontWeight: '500',
  };
};

/**
 * 导出设备信息（用于条件渲染）
 */
export const c2cDeviceInfo = {
  isSmall: isSmallDevice(),
  isTablet: isTablet(),
  deviceType: getDeviceType(),
  ...screenInfo,
};

/**
 * 响应式触控区域最小尺寸（确保触控友好）
 */
export const C2C_MIN_TOUCH_SIZE = Platform.select({
  ios: 44,
  android: 48,
  default: 44,
});

/**
 * 获取响应式触控区域样式
 */
export const getC2CTouchableStyle = (style?: ViewStyle): ViewStyle => {
  return {
    minWidth: C2C_MIN_TOUCH_SIZE,
    minHeight: C2C_MIN_TOUCH_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    ...style,
  };
};

/**
 * 创建响应式布局Hook助手
 */
export const c2cLayoutHelpers = {
  spacing: C2C_SPACING,
  fonts: C2C_FONTS,
  colors: C2C_COLORS,
  deviceInfo: c2cDeviceInfo,
  getContainerStyle: getC2CContainerStyle,
  getCardStyle: getC2CCardStyle,
  getButtonStyle: getC2CButtonStyle,
  getButtonTextStyle: getC2CButtonTextStyle,
  getInputStyle: getC2CInputStyle,
  getListItemStyle: getC2CListItemStyle,
  getGridConfig: getC2CGridConfig,
  getImageContainerStyle: getC2CImageContainerStyle,
  getDividerStyle: getC2CDividerStyle,
  getTagStyle: getC2CTagStyle,
  getTagTextStyle: getC2CTagTextStyle,
  getTouchableStyle: getC2CTouchableStyle,
};
