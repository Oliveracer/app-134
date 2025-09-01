import React, { useRef, useEffect, useState } from 'react';
import { View, Animated, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from './ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';

const { width: screenWidth } = Dimensions.get('window');

// 预定义的科幻色彩主题
export const SCIFI_THEMES = {
  life: {
    colors: ['#8b5cf6', '#a855f7', '#c084fc', '#ddd6fe'],
    shadowColor: '#8b5cf6',
    name: 'LIFE紫色系'
  },
  cyber: {
    colors: ['#00f5ff', '#0080ff', '#8000ff', '#ff0080'],
    shadowColor: '#00f5ff', 
    name: '赛博朋克'
  },
  matrix: {
    colors: ['#00ff00', '#80ff00', '#ffff00', '#ff8000'],
    shadowColor: '#00ff00',
    name: '矩阵绿光'
  },
  neon: {
    colors: ['#ff0080', '#ff8000', '#ffff00', '#80ff00'],
    shadowColor: '#ff0080',
    name: '霓虹彩虹'
  }
} as const;

// 动画类型
export type AnimationType = 'flow' | 'pulse' | 'glow' | 'rainbow' | 'breathe';

// 组件Props
interface SciFiAnimatedTitleProps {
  title: string;
  theme?: keyof typeof SCIFI_THEMES;
  animationType?: AnimationType;
  fontSize?: number;
  duration?: number;
  intensity?: number; // 动画强度 0-1
  disabled?: boolean; // 禁用动画
  style?: any;
}

export default function SciFiAnimatedTitle({
  title,
  theme = 'life',
  animationType = 'flow',
  fontSize = 28,
  duration = 3000,
  intensity = 0.8,
  disabled = false,
  style
}: SciFiAnimatedTitleProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  // 动画值
  const flowAnimation = useRef(new Animated.Value(0)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const glowAnimation = useRef(new Animated.Value(0)).current;
  const rainbowAnimation = useRef(new Animated.Value(0)).current;
  const breatheAnimation = useRef(new Animated.Value(1)).current;
  
  // 动画控制
  const [isAnimating, setIsAnimating] = useState(!disabled);
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);
  
  const themeColors = SCIFI_THEMES[theme];
  
  // 启动动画
  const startAnimation = () => {
    if (disabled || !isAnimating) return;
    
    switch (animationType) {
      case 'flow':
        animationRef.current = Animated.loop(
          Animated.timing(flowAnimation, {
            toValue: 1,
            duration: duration,
            useNativeDriver: false,
          }),
          { iterations: -1 }
        );
        break;
        
      case 'pulse':
        animationRef.current = Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnimation, {
              toValue: 1 + intensity * 0.3,
              duration: duration / 2,
              useNativeDriver: false,
            }),
            Animated.timing(pulseAnimation, {
              toValue: 1,
              duration: duration / 2,
              useNativeDriver: false,
            }),
          ]),
          { iterations: -1 }
        );
        break;
        
      case 'glow':
        animationRef.current = Animated.loop(
          Animated.timing(glowAnimation, {
            toValue: 1,
            duration: duration,
            useNativeDriver: false,
          }),
          { iterations: -1 }
        );
        break;
        
      case 'rainbow':
        animationRef.current = Animated.loop(
          Animated.timing(rainbowAnimation, {
            toValue: 1,
            duration: duration * 2,
            useNativeDriver: false,
          }),
          { iterations: -1 }
        );
        break;
        
      case 'breathe':
        animationRef.current = Animated.loop(
          Animated.sequence([
            Animated.timing(breatheAnimation, {
              toValue: 1 + intensity * 0.1,
              duration: duration,
              useNativeDriver: false,
            }),
            Animated.timing(breatheAnimation, {
              toValue: 1,
              duration: duration,
              useNativeDriver: false,
            }),
          ]),
          { iterations: -1 }
        );
        break;
    }
    
    animationRef.current?.start();
  };
  
  // 停止动画
  const stopAnimation = () => {
    animationRef.current?.stop();
    animationRef.current = null;
  };
  
  // 组件挂载时启动动画
  useEffect(() => {
    if (isAnimating) {
      startAnimation();
    } else {
      stopAnimation();
    }
    
    return () => {
      stopAnimation();
    };
  }, [animationType, duration, intensity, isAnimating, disabled]);
  
  // 根据动画类型计算样式
  const getAnimatedStyle = () => {
    const baseStyle = {
      fontSize: fontSize,
      fontWeight: 'bold' as const,
      textAlign: 'center' as const,
      color: 'white', // 改为白色
    };
    
    switch (animationType) {
      case 'flow':
        return {
          ...baseStyle,
          transform: [
            {
              scale: breatheAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [0.98, 1.02],
              }),
            },
          ],
        };
        
      case 'pulse':
        return {
          ...baseStyle,
          opacity: pulseAnimation.interpolate({
            inputRange: [1, 1.3],
            outputRange: [0.8, 1],
            extrapolate: 'clamp',
          }),
          transform: [
            {
              scale: pulseAnimation,
            },
          ],
        };
        
      case 'glow':
        return {
          ...baseStyle,
          shadowOpacity: glowAnimation.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [0.3, 0.8, 0.3],
          }),
        };
        
      case 'breathe':
        return {
          ...baseStyle,
          transform: [
            {
              scale: breatheAnimation,
            },
          ],
        };
        
      default:
        return baseStyle;
    }
  };
  
  // 计算渐变位置
  const getGradientColors = () => {
    if (animationType === 'flow') {
      const position = flowAnimation.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
      });
      
      // 创建流动效果的颜色数组
      return themeColors.colors;
    }
    
    if (animationType === 'rainbow') {
      // 彩虹效果 - 色相旋转
      return themeColors.colors;
    }
    
    return themeColors.colors;
  };
  
  // 计算渐变位置
  const getGradientLocations = () => {
    if (animationType === 'flow') {
      return flowAnimation.interpolate({
        inputRange: [0, 1],
        outputRange: [[-0.5, 0, 0.5, 1], [0, 0.5, 1, 1.5]],
      });
    }
    return undefined;
  };
  
  return (
    <View style={[styles.container, style]}>
      {/* 背景光晕效果 */}
      {(animationType === 'glow' || animationType === 'pulse') && (
        <Animated.View
          style={[
            styles.glowBackground,
            {
              backgroundColor: themeColors.shadowColor,
              opacity: animationType === 'glow' 
                ? glowAnimation.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0.1, 0.3, 0.1],
                  })
                : pulseAnimation.interpolate({
                    inputRange: [1, 1.3],
                    outputRange: [0.1, 0.3],
                    extrapolate: 'clamp',
                  }),
              transform: [
                {
                  scale: animationType === 'glow'
                    ? glowAnimation.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [1, 1.2, 1],
                      })
                    : pulseAnimation,
                },
              ],
            },
          ]}
        />
      )}
      
      {/* 主标题 */}
      <View style={styles.titleContainer}>
        <Animated.Text style={[getAnimatedStyle(), styles.titleText]}>
          {title}
        </Animated.Text>
      </View>
      
      {/* 流动渐变覆盖层 */}
      {animationType === 'flow' && (
        <Animated.View
          style={[
            styles.flowOverlay,
            {
              transform: [
                {
                  translateX: flowAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-screenWidth, screenWidth],
                  }),
                },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={['transparent', 'rgba(255,255,255,0.3)', 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFillObject}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  glowBackground: {
    position: 'absolute',
    width: '120%',
    height: '200%',
    borderRadius: 50,
    zIndex: 0,
  },
  titleContainer: {
    position: 'relative',
    zIndex: 2,
    overflow: 'hidden',
    borderRadius: 10,
  },
  titleText: {
    // 文字样式将通过 getAnimatedStyle 动态设置
    zIndex: 3,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    color: 'white', // 强制设置为白色
  },
  flowOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: 200,
    zIndex: 1,
  },
});