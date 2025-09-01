import React, { useRef, useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Dimensions,
  StatusBar,
  Animated,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from '@/components/ThemedText';
import { Image } from 'expo-image';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface VideoSplashScreenProps {
  onFinish: () => void;
  videoSource?: any; // 视频源
  duration?: number; // 视频播放时长（毫秒）
  showSkip?: boolean; // 是否显示跳过按钮
  skipDelay?: number; // 跳过按钮延迟显示时间（毫秒）
}

export const VideoSplashScreen: React.FC<VideoSplashScreenProps> = ({
  onFinish,
  videoSource, // 视频源现在是可选的
  duration = 5000, // 默认5秒
  showSkip = true,
  skipDelay = 2000, // 2秒后显示跳过按钮
}) => {
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [showSkipButton, setShowSkipButton] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const skipButtonOpacity = useRef(new Animated.Value(0)).current;
  
  // 使用 expo-video 的 useVideoPlayer - 使用空视频源来避免错误
  const player = useVideoPlayer(null);
  
  // 在 effect 中设置视频源
  useEffect(() => {
    if (player && videoSource) {
      const startTime = Date.now();
      console.log('🎬 开始加载视频...');
      player.replace(videoSource);
      player.loop = false;
      
      // 监听视频状态
      let checkStatus: NodeJS.Timeout;
      let loadTimeout: NodeJS.Timeout;
      
      checkStatus = setInterval(() => {
        if (player.status === 'readyToPlay') {
          const loadTime = Date.now() - startTime;
          console.log(`✅ 视频加载完成！耗时: ${loadTime}ms`);
          setIsVideoReady(true);
          clearInterval(checkStatus);
          clearTimeout(loadTimeout);
        } else if (player.status === 'error') {
          const loadTime = Date.now() - startTime;
          console.error(`❌ 视频加载失败！耗时: ${loadTime}ms`);
          setVideoError(true);
          clearInterval(checkStatus);
          clearTimeout(loadTimeout);
        }
      }, 50);
      
      // 2秒超时，如果视频还没准备好就直接进入app
      loadTimeout = setTimeout(() => {
        const loadTime = Date.now() - startTime;
        console.warn(`⏱️ 视频加载超时！已等待: ${loadTime}ms，直接进入app`);
        setVideoError(true);
        clearInterval(checkStatus);
        // 直接结束启动屏
        handleFinish();
      }, 2000);
      
      return () => {
        clearInterval(checkStatus);
        clearTimeout(loadTimeout);
      };
    }
  }, [player, videoSource]);

  useEffect(() => {
    // 隐藏状态栏
    StatusBar.setHidden(true);
    
    return () => {
      StatusBar.setHidden(false);
    };
  }, []);

  // 视频准备好后播放
  useEffect(() => {
    if (player && isVideoReady && !videoError) {
      const playStartTime = Date.now();
      console.log('▶️ 开始播放视频');
      try {
        player.play();
        // 监听播放状态
        setTimeout(() => {
          if (player.playing) {
            console.log(`🎥 视频正在播放，启动到播放总耗时: ${Date.now() - playStartTime}ms`);
          }
        }, 100);
      } catch (error) {
        console.error('❌ 视频播放错误:', error);
        setVideoError(true);
      }
    }
  }, [player, isVideoReady, videoError]);

  useEffect(() => {
    let autoEndTimer: NodeJS.Timeout | null = null;
    
    // 如果视频加载失败，不再等待
    if (videoError) {
      return;
    }
    
    // 如果有视频源且视频准备好了，监听播放状态
    if (videoSource && player && isVideoReady) {
      // 设置视频结束监听
      const checkVideoEnd = setInterval(() => {
        if (player.status === 'idle' && player.currentTime >= player.duration - 0.1) {
          handleFinish();
          clearInterval(checkVideoEnd);
        }
      }, 100);
      
      // 设置最大时长
      autoEndTimer = setTimeout(() => {
        handleFinish();
      }, duration);
      
      return () => {
        clearInterval(checkVideoEnd);
        if (autoEndTimer) clearTimeout(autoEndTimer);
      };
    } else if (!videoSource && duration > 0) {
      // 如果没有视频源，设置自动结束计时器
      autoEndTimer = setTimeout(() => {
        handleFinish();
      }, duration);
      
      return () => {
        if (autoEndTimer) clearTimeout(autoEndTimer);
      };
    }
  }, [videoSource, duration, player, videoError, isVideoReady]);
  
  useEffect(() => {
    // 设置跳过按钮延迟显示
    let skipTimer: NodeJS.Timeout | null = null;
    if (showSkip && skipDelay > 0) {
      skipTimer = setTimeout(() => {
        setShowSkipButton(true);
        Animated.timing(skipButtonOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      }, skipDelay);
    }

    return () => {
      if (skipTimer) clearTimeout(skipTimer);
    };
  }, [showSkip, skipDelay]);

  const handleFinish = () => {
    // 淡出动画
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 500,
      useNativeDriver: true,
    }).start(() => {
      StatusBar.setHidden(false);
      onFinish();
    });
  };

  const handleSkip = () => {
    handleFinish();
  };

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* 如果视频没加载好，显示splash logo */}
      {(!isVideoReady || videoError) && (
        <View style={styles.splashContainer}>
          <Image
            source={require('../assets/images/splash.png')}
            style={styles.splashImage}
            contentFit="contain"
          />
        </View>
      )}
      
      {/* 只在视频真正准备好且正在播放时才显示VideoView */}
      {videoSource && player && isVideoReady && !videoError && (
        <Animated.View 
          style={[
            styles.videoContainer,
            { opacity: isVideoReady ? 1 : 0 }
          ]}
        >
          <VideoView
            style={styles.video}
            player={player}
            contentFit="cover"
            nativeControls={false}
          />
        </Animated.View>
      )}

      {/* 移除品牌标志覆盖层，让视频内容更清晰 */}

      {/* 跳过按钮 - 只在视频正常播放时显示 */}
      {showSkip && showSkipButton && isVideoReady && !videoError && (
        <Animated.View
          style={[
            styles.skipButton,
            { opacity: skipButtonOpacity }
          ]}
        >
          <TouchableOpacity
            onPress={handleSkip}
            style={styles.skipTouchable}
            activeOpacity={0.8}
          >
            <ThemedText style={styles.skipText}>跳过</ThemedText>
          </TouchableOpacity>
        </Animated.View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#fff',
    zIndex: 9999,
  },
  videoContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  video: {
    width: screenWidth,
    height: screenHeight,
  },
  splashContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  splashImage: {
    width: screenWidth * 0.6,
    height: screenHeight * 0.3,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
  gradient: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 100,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 50,
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: 16,
  },
  brandText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 2,
  },
  skipButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    right: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  skipTouchable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});