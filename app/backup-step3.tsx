import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function BackupStep3() {
  const [showKnowButton, setShowKnowButton] = useState(false);
  const [countdown, setCountdown] = useState(1);
  const [isCountdownActive, setIsCountdownActive] = useState(false);

  useEffect(() => {
    // 记录用户已浏览过此页面
    const markPageVisited = async () => {
      try {
        await AsyncStorage.setItem('backup_step3_visited', 'true');
      } catch (error) {
        console.error('Error saving page visit status:', error);
      }
    };
    markPageVisited();

    // 检查用户是否已浏览过所有前置页面
    const checkVisitedPages = async () => {
      try {
        const backupVisited = await AsyncStorage.getItem('backup_visited');
        const step1Visited = await AsyncStorage.getItem('backup_step1_visited');
        const step2Visited = await AsyncStorage.getItem('backup_step2_visited');
        
        if (backupVisited && step1Visited && step2Visited) {
          setShowKnowButton(true);
        }
      } catch (error) {
        console.error('Error checking visited pages:', error);
      }
    };
    checkVisitedPages();
  }, []);

  const handleBack = () => {
    router.back();
  };

  const handleImmediateBackup = () => {
    // 如果显示"我已知晓"按钮，则开始倒计时
    if (showKnowButton) {
      setIsCountdownActive(true);
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setIsCountdownActive(false);
            // 倒计时结束后的操作，可以跳转到下一页面或执行其他逻辑
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      // 普通的立即备份逻辑
      router.push('/(tabs)');
    }
  };

  const handleLaterBackup = () => {
    router.push('/(tabs)');
  };

  const getButtonText = () => {
    if (showKnowButton) {
      if (isCountdownActive) {
        return `我已知晓(${countdown}秒)`;
      } else if (countdown === 0) {
        return '我已知晓';
      } else {
        return '我已知晓(1秒)';
      }
    }
    return '立即备份';
  };

  const isButtonDisabled = () => {
    return showKnowButton && isCountdownActive;
  };

  return (
    <View style={styles.container}>
      {/* 顶部渐变背景 */}
      <LinearGradient
        colors={['#ddfad9', '#dffbdb', '#ffffff']}
        locations={[0, 0.0286, 1]}
        style={styles.gradientHeader}
      >
        {/* 返回按钮 */}
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Ionicons name="chevron-back" size={24} color="#0a130f" />
        </TouchableOpacity>
      </LinearGradient>

      {/* 中心圆形图标 */}
      <View style={styles.iconContainer}>
        <View style={styles.iconCircle}>
          <Ionicons name="options" size={32} color="#ffffff" />
        </View>
      </View>

      {/* 内容区域 */}
      <View style={styles.contentContainer}>
        {/* 步骤指示器 */}
        <Text style={styles.stepIndicator}>请注意3/3</Text>

        {/* 标题 */}
        <Text style={styles.title}>
          谁拥有助记词，谁就能控{"\n"}制钱包
        </Text>

        {/* 说明文字 */}
        <Text style={styles.description}>
          助记词一旦泄露，可能导致你的资产被盗，掌握助记词的人可以完全控制你的钱包，一旦丢失资产将无法找回。
        </Text>
      </View>

      {/* 底部按钮区域 */}
      <View style={styles.buttonContainer}>
        {/* 立即备份/我已知晓按钮 */}
        <TouchableOpacity 
          style={[
            styles.primaryButton,
            isButtonDisabled() && styles.disabledButton
          ]} 
          onPress={handleImmediateBackup}
          disabled={isButtonDisabled()}
        >
          <Text style={[
            styles.primaryButtonText,
            isButtonDisabled() && styles.disabledButtonText
          ]}>
            {getButtonText()}
          </Text>
        </TouchableOpacity>

        {/* 稍后备份按钮 */}
        <TouchableOpacity style={styles.secondaryButton} onPress={handleLaterBackup}>
          <Text style={styles.secondaryButtonText}>稍后备份</Text>
        </TouchableOpacity>

        {/* 底部进度条 */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  gradientHeader: {
    height: 178,
    paddingTop: 44,
    paddingBottom: 90,
  },
  backButton: {
    position: 'absolute',
    top: 44,
    left: 15,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    position: 'absolute',
    top: 115,
    left: 148,
    width: 81,
    height: 81,
  },
  iconCircle: {
    width: 81,
    height: 81,
    borderRadius: 40.5,
    backgroundColor: '#21c161',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 15,
  },
  stepIndicator: {
    marginTop: 78,
    fontSize: 16,
    fontWeight: '700',
    color: '#0a130f',
    fontFamily: 'System',
  },
  title: {
    marginTop: 13,
    fontSize: 24,
    fontWeight: '700',
    color: '#0a130f',
    fontFamily: 'System',
    lineHeight: 32,
  },
  description: {
    marginTop: 27,
    marginLeft: 4,
    fontSize: 14,
    lineHeight: 22,
    color: '#7a8080',
    fontFamily: 'System',
  },
  buttonContainer: {
    paddingHorizontal: 15,
    paddingBottom: 35,
    gap: 9,
  },
  primaryButton: {
    height: 45,
    borderRadius: 25,
    backgroundColor: '#0a130f',
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    fontFamily: 'System',
    lineHeight: 22,
  },
  disabledButton: {
    opacity: 0.6,
  },
  disabledButtonText: {
    opacity: 0.8,
  },
  secondaryButton: {
    height: 43,
    borderRadius: 25,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e1e1e1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0a130f',
    fontFamily: 'System',
    lineHeight: 22,
  },
  progressContainer: {
    alignItems: 'center',
    paddingTop: 15,
    paddingHorizontal: 14,
  },
  progressBar: {
    width: 134,
    height: 5,
    borderRadius: 100,
    backgroundColor: '#0a130f',
  },
});