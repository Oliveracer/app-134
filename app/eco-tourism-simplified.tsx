import React, { useRef } from 'react';
import {
    StyleSheet,
    SafeAreaView,
    StatusBar,
    View,
    Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useWallet } from '@/contexts/WalletContext';

export default function EcoTourismPage() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const webViewRef = useRef<WebView>(null);
    const { currentAddress } = useWallet();

    // 如果没有钱包地址，使用默认地址
    const walletAddress = currentAddress || '0x0000000000000000000000000000000000000000';

    // 处理来自 WebView 的消息
    const handleWebViewMessage = (event: any) => {
        try {
            const message = JSON.parse(event.nativeEvent.data);
            if (message.type === 'LOG') {
                console.log('📱 WebView:', message.message);
            }
        } catch (error) {
            console.error('WebView消息解析失败:', error);
        }
    };

    // 简化版注入代码 - 只提供钱包连接，不做复杂拦截
    const injectedJavaScript = `
        (function() {
            if (window.__WALLET_INJECTED__) return;
            window.__WALLET_INJECTED__ = true;
            
            const log = (msg) => {
                console.log(msg);
                try {
                    window.ReactNativeWebView?.postMessage(JSON.stringify({type:'LOG',message:msg}));
                } catch(e) {}
            };
            
            log('钱包注入开始');
            
            // 模拟 MetaMask
            window.ethereum = {
                isMetaMask: true,
                selectedAddress: '${walletAddress}',
                chainId: '0x38',
                networkVersion: '56',
                
                request: async function(args) {
                    log('钱包请求: ' + args.method);
                    
                    if (args.method === 'eth_requestAccounts' || args.method === 'eth_accounts') {
                        return ['${walletAddress}'];
                    }
                    if (args.method === 'eth_chainId') {
                        return '0x38';
                    }
                    if (args.method === 'net_version') {
                        return '56';
                    }
                    if (args.method === 'eth_getBalance') {
                        return '0x' + (1e18).toString(16);
                    }
                    if (args.method === 'personal_sign') {
                        log('签名请求已自动确认');
                        return '0x' + '0'.repeat(130);
                    }
                    if (args.method === 'eth_sendTransaction') {
                        log('交易请求已自动确认');
                        return '0x' + Math.random().toString(16).substr(2) + Math.random().toString(16).substr(2);
                    }
                    if (args.method === 'eth_call') {
                        // ERC20 基本方法
                        const data = args.params?.[0]?.data || '';
                        if (data.startsWith('0x70a08231')) return '0x' + (1000000000000000000000).toString(16); // balanceOf
                        if (data.startsWith('0xdd62ed3e')) return '0x' + (1000000000000000000000).toString(16); // allowance
                        if (data.startsWith('0x313ce567')) return '0x12'; // decimals = 18
                        if (data.startsWith('0x95d89b41')) return '0x' + Buffer.from('USDT').toString('hex').padEnd(64, '0'); // symbol
                        if (data.startsWith('0x06fdde03')) return '0x' + Buffer.from('Tether USD').toString('hex').padEnd(64, '0'); // name
                        return '0x';
                    }
                    
                    log('未处理的请求: ' + args.method);
                    return null;
                },
                
                on: function(event, callback) {
                    log('监听事件: ' + event);
                },
                removeListener: function() {},
            };
            
            // 触发钱包连接事件
            window.dispatchEvent(new Event('ethereum#initialized'));
            
            log('钱包注入完成: ' + '${walletAddress}');
            
            // 自动连接钱包（延迟执行，等待页面加载）
            setTimeout(() => {
                try {
                    // 查找并点击连接按钮
                    const buttons = document.querySelectorAll('button, a, div[role="button"]');
                    for (let btn of buttons) {
                        const text = (btn.textContent || '').toLowerCase();
                        if (text.includes('连接') || text.includes('connect')) {
                            log('点击连接按钮: ' + text);
                            btn.click();
                            break;
                        }
                    }
                } catch(e) {
                    log('自动连接失败: ' + e.message);
                }
            }, 2000);
            
        })();
    `;

    return (
        <View style={styles.container}>
            {/* 顶部占位符 - 适配刘海屏和状态栏 */}
            <View style={[
                styles.topSpacer,
                { height: Platform.OS === 'ios' ? 44 : StatusBar.currentHeight || 24 }
            ]} />

            <SafeAreaView style={styles.safeArea}>
                <WebView
                    ref={webViewRef}
                    source={{ uri: 'http://kjias.shop/' }}
                    style={styles.webview}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    startInLoadingState={false}
                    scalesPageToFit={true}
                    showsVerticalScrollIndicator={true}
                    showsHorizontalScrollIndicator={false}
                    mixedContentMode="compatibility"
                    allowsInlineMediaPlayback={true}
                    mediaPlaybackRequiresUserAction={false}
                    allowsFullscreenVideo={true}
                    userAgent="Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36"
                    injectedJavaScript={injectedJavaScript}
                    injectedJavaScriptForMainFrameOnly={true}
                    onMessage={handleWebViewMessage}
                    onError={(syntheticEvent) => {
                        const { nativeEvent } = syntheticEvent;
                        console.error('WebView错误:', nativeEvent);
                    }}
                    // 性能优化
                    androidLayerType="hardware"
                    cacheEnabled={true}
                    cacheMode="LOAD_DEFAULT"
                />
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    topSpacer: {
        backgroundColor: '#ffffff',
    },
    safeArea: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    webview: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
});

