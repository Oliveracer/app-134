import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BackupPage = () => {
  useEffect(() => {
    // 记录用户已浏览过此页面
    const markPageVisited = async () => {
      try {
        await AsyncStorage.setItem('backup_visited', 'true');
      } catch (error) {
        console.error('Error saving page visit status:', error);
      }
    };
    markPageVisited();
  }, []);

  const handleContinue = () => {
    // 跳转到备份步骤容器页面
    router.push('/backup-steps');
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <View style={styles.container}>
      {/* 顶部渐变背景区域 */}
      <LinearGradient
        colors={['#ddfad9', '#dffbdb', '#ffffff']}
        locations={[0, 0.0258, 0.9972]}
        style={styles.gradientHeader}
      >
        {/* 返回按钮 */}
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Ionicons name="chevron-back" size={24} color="#0a130f" />
        </TouchableOpacity>
      </LinearGradient>

      {/* 标题 */}
      <Text style={styles.title}>为什么必须备份钱包？</Text>

      {/* 主要说明文字 */}
      <Text style={styles.mainText}>
        <Text style={styles.normalText}>
          Web3 钱包是去中心化钱包，不会储存你的密码，也无法帮你找回。请妥善备份和保管
        </Text>
        <Text style={styles.highlightText}>助记词。</Text>
      </Text>

      {/* 助记词说明 */}
      <Text style={{
        fontSize: 18,
        fontWeight: '600',
        color: '#0a130f',
        marginTop: 24,
        marginHorizontal: 15,
        fontFamily: 'System',
        lineHeight: 24,
      }}>助记词/私钥相当于您的钱包密码</Text>

      {/* 详细说明 */}
      <Text style={{
        fontSize: 15,
        color: '#666',
        marginTop: 16,
        marginHorizontal: 15,
        lineHeight: 22,
        fontFamily: 'System',
      }}>Web3钱包采用去中心化设计，您的资产完全由助记词和私钥控制。一旦泄露，资产将面临不可逆转的损失风险。请务必妥善保管，切勿向任何人透露！</Text>

      {/* 安全提醒 */}
      {/* <Text style={{
        fontSize: 14,
        color: '#21c161',
        marginTop: 24,
        marginHorizontal: 15,
        fontWeight: '600',
        fontFamily: 'System',
        lineHeight: 20,
      }}>⚠️ 安全提醒：完成备份后请立即删除所有截图和照片记录</Text> */}

      {/* 警告文字 */}
      <Text style={styles.warningText}>丢失助记词或私钥，你的资产也将丢失。</Text>

      {/* 底部继续按钮 */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
          <Text style={styles.buttonText}>继续</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  gradientHeader: {
    width: '100%',
    height: 178,
    paddingTop: 45,
    paddingBottom: 89,
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 15,
    zIndex: 10,
  },
  title: {
    position: 'absolute',
    top: 155, // 178 - 23 = 155
    left: 15,
    right: 15,
    height: 43,
    lineHeight: 43,
    fontSize: 30,
    fontWeight: '700',
    color: '#0a130f',
    fontFamily: 'System',
  },
  mainText: {
    marginTop: 42,
    marginHorizontal: 15,
    fontSize: 17,
    fontWeight: '600',
    fontFamily: 'System',
    lineHeight: 24,
  },
  normalText: {
    color: '#0a130f',
  },
  highlightText: {
    color: '#21c161',
  },
  warningText: {
    marginTop: 32,
    marginHorizontal: 15,
    fontSize: 16,
    fontWeight: '600',
    color: '#21c161',
    fontFamily: 'System',
    lineHeight: 22,
  },
  buttonContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    paddingBottom: 45,
  },
  continueButton: {
    backgroundColor: '#0a130f',
    borderRadius: 25,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    fontFamily: 'System',
  },
});

export default BackupPage;