import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';
import { Icon } from 'react-native-elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HapticTab } from '@/components/HapticTab';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { useColorScheme } from '@/hooks/useColorScheme';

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
            height: 100,
            paddingBottom: 30,
            paddingTop: 15,
          },
          default: {
            backgroundColor: isDark ? '#1a1a2e' : '#fff',
            borderTopColor: isDark ? '#2D3748' : '#E2E8F0',
            borderTopWidth: 1,
            elevation: 8,
            height: 65 + insets.bottom, // 增加标签栏高度
            paddingBottom: insets.bottom > 0 ? insets.bottom / 2 + 10 : 16, // 增加底部内边距
            paddingTop: 6,
          },
        }),
        tabBarLabelStyle: Platform.select({
          ios: {
            fontSize: 12,
            fontWeight: '600',
          },
          android: {
            fontSize: 12,
            fontWeight: '600',
          },
        }),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: '首页',
          tabBarIcon: ({ color, focused }) => (
            <Icon
              name="home"
              type="font-awesome"
              color={color}
              size={focused ? 28 : 24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="social"
        options={{
          title: '社交',
          headerShown: false,
          tabBarStyle: { display: 'none' },
          tabBarIcon: ({ color, focused }) => (
            <Icon
              name="comments"
              type="font-awesome"
              color={color}
              size={focused ? 28 : 24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="browser"
        options={{
          title: '浏览器',
          tabBarIcon: ({ color, focused }) => (
            <Icon
              name="globe"
              type="font-awesome"
              color={color}
              size={focused ? 28 : 24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="data"
        options={{
          title: '数据',
          tabBarIcon: ({ color, focused }) => (
            <Icon
              name="heartbeat"
              type="font-awesome"
              color={color}
              size={focused ? 28 : 24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="nft"
        options={{
          title: 'NFT',
          href: null,  // 隐藏此标签页
          tabBarIcon: ({ color, focused }) => (
            <Icon
              name="image"
              type="font-awesome"
              color={color}
              size={focused ? 28 : 24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="meeting"
        options={{
          title: '会议',
          tabBarIcon: ({ color, focused }) => (
            <Icon
              name="video-camera"
              type="font-awesome"
              color={color}
              size={focused ? 28 : 24}
            />
          ),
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
