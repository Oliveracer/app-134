import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Toast from 'react-native-toast-message';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import React, { useState } from 'react';

import { useColorScheme } from '@/hooks/useColorScheme';
import { WalletProvider } from '@/contexts/WalletContext';
import { PaymentPasswordProvider } from '../contexts/PaymentPasswordContext';
import { VideoSplashScreen } from '@/components/VideoSplashScreen';
import { WalletGuard } from '@/components/WalletGuard';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [showVideoSplash, setShowVideoSplash] = useState(true); // 始终显示视频启动屏

  // 始终显示视频启动屏
  return (
    <VideoSplashScreen
      onFinish={() => setShowVideoSplash(false)}
      duration={5000} // 5秒
      showSkip={false} // 不显示跳过按钮
      skipDelay={0}
      videoSource={require('../assets/activities/open.mp4')} // 使用 open.mp4 视频
    />
  );
}
