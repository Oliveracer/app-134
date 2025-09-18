import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HapticTab } from '@/components/HapticTab';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { useColorScheme } from '@/hooks/useColorScheme';
import {
  HomeIconUnselected,
  HomeIconSelected,
  SocialIconUnselected,
  SocialIconSelected,
  BrowserIconUnselected,
  BrowserIconSelected,
  DataIconUnselected,
  DataIconSelected,
  HealthIconUnselected,
  HealthIconSelected
} from '@/components/TabIcons';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: isDark ? '#8b5cf6' : '#6b21a8',
        tabBarInactiveTintColor: isDark ? '#8899AA' : '#CBD5E0',
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: Platform.select({
          ios: {
            position: 'absolute',
            backgroundColor: isDark ? 'rgba(26, 26, 46, 0.95)' : 'rgba(255, 255, 255, 0.95)',
            borderTopWidth: 0,
            elevation: 0,
            height: 60,
            paddingBottom: 20,
            paddingTop: 10,
          },
          default: {
            backgroundColor: isDark ? '#1a1a2e' : '#fff',
            borderTopColor: isDark ? '#2D3748' : '#E2E8F0',
            borderTopWidth: 1,
            elevation: 8,
            height: 50 + insets.bottom,
            paddingBottom: insets.bottom > 0 ? insets.bottom / 2 + 5 : 10,
            paddingTop: 5,
          },
        }),
        tabBarLabelStyle: Platform.select({
          ios: {
            display: 'none',
          },
          android: {
            display: 'none',
          },
        }),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: '首页',
          tabBarIcon: ({ focused }) => (
            focused ? <HomeIconSelected size={24} /> : <HomeIconUnselected size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="community"
        options={{
          title: '社区',
          tabBarIcon: ({ focused }) => (
            focused ? <DataIconSelected size={24} /> : <DataIconUnselected size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="browser"
        options={{
          title: '浏览器',
          tabBarIcon: ({ focused }) => (
            focused ? <BrowserIconSelected size={24} /> : <BrowserIconUnselected size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="lifechat"
        options={{
          title: '消息',
          tabBarIcon: ({ focused }) => (
            focused ? <SocialIconSelected size={24} /> : <SocialIconUnselected size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="data"
        options={{
          title: '健康数据',
          tabBarIcon: ({ focused }) => (
            focused ? <HealthIconSelected size={24} /> : <HealthIconUnselected size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="social"
        options={{
          title: '社交',
          href: null,  // 隐藏此标签页
        }}
      />
      <Tabs.Screen
        name="nft"
        options={{
          title: 'NFT',
          href: null,  // 隐藏此标签页
        }}
      />
      <Tabs.Screen
        name="meeting"
        options={{
          title: '会议',
          href: null,  // 隐藏此标签页
        }}
      />
      <Tabs.Screen
        name="ranking"
        options={{
          title: '排行榜',
          href: null,  // 隐藏此标签页
        }}
      />
    </Tabs>
  );
}
