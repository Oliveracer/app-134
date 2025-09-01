import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Toast from 'react-native-toast-message';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import React, { useState, useEffect } from 'react';

import { useColorScheme } from '@/hooks/useColorScheme';
import { WalletProvider } from '@/contexts/WalletContext';
import { PaymentPasswordProvider } from '../contexts/PaymentPasswordContext';
import { VideoSplashScreen } from '@/components/VideoSplashScreen';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [showVideoSplash, setShowVideoSplash] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  // 延迟初始化以避免 useInsertionEffect 警告
  useEffect(() => {
    if (loaded) {
      setIsReady(true);
    }
  }, [loaded]);

  if (!loaded || !isReady) {
    // Async font loading only occurs in development.
    return null;
  }

  // 如果正在显示视频启动屏，只渲染视频
  if (showVideoSplash) {
    return (
      <VideoSplashScreen
        onFinish={() => setShowVideoSplash(false)}
        duration={5000} // 5秒
        showSkip={true}
        skipDelay={2000} // 2秒后显示跳过按钮
        videoSource={require('../assets/activities/open.mp4')} // 使用 open.mp4 视频
      />
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <WalletProvider>
        <PaymentPasswordProvider>
          <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <Stack>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="accounts" options={{ headerShown: false }} />
              <Stack.Screen name="create-account" options={{ headerShown: false }} />
              <Stack.Screen name="+not-found" />
            </Stack>
            <StatusBar style="auto" />
          </ThemeProvider>
          <Toast />
        </PaymentPasswordProvider>
      </WalletProvider>
    </GestureHandlerRootView>
  );
}
