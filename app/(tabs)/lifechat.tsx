import React, { useRef } from 'react';
import { StyleSheet, View, TouchableOpacity } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ThemedText } from '@/components/ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWallet } from '@/contexts/WalletContext';

export default function LifeChatScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const insets = useSafeAreaInsets();

    // 获取钱包地址
    const { currentAddress } = useWallet();
    const webViewRef = useRef<WebView>(null);

    // 构建带钱包地址的URL
    const getWebViewUrl = () => {
        const baseUrl = 'https://lifechat.life';
        if (currentAddress) {
            return `${baseUrl}/webview-login?address=${encodeURIComponent(currentAddress)}`;
        }
        return baseUrl;
    };

    // 刷新WebView
    const handleRefresh = () => {
        webViewRef.current?.reload();
    };

    // 返回
    const handleGoBack = () => {
        router.back();
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* 顶部导航栏 */}
            <View style={[styles.header, { backgroundColor: isDark ? '#1A202C' : '#fff' }]}>
                <TouchableOpacity
                    style={styles.headerButton}
                    onPress={handleGoBack}
                >
                    <Ionicons
                        name="arrow-back"
                        size={24}
                        color={isDark ? '#fff' : '#1A202C'}
                    />
                </TouchableOpacity>

                <View style={styles.headerCenter}>
                    <ThemedText style={[styles.headerTitle, { color: isDark ? '#fff' : '#1A202C' }]}>
                        LifeChat
                    </ThemedText>
                </View>

                <TouchableOpacity
                    style={styles.headerButton}
                    onPress={handleRefresh}
                >
                    <Ionicons name="refresh" size={24} color={isDark ? '#fff' : '#1A202C'} />
                </TouchableOpacity>
            </View>

            {/* WebView内容区域 */}
            <WebView
                ref={webViewRef}
                source={{ uri: getWebViewUrl() }}
                style={styles.webView}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                scalesPageToFit={true}
                allowsInlineMediaPlayback={true}
                mediaPlaybackRequiresUserAction={false}
                mixedContentMode="compatibility"
                userAgent="LifeChainApp/1.0 (React Native WebView)"
                thirdPartyCookiesEnabled={true}
                sharedCookiesEnabled={true}
                cacheMode="LOAD_DEFAULT"
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8fafc',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    headerButton: {
        padding: 8,
        borderRadius: 6,
    },
    headerCenter: {
        flex: 1,
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    webView: {
        flex: 1,
    },
});