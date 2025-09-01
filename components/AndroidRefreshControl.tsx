import React from 'react';
import { RefreshControl, Platform, View, Animated } from 'react-native';
import { useAndroidRefreshAnimation } from '@/utils/androidAnimations';
import { Ionicons } from '@expo/vector-icons';

interface AndroidRefreshControlProps {
  refreshing: boolean;
  onRefresh: () => void;
  tintColor?: string;
  title?: string;
  titleColor?: string;
  progressViewOffset?: number;
}

export const AndroidRefreshControl: React.FC<AndroidRefreshControlProps> = ({
  refreshing,
  onRefresh,
  tintColor = '#8b5cf6',
  title,
  titleColor,
  progressViewOffset,
}) => {
  const { spin } = useAndroidRefreshAnimation(refreshing);

  if (Platform.OS === 'android') {
    // 安卓自定义刷新控件
    return (
      <RefreshControl
        refreshing={refreshing}
        onRefresh={onRefresh}
        colors={[tintColor, '#9b6cf6', '#ab7cf6']} // 渐变色效果
        progressBackgroundColor="#f7f7f7"
        progressViewOffset={progressViewOffset}
        size={RefreshControl.SIZE.DEFAULT}
      />
    );
  }

  // iOS保持原有的RefreshControl
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={tintColor}
      title={title}
      titleColor={titleColor}
    />
  );
};