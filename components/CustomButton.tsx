import React from 'react';
import { 
  TouchableOpacity, 
  StyleSheet, 
  ViewStyle, 
  TextStyle, 
  ActivityIndicator,
  View,
  Platform,
  TouchableNativeFeedback
} from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';
// import { useAndroidPressAnimation } from '@/utils/androidAnimations';

interface CustomButtonProps {
  title?: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'transparent';
  size?: 'small' | 'medium' | 'large';
  icon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  backgroundColor?: string;
  textColor?: string;
  fullWidth?: boolean;
  borderRadius?: number;
}

export function CustomButton({
  title,
  onPress,
  disabled = false,
  loading = false,
  variant = 'primary',
  size = 'medium',
  icon,
  style,
  textStyle,
  backgroundColor,
  textColor,
  fullWidth = false,
  borderRadius,
}: CustomButtonProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  // 暂时禁用自定义动画，仅使用原生涟漪效果
  // const { scaleAnim, elevationAnim, onPressIn, onPressOut } = useAndroidPressAnimation();

  // 获取变体颜色
  const getVariantColors = () => {
    switch (variant) {
      case 'primary':
        return {
          bg: backgroundColor || '#667eea',
          text: textColor || '#ffffff',
          disabledBg: '#718096',
          disabledText: '#ffffff',
        };
      case 'secondary':
        return {
          bg: backgroundColor || (isDark ? '#4A5568' : '#E2E8F0'),
          text: textColor || (isDark ? '#ffffff' : '#333333'),
          disabledBg: '#718096',
          disabledText: isDark ? '#ffffff' : '#333333',
        };
      case 'danger':
        return {
          bg: backgroundColor || '#F56565',
          text: textColor || '#ffffff',
          disabledBg: '#718096',
          disabledText: '#ffffff',
        };
      case 'success':
        return {
          bg: backgroundColor || '#48BB78',
          text: textColor || '#ffffff',
          disabledBg: '#718096',
          disabledText: '#ffffff',
        };
      case 'transparent':
        return {
          bg: backgroundColor || 'transparent',
          text: textColor || (isDark ? '#CBD5E0' : '#4A5568'),
          disabledBg: 'transparent',
          disabledText: '#718096',
        };
      default:
        return {
          bg: backgroundColor || '#667eea',
          text: textColor || '#ffffff',
          disabledBg: '#718096',
          disabledText: '#ffffff',
        };
    }
  };

  // 获取尺寸样式
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          paddingHorizontal: 12,
          paddingVertical: 6,
          fontSize: 12,
          iconSize: 16,
        };
      case 'medium':
        return {
          paddingHorizontal: 16,
          paddingVertical: 10,
          fontSize: 14,
          iconSize: 18,
        };
      case 'large':
        return {
          paddingHorizontal: 20,
          paddingVertical: 12,
          fontSize: 16,
          iconSize: 20,
        };
      default:
        return {
          paddingHorizontal: 16,
          paddingVertical: 10,
          fontSize: 14,
          iconSize: 18,
        };
    }
  };

  const colors = getVariantColors();
  const sizeStyles = getSizeStyles();
  const isDisabled = disabled || loading;

  const buttonStyle: ViewStyle = {
    backgroundColor: isDisabled ? colors.disabledBg : colors.bg,
    paddingHorizontal: sizeStyles.paddingHorizontal,
    paddingVertical: sizeStyles.paddingVertical,
    borderRadius: borderRadius !== undefined ? borderRadius : 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: size === 'large' ? 48 : size === 'medium' ? 40 : 32,
    opacity: isDisabled && !loading ? 0.6 : 1,
    // iOS 阴影
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: variant !== 'transparent' ? 0.1 : 0,
    shadowRadius: 2,
    // Android 阴影
    elevation: variant !== 'transparent' ? 1 : 0,
    ...(fullWidth && { flex: 1 }),
    ...style,
  };

  const buttonTextStyle: TextStyle = {
    color: isDisabled ? colors.disabledText : colors.text,
    fontSize: sizeStyles.fontSize,
    fontWeight: '600',
    textAlign: 'center',
    ...textStyle,
  };

  // 安卓使用原生涟漪效果
  if (Platform.OS === 'android' && Platform.Version >= 21) {
    return (
      <TouchableNativeFeedback
        onPress={onPress}
        disabled={isDisabled}
        background={TouchableNativeFeedback.Ripple(
          variant === 'transparent' ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.3)',
          false
        )}
      >
        <View 
          style={[
            buttonStyle,
            {
              elevation: variant !== 'transparent' ? 3 : 0,
            },
            style
          ]}
        >
          {loading ? (
            <ActivityIndicator 
              size="small" 
              color={colors.text}
              style={{ marginRight: title ? 8 : 0 }} 
            />
          ) : icon ? (
            <View style={{ marginRight: title ? 8 : 0 }}>
              {icon}
            </View>
          ) : null}
          
          {title && (
            <ThemedText style={buttonTextStyle}>
              {title}
            </ThemedText>
          )}
        </View>
      </TouchableNativeFeedback>
    );
  }

  // iOS保持原有的TouchableOpacity
  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator 
          size="small" 
          color={colors.text}
          style={{ marginRight: title ? 8 : 0 }} 
        />
      ) : icon ? (
        <View style={{ marginRight: title ? 8 : 0 }}>
          {icon}
        </View>
      ) : null}
      
      {title && (
        <ThemedText style={buttonTextStyle}>
          {title}
        </ThemedText>
      )}
    </TouchableOpacity>
  );
}

// 预设样式的快捷组件
export const PrimaryButton = (props: Omit<CustomButtonProps, 'variant'>) => (
  <CustomButton {...props} variant="primary" />
);

export const SecondaryButton = (props: Omit<CustomButtonProps, 'variant'>) => (
  <CustomButton {...props} variant="secondary" />
);

export const DangerButton = (props: Omit<CustomButtonProps, 'variant'>) => (
  <CustomButton {...props} variant="danger" />
);

export const SuccessButton = (props: Omit<CustomButtonProps, 'variant'>) => (
  <CustomButton {...props} variant="success" />
);

export const TransparentButton = (props: Omit<CustomButtonProps, 'variant'>) => (
  <CustomButton {...props} variant="transparent" />
);