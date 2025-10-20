import React, { useRef, useState, useEffect } from 'react';
import { StyleSheet, View, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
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
    const { currentAddress, isLoading: walletLoading } = useWallet();

    const webViewRef = useRef<WebView>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    const [webViewUrl, setWebViewUrl] = useState('https://lifechat.life/');

    // 监听地址变化，动态构建URL
    useEffect(() => {
        if (!walletLoading && currentAddress) {
            const newUrl = `https://lifechat.life/webview-login?address=${currentAddress}`;
            setWebViewUrl(newUrl);
            console.log('LifeChat URL updated:', newUrl);
        }
    }, [currentAddress, walletLoading]);

    // 刷新WebView
    const handleRefresh = () => {
        setIsLoading(true);
        setHasError(false);
        webViewRef.current?.reload();
    };

    // 返回
    const handleGoBack = () => {
        router.back();
    };

    // WebView加载完成
    const handleLoadEnd = () => {
        setIsLoading(false);
        setHasError(false);
    };

    // WebView加载错误
    const handleError = (syntheticEvent: any) => {
        const { nativeEvent } = syntheticEvent;
        console.error('WebView error:', nativeEvent);
        console.error('Error details:', {
            code: nativeEvent.code,
            description: nativeEvent.description,
            domain: nativeEvent.domain,
            url: nativeEvent.url
        });
        setIsLoading(false);
        setHasError(true);
        Alert.alert('加载失败', `无法加载LifeChat内容\n错误代码: ${nativeEvent.code}\n错误描述: ${nativeEvent.description}`);
    };

    // WebView开始加载
    const handleLoadStart = () => {
        setIsLoading(true);
        setHasError(false);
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
            {/* https://lifechat.life/webview-login?address=0x7fe0e3bA7F819189fDeB66bA72D81BA072B4E3c3 */}

            {/* WebView内容区域 */}
            <WebView
                ref={webViewRef}
                source={{ uri: webViewUrl }}
                style={styles.webView}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                allowsInlineMediaPlayback={true}
                mediaPlaybackRequiresUserAction={false}
                mixedContentMode="compatibility"
                userAgent="Mozilla/5.0 (Linux; Android 10; SM-G973F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36"
                thirdPartyCookiesEnabled={true}
                sharedCookiesEnabled={true}
                cacheMode="LOAD_DEFAULT"
                onLoadStart={handleLoadStart}
                onLoadEnd={handleLoadEnd}
                onError={handleError}
                onHttpError={(syntheticEvent) => {
                    const { nativeEvent } = syntheticEvent;
                    console.error('HTTP Error:', nativeEvent);
                }}
                startInLoadingState={true}
                renderLoading={() => (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={isDark ? '#fff' : '#333'} />
                        <ThemedText style={[styles.loadingText, { color: isDark ? '#fff' : '#333' }]}>
                            正在加载LifeChat...
                        </ThemedText>
                    </View>
                )}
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
    loadingContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(248, 250, 252, 0.9)',
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        fontWeight: '500',
    },
});