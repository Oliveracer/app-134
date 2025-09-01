import React from 'react';
import { Animated, Platform, View, LayoutAnimation, UIManager } from 'react-native';
import { useAndroidExpandAnimation } from '@/utils/androidAnimations';

// 启用安卓的LayoutAnimation
// 注意：在 React Native 新架构中，这个设置已经不再需要
// if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
//   UIManager.setLayoutAnimationEnabledExperimental(true);
// }

interface AndroidExpandableViewProps {
  expanded: boolean;
  children: React.ReactNode;
  style?: any;
}

export const AndroidExpandableView: React.FC<AndroidExpandableViewProps> = ({ 
  expanded, 
  children,
  style 
}) => {
  React.useEffect(() => {
    if (Platform.OS === 'android') {
      // 安卓使用LayoutAnimation
      LayoutAnimation.configureNext(
        LayoutAnimation.create(
          250,
          LayoutAnimation.Types.easeInEaseOut,
          LayoutAnimation.Properties.opacity
        )
      );
    }
  }, [expanded]);

  if (!expanded) return null;

  return (
    <View style={style}>
      {children}
    </View>
  );
};