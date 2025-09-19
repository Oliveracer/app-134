import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function BackupStep2() {
  useEffect(() => {
    // 记录用户已浏览过此页面
    const markPageVisited = async () => {
      try {
        await AsyncStorage.setItem('backup_step2_visited', 'true');
      } catch (error) {
        console.error('Error saving page visit status:', error);
      }
    };
    markPageVisited();
  }, []);

  const handleBack = () => {
    router.back();
  };

  const handleImmediateBackup = () => {
    router.push('/backup-step3');
  };

  const handleLaterBackup = () => {
    router.push('/(tabs)');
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
          <Ionicons name="close" size={32} color="#ffffff" />
        </View>
      </View>

      {/* 内容区域 */}
      <View style={styles.contentContainer}>
        {/* 步骤指示器 */}
        <Text style={styles.stepIndicator}>
          <Text style={styles.stepText}>请注意2/</Text>
          <Text style={styles.stepNumber}>3</Text>
        </Text>

        {/* 标题 */}
        <Text style={styles.title}>
          复制私钥后，不打开其他应用，避免被读取粘贴板
        </Text>

        {/* 说明文字 */}
        <Text style={styles.description}>
          不在任何连网的应用中进行粘贴，不用任何网盘、聊天工具进行备份{"\n"}
          不将助记词分享给任何人，请注意，我们永远不会向您索要私钥
        </Text>
      </View>

      {/* 底部按钮区域 */}
      <View style={styles.buttonContainer}>
        {/* 立即备份按钮 */}
        <TouchableOpacity style={styles.primaryButton} onPress={handleImmediateBackup}>
          <Text style={styles.primaryButtonText}>立即备份</Text>
        </TouchableOpacity>

        {/* 稍后备份按钮 */}
        <TouchableOpacity style={styles.secondaryButton} onPress={handleLaterBackup}>
          <Text style={styles.secondaryButtonText}>稍后备份</Text>
        </TouchableOpacity>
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
    left: 154,
    width: 69,
    height: 69,
  },
  iconCircle: {
    width: 69,
    height: 69,
    borderRadius: 34.5,
    backgroundColor: '#21c161',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 15,
  },
  stepIndicator: {
    marginTop: 79,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  stepText: {
    color: '#0a130f',
  },
  stepNumber: {
    color: '#a5adaf',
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
    paddingBottom: 46,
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
});