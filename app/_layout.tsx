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
  const [showVideoSplash, setShowVideoSplash] = useState(false); // 暂时禁用视频启动屏

  // 如果正在显示视频启动屏，只渲染视频
  if (showVideoSplash) {
    return (
      <VideoSplashScreen
        onFinish={() => setShowVideoSplash(false)}
        duration={5000} // 5秒
        showSkip={true}
        skipDelay={0} // 立即显示跳过按钮
        videoSource={require('../assets/activities/open.mp4')} // 使用 open.mp4 视频
      />
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <WalletProvider>
        <PaymentPasswordProvider>
          <WalletGuard>
            <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
              <Stack>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="accounts" options={{ headerShown: false }} />
                <Stack.Screen name="create-account" options={{ headerShown: false }} />
                <Stack.Screen name="create-mnemonic" options={{ headerShown: false }} />
                <Stack.Screen name="create-wallet" options={{ headerShown: false }} />
                <Stack.Screen name="import-wallet" options={{ headerShown: false }} />
                <Stack.Screen name="switch-account" options={{ headerShown: false }} />
                <Stack.Screen name="add-shipping-address" options={{ headerShown: false }} />
                <Stack.Screen name="nft-detail" options={{ headerShown: false }} />
                <Stack.Screen name="+not-found" />
              </Stack>
              <StatusBar style="auto" />
            </ThemeProvider>
            <Toast />
          </WalletGuard>
        </PaymentPasswordProvider>
      </WalletProvider>
    </GestureHandlerRootView>
  );
}
