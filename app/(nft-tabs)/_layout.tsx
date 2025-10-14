import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function NFTTabLayout() {
    const insets = useSafeAreaInsets();

    return (
        <Tabs
            screenOptions={{
                tabBarActiveTintColor: '#007AFF',
                tabBarInactiveTintColor: '#8E8E93',
                tabBarStyle: {
                    backgroundColor: '#fff',
                    borderTopWidth: 1,
                    borderTopColor: '#E5E5EA',
                    height: (Platform.OS === 'ios' ? 100 : 98) + insets.bottom, // 增加高度30px
                    paddingBottom: Math.max(insets.bottom + 38, Platform.OS === 'ios' ? 58 : 46), // 增加底部内边距30px
                    paddingTop: 8, // 减少顶部内边距，让图标往上
                },
                tabBarLabelStyle: {
                    fontSize: 12,
                    fontWeight: '500',
                },
                headerShown: true,
                headerStyle: {
                    backgroundColor: '#fff',
                    elevation: 0,
                    shadowOpacity: 0,
                    borderBottomWidth: 1,
                    borderBottomColor: '#E5E5EA',
                },
                headerTitleStyle: {
                    fontSize: 18,
                    fontWeight: '600',
                    color: '#000',
                },
                headerTitleAlign: 'center',
            }}
        >
            <Tabs.Screen
                name="nft-mall"
                options={{
                    title: 'NFT商城',
                    headerTitle: 'NFT商城',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? 'storefront' : 'storefront-outline'}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="my-nfts"
                options={{
                    title: '我的NFT',
                    headerTitle: '我的NFT',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? 'diamond' : 'diamond-outline'}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="orders"
                options={{
                    title: '订单记录',
                    headerTitle: '订单记录',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? 'receipt' : 'receipt-outline'}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: '个人中心',
                    headerTitle: '个人中心',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? 'person' : 'person-outline'}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
        </Tabs>
    );
}

