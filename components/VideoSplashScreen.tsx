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
  showSkip = false,
  skipDelay = 2000, // 2秒后显示跳过按钮
}) => {
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [showSkipButton, setShowSkipButton] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const skipButtonOpacity = useRef(new Animated.Value(0)).current;

  // 使用 expo-video 的 useVideoPlayer - 使用空视频源来避免错误
  const player = useVideoPlayer(null);

  // 设置视频源并等待加载完成
  useEffect(() => {
    if (player && videoSource) {
      console.log('🎬 开始加载视频...');
      player.replace(videoSource);
      player.loop = false;

      // 监听视频状态
      const checkStatus = setInterval(() => {
        if (player.status === 'readyToPlay') {
          console.log('✅ 视频加载完成');
          setIsVideoReady(true);
          clearInterval(checkStatus);
        } else if (player.status === 'error') {
          console.error('❌ 视频加载失败');
          setVideoError(true);
          clearInterval(checkStatus);
        }
      }, 100);

      // 3秒超时保护
      const timeout = setTimeout(() => {
        console.warn('⏱️ 视频加载超时，直接进入app');
        setVideoError(true);
        clearInterval(checkStatus);
        handleFinish();
      }, 6000);

      return () => {
        clearInterval(checkStatus);
        clearTimeout(timeout);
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

  // 立即播放视频
  useEffect(() => {
    if (player && isVideoReady && !videoError) {
      console.log('▶️ 立即播放视频');
      try {
        player.play();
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

  // 立即显示跳过按钮
  useEffect(() => {
    if (showSkip) {
      setShowSkipButton(true);
      skipButtonOpacity.setValue(1);
    }
  }, [showSkip]);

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

      {/* 加载状态显示 */}
      {!isVideoReady && !videoError && (
        <View style={styles.loadingContainer}>
          <ThemedText style={styles.loadingText}>正在加载...</ThemedText>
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
    ...StyleSheet.absoluteFillObject,
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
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