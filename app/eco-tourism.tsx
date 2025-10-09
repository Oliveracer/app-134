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
    const { currentAddress, walletConnected } = useWallet();

    // 注入JavaScript代码来自动连接钱包
    const injectedJavaScript = `
        (function() {
            console.log('开始注入钱包连接代码...');
            
            // 等待页面加载完成
            function waitForPageLoad() {
                if (document.readyState === 'complete') {
                    connectWallet();
                } else {
                    setTimeout(waitForPageLoad, 100);
                }
            }
            
            function connectWallet() {
                console.log('尝试连接钱包...');
                
                // 创建完整的MetaMask钱包对象
                if (typeof window.ethereum === 'undefined') {
                    window.ethereum = {
                        isMetaMask: true,
                        isConnected: function() {
                            return true;
                        },
                        selectedAddress: '${currentAddress}',
                        chainId: '0x1', // 以太坊主网
                        networkVersion: '1',
                        request: function(params) {
                            console.log('钱包请求:', params);
                            
                            // 处理不同的请求类型
                            switch(params.method) {
                                case 'eth_requestAccounts':
                                    return Promise.resolve(['${currentAddress}']);
                                case 'eth_accounts':
                                    return Promise.resolve(['${currentAddress}']);
                                case 'eth_chainId':
                                    return Promise.resolve('0x1');
                                case 'net_version':
                                    return Promise.resolve('1');
                                case 'eth_getBalance':
                                    return Promise.resolve('0x1bc16d674ec80000'); // 2 ETH
                                case 'personal_sign':
                                    return Promise.resolve('0x' + 'a'.repeat(130)); // 模拟签名
                                case 'eth_sign':
                                    return Promise.resolve('0x' + 'a'.repeat(130)); // 模拟签名
                                case 'eth_sendTransaction':
                                    return Promise.resolve('0x' + 'a'.repeat(66)); // 模拟交易哈希
                                default:
                                    return Promise.resolve('0x0');
                            }
                        },
                        on: function(event, callback) {
                            console.log('监听钱包事件:', event);
                            // 模拟事件监听
                            if (event === 'accountsChanged') {
                                setTimeout(() => {
                                    callback(['${currentAddress}']);
                                }, 100);
                            }
                        },
                        removeListener: function(event, callback) {
                            console.log('移除钱包事件监听:', event);
                        },
                        addListener: function(event, callback) {
                            console.log('添加钱包事件监听:', event);
                            this.on(event, callback);
                        }
                    };
                }
                
                // 设置钱包状态
                window.ethereum.selectedAddress = '${currentAddress}';
                window.ethereum.isConnected = function() {
                    return true;
                };
                
                // 触发钱包连接事件
                if (window.ethereum.on) {
                    window.ethereum.on('accountsChanged', function(accounts) {
                        console.log('账户变更:', accounts);
                    });
                    
                    window.ethereum.on('chainChanged', function(chainId) {
                        console.log('链变更:', chainId);
                    });
                }
                
                // 自动连接逻辑
                setTimeout(function() {
                    // 1. 查找并自动点击连接钱包按钮
                    const connectButtons = document.querySelectorAll('button, a, div[role="button"]');
                    connectButtons.forEach(function(element) {
                        const text = (element.textContent || element.innerText || '').toLowerCase();
                        if (text.includes('连接') || text.includes('connect') || text.includes('钱包') || text.includes('wallet')) {
                            console.log('找到连接按钮，自动点击:', text);
                            element.click();
                            
                            // 延迟点击MetaMask选项
                            setTimeout(() => {
                                const metamaskOptions = document.querySelectorAll('[data-testid*="metamask"], [class*="metamask"], [id*="metamask"], [aria-label*="MetaMask"]');
                                metamaskOptions.forEach(function(option) {
                                    console.log('找到MetaMask选项，自动点击');
                                    option.click();
                                });
                            }, 500);
                        }
                    });
                    
                    // 2. 查找MetaMask连接选项
                    setTimeout(() => {
                        const metamaskOptions = document.querySelectorAll('[data-testid*="metamask"], [class*="metamask"], [id*="metamask"], [aria-label*="MetaMask"]');
                        metamaskOptions.forEach(function(option) {
                            console.log('找到MetaMask选项，自动点击');
                            option.click();
                        });
                    }, 1000);
                    
                    // 3. 模拟用户授权
                    setTimeout(() => {
                        const authorizeButtons = document.querySelectorAll('button, a, div[role="button"]');
                        authorizeButtons.forEach(function(element) {
                            const text = (element.textContent || element.innerText || '').toLowerCase();
                            if (text.includes('授权') || text.includes('authorize') || text.includes('确认') || text.includes('confirm') || text.includes('sign')) {
                                console.log('找到授权按钮，自动点击:', text);
                                element.click();
                            }
                        });
                    }, 2000);
                    
                    // 4. 处理弹窗和模态框
                    setTimeout(() => {
                        // 查找并关闭可能的弹窗
                        const modals = document.querySelectorAll('[role="dialog"], .modal, .popup, .overlay');
                        modals.forEach(function(modal) {
                            const closeButtons = modal.querySelectorAll('button, .close, [aria-label*="close"]');
                            closeButtons.forEach(function(closeBtn) {
                                const text = (closeBtn.textContent || closeBtn.innerText || '').toLowerCase();
                                if (text.includes('关闭') || text.includes('close') || text.includes('×') || text.includes('✕')) {
                                    console.log('关闭弹窗');
                                    closeBtn.click();
                                }
                            });
                        });
                    }, 3000);
                    
                }, 500);
                
                console.log('钱包连接代码注入完成，当前地址:', '${currentAddress}');
            }
            
            waitForPageLoad();
        })();
        true; // 确保返回true
    `;

    return (
        <View style={[styles.container, { backgroundColor: isDark ? '#1A202C' : '#FFFFFF' }]}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

            {/* 为刘海屏和状态栏留出更多空间 */}
            <View style={styles.topSpacer} />

            <SafeAreaView style={styles.safeArea}>
                {/* WebView - 调整高度避免被遮挡 */}
                <WebView
                    ref={webViewRef}
                    source={{ uri: 'http://kjias.shop/' }}
                    style={styles.webView}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    startInLoadingState={false}
                    scalesPageToFit={true}
                    mixedContentMode="compatibility"
                    allowsInlineMediaPlayback={true}
                    mediaPlaybackRequiresUserAction={false}
                    allowsFullscreenVideo={true}
                    userAgent="Mozilla/5.0 (Linux; Android 10; SM-G973F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36"
                    injectedJavaScript={injectedJavaScript}
                    injectedJavaScriptBeforeContentLoaded={injectedJavaScript}
                    onMessage={(event) => {
                        console.log('WebView消息:', event.nativeEvent.data);
                    }}
                    onLoadEnd={() => {
                        console.log('WebView加载完成，开始自动连接钱包');
                        // 页面加载完成后再次注入代码
                        if (webViewRef.current) {
                            webViewRef.current.injectJavaScript(injectedJavaScript);
                        }
                    }}
                    onError={(syntheticEvent) => {
                        const { nativeEvent } = syntheticEvent;
                        console.error('WebView错误:', nativeEvent);
                    }}
                />
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    topSpacer: {
        height: Platform.OS === 'ios' ? 44 : 24, // iOS状态栏高度44px，Android 24px
    },
    safeArea: {
        flex: 1,
    },
    webView: {
        flex: 1,
    },
});
