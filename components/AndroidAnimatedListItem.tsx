import React from 'react';
import { Animated, Platform } from 'react-native';
import { useAndroidListAnimation } from '@/utils/androidAnimations';

interface AndroidAnimatedListItemProps {
  index: number;
  children: React.ReactNode;
  scrollY?: Animated.Value;
}

export const AndroidAnimatedListItem: React.FC<AndroidAnimatedListItemProps> = ({ 
  index, 
  children, 
  scrollY 
}) => {
  const { translateY, opacity } = useAndroidListAnimation(index);

  if (Platform.OS === 'android') {
    return (
      <Animated.View
        style={{
          opacity,
          transform: [{ translateY }],
        }}
      >
        {children}
      </Animated.View>
    );
  }

  // iOS保持原有的滚动动画
  if (scrollY) {
    return (
      <Animated.View
        style={{
          transform: [
            {
              scale: scrollY.interpolate({
                inputRange: [-50, 0, 50],
                outputRange: [1.02, 1, 0.98],
                extrapolate: 'clamp',
              }),
            },
          ],
        }}
      >
        {children}
      </Animated.View>
    );
  }

  return <>{children}</>;
};