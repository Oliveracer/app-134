import React, { useRef, useEffect } from 'react';
import { View, Animated, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useColorScheme } from '@/hooks/useColorScheme';

type LoadingVariant = 'spinner' | 'dots' | 'pulse' | 'gradient' | 'modern';

interface LoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large';
  color?: string;
  style?: any;
  variant?: LoadingVariant;
  text?: string;
  showText?: boolean;
}

export function LoadingSpinner({ 
  size = 'medium', 
  color,
  style,
  variant = 'modern',
  text = '',
  showText = false
}: LoadingSpinnerProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  const spinValue = useRef(new Animated.Value(0)).current;
  const pulseValue = useRef(new Animated.Value(0)).current;
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spinAnimation = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      })
    );

    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseValue, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseValue, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );

    const dotAnimation = Animated.loop(
      Animated.stagger(200, [
        Animated.sequence([
          Animated.timing(dot1, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(dot1, { toValue: 0, duration: 400, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(dot2, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(dot2, { toValue: 0, duration: 400, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(dot3, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(dot3, { toValue: 0, duration: 400, useNativeDriver: true }),
        ]),
      ])
    );

    spinAnimation.start();
    pulseAnimation.start();
    dotAnimation.start();
    
    return () => {
      spinAnimation.stop();
      pulseAnimation.stop();
      dotAnimation.stop();
    };
  }, [spinValue, pulseValue, dot1, dot2, dot3]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const pulse = pulseValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1.2],
  });

  const opacity = pulseValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1],
  });

  const getSize = () => {
    switch (size) {
      case 'small':
        return { icon: 16, circle: 32 };
      case 'large':
        return { icon: 32, circle: 64 };
      default:
        return { icon: 24, circle: 48 };
    }
  };

  const sizes = getSize();
  const defaultColor = color || (isDark ? '#fff' : '#667eea');

  const renderSpinner = () => {
    switch (variant) {
      case 'spinner':
        return (
          <Animated.View
            style={[
              styles.spinner,
              {
                transform: [{ rotate: spin }],
              },
            ]}
          >
            <Ionicons
              name="refresh"
              size={sizes.icon}
              color={defaultColor}
            />
          </Animated.View>
        );

      case 'dots':
        const dotScale = (dotValue: Animated.Value) =>
          dotValue.interpolate({
            inputRange: [0, 1],
            outputRange: [0.7, 1.3],
          });

        return (
          <View style={styles.dotsContainer}>
            <Animated.View
              style={[
                styles.dot,
                {
                  backgroundColor: defaultColor,
                  transform: [{ scale: dotScale(dot1) }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.dot,
                {
                  backgroundColor: defaultColor,
                  transform: [{ scale: dotScale(dot2) }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.dot,
                {
                  backgroundColor: defaultColor,
                  transform: [{ scale: dotScale(dot3) }],
                },
              ]}
            />
          </View>
        );

      case 'pulse':
        return (
          <Animated.View
            style={[
              styles.pulseContainer,
              {
                width: sizes.circle,
                height: sizes.circle,
                borderRadius: sizes.circle / 2,
                backgroundColor: defaultColor,
                transform: [{ scale: pulse }],
                opacity,
              },
            ]}
          />
        );

      case 'gradient':
        return (
          <Animated.View
            style={[
              styles.gradientContainer,
              {
                transform: [{ rotate: spin }],
              },
            ]}
          >
            <LinearGradient
              colors={[defaultColor, 'transparent', defaultColor]}
              style={[
                styles.gradientSpinner,
                {
                  width: sizes.circle,
                  height: sizes.circle,
                  borderRadius: sizes.circle / 2,
                },
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
          </Animated.View>
        );

      case 'modern':
      default:
        return (
          <Animated.View
            style={[
              styles.modernContainer,
              {
                transform: [{ rotate: spin }],
              },
            ]}
          >
            <View
              style={[
                styles.modernSpinner,
                {
                  width: sizes.circle,
                  height: sizes.circle,
                  borderRadius: sizes.circle / 2,
                  borderTopColor: defaultColor,
                  borderRightColor: defaultColor + '30',
                  borderBottomColor: 'transparent',
                  borderLeftColor: 'transparent',
                },
              ]}
            />
          </Animated.View>
        );
    }
  };

  return (
    <View style={[styles.container, style]}>
      {renderSpinner()}
      {(showText || text) && (
        <Text style={[styles.loadingText, { color: defaultColor }]}>
          {text || '加载中...'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  spinner: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 2,
  },
  pulseContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradientContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradientSpinner: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  modernContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  modernSpinner: {
    borderWidth: 3,
    borderStyle: 'solid',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.7,
  },
});