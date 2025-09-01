import { Animated, Platform, Easing } from 'react-native';
import { useRef, useEffect, useCallback } from 'react';

/**
 * 安卓专属动画效果
 * 提供流畅的过渡动画，替代iOS的弹性效果
 */

// 安卓材料设计的标准动画时长
export const ANDROID_DURATIONS = {
  short: 150,
  medium: 250,
  long: 350,
};

// 安卓推荐的缓动函数
export const ANDROID_EASINGS = {
  standard: Easing.bezier(0.4, 0.0, 0.2, 1), // 标准缓动
  deceleration: Easing.bezier(0.0, 0.0, 0.2, 1), // 减速缓动
  acceleration: Easing.bezier(0.4, 0.0, 1, 1), // 加速缓动
  sharp: Easing.bezier(0.4, 0.0, 0.6, 1), // 急速缓动
};

// 安卓淡入动画
export const useAndroidFadeIn = (delay: number = 0) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (Platform.OS === 'android') {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: ANDROID_DURATIONS.medium,
          delay,
          easing: ANDROID_EASINGS.deceleration,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: ANDROID_DURATIONS.medium,
          delay,
          easing: ANDROID_EASINGS.deceleration,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // iOS保持原有动画
      fadeAnim.setValue(1);
      scaleAnim.setValue(1);
    }
  }, [fadeAnim, scaleAnim, delay]);

  return { fadeAnim, scaleAnim };
};

// 安卓列表项动画（交错动画）
export const useAndroidListAnimation = (index: number) => {
  const translateY = useRef(new Animated.Value(20)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'android') {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: ANDROID_DURATIONS.medium,
          delay: index * 50, // 交错延迟
          easing: ANDROID_EASINGS.deceleration,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: ANDROID_DURATIONS.short,
          delay: index * 50,
          easing: ANDROID_EASINGS.standard,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      translateY.setValue(0);
      opacity.setValue(1);
    }
  }, [translateY, opacity, index]);

  return { translateY, opacity };
};

// 安卓展开/收起动画
export const useAndroidExpandAnimation = (expanded: boolean) => {
  const heightAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'android') {
      Animated.parallel([
        Animated.timing(heightAnim, {
          toValue: expanded ? 1 : 0,
          duration: ANDROID_DURATIONS.medium,
          easing: ANDROID_EASINGS.standard,
          useNativeDriver: false,
        }),
        Animated.timing(rotateAnim, {
          toValue: expanded ? 1 : 0,
          duration: ANDROID_DURATIONS.short,
          easing: ANDROID_EASINGS.standard,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [expanded, heightAnim, rotateAnim]);

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return { heightAnim, rotation };
};

// 安卓按压动画（替代iOS的缩放）
export const useAndroidPressAnimation = () => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const elevationAnim = useRef(new Animated.Value(1)).current;

  const onPressIn = useCallback(() => {
    if (Platform.OS === 'android') {
      // 停止之前的动画
      scaleAnim.stopAnimation();
      elevationAnim.stopAnimation();
      
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0.96,
          duration: ANDROID_DURATIONS.short,
          easing: ANDROID_EASINGS.standard,
          useNativeDriver: true,
        }),
        Animated.timing(elevationAnim, {
          toValue: 0.6,
          duration: ANDROID_DURATIONS.short,
          easing: ANDROID_EASINGS.standard,
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [scaleAnim, elevationAnim]);

  const onPressOut = useCallback(() => {
    if (Platform.OS === 'android') {
      // 停止之前的动画
      scaleAnim.stopAnimation();
      elevationAnim.stopAnimation();
      
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: ANDROID_DURATIONS.short,
          easing: ANDROID_EASINGS.standard,
          useNativeDriver: true,
        }),
        Animated.timing(elevationAnim, {
          toValue: 1,
          duration: ANDROID_DURATIONS.short,
          easing: ANDROID_EASINGS.standard,
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [scaleAnim, elevationAnim]);

  return { scaleAnim, elevationAnim, onPressIn, onPressOut };
};

// 安卓刷新动画
export const useAndroidRefreshAnimation = (refreshing: boolean) => {
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'android' && refreshing) {
      const spinAnimation = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      spinAnimation.start();
      
      return () => spinAnimation.stop();
    }
  }, [refreshing, spinAnim]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return { spin };
};

// 安卓页面切换动画
export const getAndroidScreenAnimation = () => {
  if (Platform.OS !== 'android') return {};
  
  return {
    cardStyleInterpolator: ({ current, layouts }: any) => {
      return {
        cardStyle: {
          transform: [
            {
              translateX: current.progress.interpolate({
                inputRange: [0, 1],
                outputRange: [layouts.screen.width * 0.3, 0],
              }),
            },
          ],
          opacity: current.progress.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [0, 0.7, 1],
          }),
        },
      };
    },
    transitionSpec: {
      open: {
        animation: 'timing',
        config: {
          duration: ANDROID_DURATIONS.medium,
          easing: ANDROID_EASINGS.standard,
        },
      },
      close: {
        animation: 'timing',
        config: {
          duration: ANDROID_DURATIONS.medium,
          easing: ANDROID_EASINGS.standard,
        },
      },
    },
  };
};