import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Modal,
  SafeAreaView,
  Linking,
  ScrollView,
} from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { CustomButton } from '@/components/CustomButton';
import { ToastManager } from '@/utils/toast';
import { WebView } from 'react-native-webview';

export default function MeetingScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [meetingCode, setMeetingCode] = useState('');
  const [showWebView, setShowWebView] = useState(false);
  const [meetingUrl, setMeetingUrl] = useState('');
  const webViewRef = useRef<WebView>(null);


  const handleJoinMeeting = (openExternal: boolean = false) => {
    if (!meetingCode.trim()) {
      ToastManager.show('请输入会议房间名', 'info');
      return;
    }

    // Whereby 房间名
    const roomName = meetingCode.trim();
    // 添加时间戳参数以强制刷新
    const timestamp = new Date().getTime();
    const url = `https://whereby.com/${roomName}?t=${timestamp}`;
    
    if (openExternal) {
      // 在外部浏览器打开
      Linking.openURL(url).catch(err => {
        console.error('打开外部链接失败:', err);
        ToastManager.show('无法打开外部浏览器', 'error');
      });
    } else {
      // 在应用内打开
      setMeetingUrl(url);
      setShowWebView(true);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
        <View style={styles.contentContainer}>
        {/* 主标题 */}
        <View style={styles.headerSection}>
          <Ionicons name="videocam" size={40} color="#8b5cf6" />
          <ThemedText style={[styles.mainTitle, { color: isDark ? '#fff' : '#1A202C' }]}>
            会议
          </ThemedText>
        </View>

        {/* 加入会议部分 */}
        <View style={styles.section}>
          <ThemedText style={[styles.sectionTitle, { color: isDark ? '#fff' : '#1A202C' }]}>
            加入会议
          </ThemedText>
          
          <ThemedText style={[styles.description, { color: isDark ? '#A0AEC0' : '#718096' }]}>
            无需注册，使用浏览器可获得更好的兼容性
          </ThemedText>
          
          <TextInput
            style={[
              styles.simpleInput,
              {
                backgroundColor: isDark ? '#2D3748' : '#F7FAFC',
                color: isDark ? '#fff' : '#1A202C',
                borderColor: isDark ? '#4A5568' : '#E2E8F0',
              }
            ]}
            placeholder="输入会议房间名"
            placeholderTextColor={isDark ? '#718096' : '#A0AEC0'}
            value={meetingCode}
            onChangeText={setMeetingCode}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="join"
            onSubmitEditing={() => handleJoinMeeting(false)}
          />

          <TouchableOpacity
            style={[
              styles.primaryButton,
              { opacity: !meetingCode.trim() ? 0.5 : 1 }
            ]}
            onPress={() => handleJoinMeeting(false)}
            disabled={!meetingCode.trim()}
            activeOpacity={0.7}
          >
            <ThemedText style={styles.primaryButtonText}>加入</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.textButton}
            onPress={() => handleJoinMeeting(true)}
            disabled={!meetingCode.trim()}
            activeOpacity={0.7}
          >
            <Ionicons name="open-outline" size={14} color={isDark ? '#A0AEC0' : '#718096'} style={{ marginRight: 4 }} />
            <ThemedText style={[styles.textButtonText, { color: isDark ? '#A0AEC0' : '#718096' }]}>
              在外部浏览器中打开
            </ThemedText>
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        {/* 创建会议部分 */}
        <View style={styles.section}>
          <ThemedText style={[styles.sectionTitle, { color: isDark ? '#fff' : '#1A202C' }]}>
            创建会议
          </ThemedText>
          
          <ThemedText style={[styles.description, { color: isDark ? '#A0AEC0' : '#718096' }]}>
            需要拥有一个 Whereby 账号
          </ThemedText>
          
          <TouchableOpacity
            style={[
              styles.secondaryButton,
              { borderColor: isDark ? '#8b5cf6' : '#6b21a8' }
            ]}
            onPress={() => {
              Linking.openURL('https://whereby.com/user').catch(err => {
                console.error('打开链接失败:', err);
                ToastManager.show('无法打开外部浏览器', 'error');
              });
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="open-outline" size={16} color={isDark ? '#8b5cf6' : '#6b21a8'} style={{ marginRight: 6 }} />
            <ThemedText style={[styles.secondaryButtonText, { color: isDark ? '#8b5cf6' : '#6b21a8' }]}>
              创建会议室
            </ThemedText>
          </TouchableOpacity>
        </View>
        </View>
        
        <ThemedText style={[styles.poweredBy, { color: isDark ? '#4A5568' : '#CBD5E0' }]}>
          powered by @whereby
        </ThemedText>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* WebView Modal */}
      <Modal
        visible={showWebView}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowWebView(false)}
      >
        <SafeAreaView style={styles.webViewContainer}>
          <View style={[styles.webViewHeader, { backgroundColor: isDark ? '#1a1a2e' : '#fff' }]}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowWebView(false)}
            >
              <Ionicons name="close" size={24} color={isDark ? '#fff' : '#000'} />
            </TouchableOpacity>
            <ThemedText style={[styles.webViewTitle, { color: isDark ? '#fff' : '#000' }]}>
              Whereby
            </ThemedText>
            <View style={styles.headerButtons}>
              <TouchableOpacity
                style={styles.refreshButton}
                onPress={() => {
                  // 刷新 WebView
                  if (webViewRef.current) {
                    webViewRef.current.reload();
                  }
                }}
              >
                <Ionicons name="refresh" size={24} color={isDark ? '#fff' : '#000'} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.clearCacheButton}
                onPress={() => {
                  // 清除缓存并刷新
                  if (webViewRef.current) {
                    if (Platform.OS === 'android') {
                      webViewRef.current.clearCache(true);
                    }
                    webViewRef.current.reload();
                  }
                  ToastManager.show('缓存已清除', 'success');
                }}
              >
                <Ionicons name="trash-outline" size={24} color={isDark ? '#fff' : '#000'} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.externalButton}
                onPress={async () => {
                  try {
                    await Linking.openURL(meetingUrl);
                    setShowWebView(false);
                  } catch (error) {
                    console.error('打开外部链接失败:', error);
                  }
                }}
              >
                <Ionicons name="open-outline" size={24} color={isDark ? '#fff' : '#000'} />
              </TouchableOpacity>
            </View>
          </View>
          
          <WebView
            ref={webViewRef}
            source={{ uri: meetingUrl }}
            style={styles.webView}
            // 基础配置
            javaScriptEnabled={true}
            domStorageEnabled={true}
            startInLoadingState={true}
            mixedContentMode="always"
            originWhitelist={['*']}
            
            // 媒体配置
            allowsInlineMediaPlayback={true}
            mediaPlaybackRequiresUserAction={false}
            allowsProtectedMedia={true}
            
            // 权限配置
            geolocationEnabled={true}
            allowsFullscreenVideo={true}
            
            // Android权限请求处理
            onPermissionRequest={(request) => {
              request.grant();
            }}
            
            // 使用最新的 Chrome User Agent
            userAgent={Platform.select({
              ios: "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.0.0 Mobile/15E148 Safari/604.1",
              android: "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
            })}
            
            // Android 特定配置
            {...(Platform.OS === 'android' && {
              androidHardwareAccelerationDisabled: false,
              androidLayerType: 'hardware',
              saveFormDataDisabled: false,
              cacheEnabled: true,
              cacheMode: 'LOAD_DEFAULT',
            })}
            
            // iOS 特定配置
            {...(Platform.OS === 'ios' && {
              allowsBackForwardNavigationGestures: true,
              allowsLinkPreview: false,
              automaticallyAdjustContentInsets: false,
              contentInsetAdjustmentBehavior: "never",
            })}
            
            // 注入JavaScript来处理媒体权限
            injectedJavaScript={`
              (function() {
                // 监听getUserMedia调用
                if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                  const originalGetUserMedia = navigator.mediaDevices.getUserMedia;
                  navigator.mediaDevices.getUserMedia = function(constraints) {
                    return originalGetUserMedia.call(navigator.mediaDevices, constraints)
                      .then(stream => {
                        window.ReactNativeWebView.postMessage(JSON.stringify({
                          type: 'getUserMedia_success',
                          audio: stream.getAudioTracks().length,
                          video: stream.getVideoTracks().length
                        }));
                        return stream;
                      })
                      .catch(error => {
                        window.ReactNativeWebView.postMessage(JSON.stringify({
                          type: 'getUserMedia_error',
                          name: error.name,
                          message: error.message
                        }));
                        throw error;
                      });
                  };
                }
              })();
              true;
            `}
            
            onMessage={(event) => {
              try {
                const data = JSON.parse(event.nativeEvent.data);
                
                if (data.type === 'getUserMedia_error') {
                  if (data.name === 'NotAllowedError') {
                    ToastManager.show('麦克风权限被拒绝', 'error');
                  } else if (data.name === 'NotFoundError') {
                    ToastManager.show('未找到麦克风设备', 'error');
                  } else {
                    ToastManager.show(`媒体错误: ${data.message}`, 'error');
                  }
                }
              } catch (e) {
                // 忽略解析错误
              }
            }}
            
            onError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.warn('❌ WebView加载错误:', nativeEvent);
              ToastManager.show('加载会议页面失败', 'error');
            }}
            
            onHttpError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.warn('❌ WebView HTTP错误:', nativeEvent);
            }}
            
            onLoadStart={() => {}
            }
            
            onLoadEnd={() => {}
            }
            
            onNavigationStateChange={(navState) => {
              console.log('🧭 导航状态变化:', {
                url: navState.url,
                loading: navState.loading,
                title: navState.title
              });
            }}
            
            renderLoading={() => (
              <View style={styles.loadingContainer}>
                <ThemedText>正在加载会议...</ThemedText>
              </View>
            )}
          />
        </SafeAreaView>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 80 : 60,
    paddingBottom: 20,
  },
  keyboardView: {
    flex: 1,
  },
  contentContainer: {
    maxWidth: 400,
    width: '100%',
    alignSelf: 'center',
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 48,
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: '600',
    marginTop: 12,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  simpleInput: {
    height: 48,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 15,
    borderWidth: 1,
    marginBottom: 12,
  },
  primaryButton: {
    height: 48,
    backgroundColor: '#8b5cf6',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    height: 48,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  textButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  textButtonText: {
    fontSize: 14,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginTop: 20,
    marginBottom: 32,
    opacity: 0.5,
  },
  poweredBy: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 32,
    marginBottom: 20,
  },
  webViewContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  webViewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  closeButton: {
    padding: 8,
  },
  refreshButton: {
    padding: 8,
  },
  clearCacheButton: {
    padding: 8,
  },
  externalButton: {
    padding: 8,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  webViewTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  webView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});