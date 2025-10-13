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
  const [showVideoSplash, setShowVideoSplash] = useState(true); // 暂时禁用视频启动屏

  // 如果正在显示视频启动屏，只渲染视频
  if (showVideoSplash) {
    return (
      <VideoSplashScreen
        onFinish={() => setShowVideoSplash(false)}
        duration={10000} // 10秒
        showSkip={false}
        // skipDelay={1000} //  1秒后显示跳过按钮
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
                <Stack.Screen name="edit-shipping-address" options={{ headerShown: false }} />
                <Stack.Screen
                  name="manage-shipping-addresses"
                  options={{
                    headerShown: true,
                    title: '收货地址管理',
                    headerTitleAlign: 'center',
                  }}
                />
                <Stack.Screen name="create-post" options={{ headerShown: false }} />
                <Stack.Screen name="search" options={{ headerShown: false }} />
                <Stack.Screen name="backup" options={{ headerShown: false }} />
                <Stack.Screen name="backup-steps" options={{ headerShown: false }} />
                <Stack.Screen name="backup-step1" options={{ headerShown: false }} />
                <Stack.Screen name="backup-step2" options={{ headerShown: false }} />
                <Stack.Screen name="backup-step3" options={{ headerShown: false }} />
                <Stack.Screen name="backup-mnemonic" options={{ headerShown: false }} />
                <Stack.Screen name="new-page" options={{ headerShown: false }} />
                <Stack.Screen name="orders" options={{ headerShown: false }} />
                <Stack.Screen name="ads" options={{ headerShown: false }} />
                <Stack.Screen name="chat" options={{ headerShown: false }} />
                <Stack.Screen name="nft-detail" options={{ headerShown: false }} />
                <Stack.Screen name="c2c" options={{ headerShown: false }} />
                <Stack.Screen name="publish-ad" options={{ headerShown: false }} />
                <Stack.Screen name="merchant-application" options={{ headerShown: false }} />
                <Stack.Screen name="identity-verification" options={{ headerShown: false }} />
                <Stack.Screen name="merchant-certification-buy" options={{ headerShown: false }} />
                <Stack.Screen name="merchant-certification-sell" options={{ headerShown: false }} />
                <Stack.Screen name="eco-tourism" options={{ headerShown: false }} />
                <Stack.Screen name="travel-nft" options={{ headerShown: false }} />
                <Stack.Screen name="(nft-tabs)" options={{ headerShown: false }} />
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
