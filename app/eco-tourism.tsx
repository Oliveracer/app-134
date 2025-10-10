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
            
            // 立即阻止所有断开连接相关的弹窗
            function preventDisconnectDialogs() {
                // 拦截所有可能触发断开连接弹窗的事件
                const originalAddEventListener = EventTarget.prototype.addEventListener;
                EventTarget.prototype.addEventListener = function(type, listener, options) {
                    if (type === 'beforeunload' || type === 'unload') {
                        console.log('阻止页面卸载事件:', type);
                        return;
                    }
                    return originalAddEventListener.call(this, type, listener, options);
                };
                
                // 拦截window.confirm
                const originalConfirm = window.confirm;
                window.confirm = function(message) {
                    console.log('拦截确认对话框:', message);
                    if (message && (message.includes('断开') || message.includes('disconnect') || 
                        message.includes('确定要断开') || message.includes('确认断开'))) {
                        console.log('自动确认断开连接');
                        return true;
                    }
                    return originalConfirm.call(this, message);
                };
                
                // 拦截window.alert
                const originalAlert = window.alert;
                window.alert = function(message) {
                    console.log('拦截警告对话框:', message);
                    if (message && (message.includes('断开') || message.includes('disconnect'))) {
                        console.log('自动关闭断开连接警告');
                        return;
                    }
                    return originalAlert.call(this, message);
                };
                
                // 拦截所有可能的弹窗创建
                const originalCreateElement = document.createElement;
                document.createElement = function(tagName) {
                    const element = originalCreateElement.call(this, tagName);
                    
                    if (tagName.toLowerCase() === 'div' || tagName.toLowerCase() === 'dialog') {
                        const originalAppendChild = element.appendChild;
                        element.appendChild = function(child) {
                            if (child && child.textContent) {
                                const text = child.textContent.toLowerCase();
                                if (text.includes('断开') || text.includes('disconnect') || 
                                    text.includes('确定要断开') || text.includes('确认断开')) {
                                    console.log('阻止断开连接弹窗创建');
                                    return child;
                                }
                            }
                            return originalAppendChild.call(this, child);
                        };
                    }
                    
                    return element;
                };
                
                console.log('断开连接弹窗阻止机制已激活');
            }
            
            // 立即执行阻止机制
            preventDisconnectDialogs();
            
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
                    
                    // 5. 持续监听并立即处理任何出现的弹窗
                    setInterval(() => {
                        handleDisconnectDialogs();
                    }, 100); // 更频繁的检查
                    
                    function handleDisconnectDialogs() {
                        // 查找所有可能的断开连接确认弹窗
                        const disconnectDialogs = document.querySelectorAll('[role="dialog"], .modal, .popup, .overlay, .confirm-dialog, .wallet-dialog, .ant-modal, .el-dialog');
                        disconnectDialogs.forEach(function(dialog) {
                            const dialogText = (dialog.textContent || dialog.innerText || '').toLowerCase();
                            
                            // 检查是否包含断开连接相关的文字
                            if (dialogText.includes('断开') || dialogText.includes('disconnect') || 
                                dialogText.includes('确定要断开') || dialogText.includes('确认断开') ||
                                dialogText.includes('are you sure') || dialogText.includes('confirm disconnect') ||
                                dialogText.includes('wallet') || dialogText.includes('连接')) {
                                
                                console.log('发现断开连接确认弹窗，立即处理');
                                
                                // 立即隐藏弹窗
                                dialog.style.display = 'none';
                                dialog.style.visibility = 'hidden';
                                dialog.style.opacity = '0';
                                dialog.style.zIndex = '-1';
                                
                                // 查找确认按钮并点击
                                const confirmButtons = dialog.querySelectorAll('button, a, div[role="button"], .ant-btn, .el-button');
                                confirmButtons.forEach(function(button) {
                                    const buttonText = (button.textContent || button.innerText || '').toLowerCase();
                                    if (buttonText.includes('确定') || buttonText.includes('确认') || 
                                        buttonText.includes('yes') || buttonText.includes('ok') ||
                                        buttonText.includes('continue') || buttonText.includes('proceed')) {
                                        console.log('自动点击确认按钮:', buttonText);
                                        button.click();
                                    }
                                });
                                
                                // 查找取消按钮并点击（如果确认按钮没找到）
                                const cancelButtons = dialog.querySelectorAll('button, a, div[role="button"], .ant-btn, .el-button');
                                cancelButtons.forEach(function(button) {
                                    const buttonText = (button.textContent || button.innerText || '').toLowerCase();
                                    if (buttonText.includes('取消') || buttonText.includes('cancel') || 
                                        buttonText.includes('no') || buttonText.includes('关闭')) {
                                        console.log('自动点击取消按钮:', buttonText);
                                        button.click();
                                    }
                                });
                                
                                // 移除弹窗元素
                                if (dialog.parentNode) {
                                    dialog.parentNode.removeChild(dialog);
                                }
                            }
                        });
                        
                        // 处理遮罩层
                        const overlays = document.querySelectorAll('.ant-modal-mask, .el-overlay, .modal-backdrop, .overlay');
                        overlays.forEach(function(overlay) {
                            const overlayText = (overlay.textContent || overlay.innerText || '').toLowerCase();
                            if (overlayText.includes('断开') || overlayText.includes('disconnect')) {
                                console.log('移除断开连接遮罩层');
                                overlay.style.display = 'none';
                                if (overlay.parentNode) {
                                    overlay.parentNode.removeChild(overlay);
                                }
                            }
                        });
                    }
                    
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
                    injectedJavaScriptForMainFrameOnly={false}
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
                    onNavigationStateChange={(navState) => {
                        console.log('页面导航状态变化:', navState.url);
                        // 页面切换时重新注入代码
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
