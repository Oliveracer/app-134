import React from 'react';
import { Animated, Platform } from 'react-native';
import { Card } from 'react-native-elements';
import { useAndroidFadeIn } from '@/utils/androidAnimations';

interface AndroidAnimatedCardProps {
  delay?: number;
  children: React.ReactNode;
  containerStyle?: any;
  [key: string]: any;
}

export const AndroidAnimatedCard: React.FC<AndroidAnimatedCardProps> = ({
  delay = 0,
  children,
  containerStyle,
  ...props
}) => {
  const { fadeAnim, scaleAnim } = useAndroidFadeIn(delay);

  if (Platform.OS === 'android') {
    return (
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        }}
      >
        <Card containerStyle={containerStyle} {...props as any}>
          {children}
        </Card>
      </Animated.View>
    );
  }

  // iOS保持原有的Card
  return (
    <Card containerStyle={containerStyle} {...props as any}>
      {children}
    </Card>
  );
};