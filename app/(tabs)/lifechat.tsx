import React, { useState, useRef } from 'react';
import { StyleSheet, View, TouchableOpacity, Platform, Alert } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ThemedText } from '@/components/ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CustomButton } from '@/components/CustomButton';

export default function LifeChatScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  
  // WebView相关状态
  const [webViewLoading, setWebViewLoading] = useState(true);
  const [webViewError, setWebViewError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const webViewRef = useRef<WebView>(null);

  // 处理WebView加载状态
  const handleWebViewLoadStart = () => {
    console.log('WebView开始加载...');
    setWebViewLoading(true);
    setWebViewError(false);
    setErrorMessage('');
  };

  const handleWebViewLoadEnd = () => {
    console.log('WebView加载完成');
    setWebViewLoading(false);
  };

  const handleWebViewError = (syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;
    console.log('WebView加载错误:', nativeEvent);
    
    setWebViewLoading(false);
    setWebViewError(true);
    
    // 根据错误类型设置不同的错误信息
    if (nativeEvent.description?.includes('Network request failed')) {
      setErrorMessage('网络请求失败，请检查网络连接');
    } else if (nativeEvent.description?.includes('SSL')) {
      setErrorMessage('SSL证书验证失败');
    } else if (nativeEvent.description?.includes('timeout')) {
      setErrorMessage('请求超时，请重试');
    } else {
      setErrorMessage(nativeEvent.description || '加载失败');
    }
  };

  const handleHttpError = (syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;
    console.log('HTTP错误:', nativeEvent);
    
    if (nativeEvent.statusCode >= 400) {
      setWebViewError(true);
      setErrorMessage(`HTTP错误: ${nativeEvent.statusCode}`);
    }
  };

  // 刷新WebView
  const handleRefresh = () => {
    console.log('刷新WebView');
    setWebViewError(false);
    setErrorMessage('');
    webViewRef.current?.reload();
  };

  // 返回
  const handleGoBack = () => {
    router.back();
  };

  // 测试网络连接
  const testNetworkConnection = async () => {
    try {
      const response = await fetch('https://lifechat.life', {
        method: 'HEAD',
        // timeout: 10000,
      });
      console.log('网络测试结果:', response.status);
      return response.ok;
    } catch (error) {
      console.log('网络测试失败:', error);
      return false;
    }
  };

  // 显示调试信息
  const showDebugInfo = () => {
    Alert.alert(
      '调试信息',
      `平台: ${Platform.OS}\n版本: ${Platform.Version}\n错误: ${errorMessage}`,
      [{ text: '确定' }]
    );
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
        
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={showDebugInfo}
          >
            <Ionicons name="information-circle" size={24} color={isDark ? '#fff' : '#1A202C'} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.headerButton}
            onPress={handleRefresh}
          >
            <Ionicons name="refresh" size={24} color={isDark ? '#fff' : '#1A202C'} />
          </TouchableOpacity>
        </View>
      </View>

      {/* WebView内容区域 */}
      <View style={styles.webViewContainer}>
        {webViewError ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={64} color="#ef4444" />
            <ThemedText style={[styles.errorTitle, { color: isDark ? '#fff' : '#1A202C' }]}>
              加载失败
            </ThemedText>
            <ThemedText style={[styles.errorMessage, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              {errorMessage || '无法连接到LifeChat服务'}
            </ThemedText>
            
            <View style={styles.buttonContainer}>
              <CustomButton
                title="重新加载"
                onPress={handleRefresh}
                style={styles.retryButton}
              />
              <CustomButton
                title="测试网络"
                onPress={testNetworkConnection}
                style={styles.testButton}
                variant="secondary"
              />
            </View>
          </View>
        ) : (
          <>
            {webViewLoading && (
              <View style={styles.loadingContainer}>
                <LoadingSpinner size="large" color="#8b5cf6" />
                <ThemedText style={[styles.loadingText, { color: isDark ? '#fff' : '#1A202C' }]}>
                  正在加载LifeChat...
                </ThemedText>
              </View>
            )}
            
            <WebView
              ref={webViewRef}
              source={{ uri: 'https://lifechat.life' }}
              style={styles.webView}
              onLoadStart={handleWebViewLoadStart}
              onLoadEnd={handleWebViewLoadEnd}
              onError={handleWebViewError}
              onHttpError={handleHttpError}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              startInLoadingState={false}
              scalesPageToFit={true}
              allowsInlineMediaPlayback={true}
              mediaPlaybackRequiresUserAction={false}
              mixedContentMode="compatibility"
              userAgent="LifeChainApp/1.0 (React Native WebView)"
              // 添加更多配置来处理网络问题
              thirdPartyCookiesEnabled={true}
              sharedCookiesEnabled={true}
              onShouldStartLoadWithRequest={(request) => {
                console.log('请求URL:', request.url);
                return true;
              }}
              // 设置超时
              renderLoading={() => (
                <View style={styles.loadingContainer}>
                  <LoadingSpinner size="large" color="#8b5cf6" />
                </View>
              )}
            />
          </>
        )}
      </View>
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  webViewContainer: {
    flex: 1,
    position: 'relative',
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
    backgroundColor: 'rgba(248, 250, 252, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  testButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
});