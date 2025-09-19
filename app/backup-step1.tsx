import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BackupStep1Page = () => {
  // 状态管理
  const [countdown, setCountdown] = useState(3);
  const [isCountdownActive, setIsCountdownActive] = useState(true);
  const [showImmediateButton, setShowImmediateButton] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  // 记录页面访问状态
  useEffect(() => {
    const markPageVisited = async () => {
      try {
        await AsyncStorage.setItem('backup_step1_visited', 'true');
      } catch (error) {
        console.error('Error saving page visit status:', error);
      }
    };
    markPageVisited();
  }, []);

  // 倒计时逻辑
  useEffect(() => {
    let timer: NodeJS.Timeout;
    
    if (isCountdownActive && countdown > 0) {
      timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            setIsCountdownActive(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timer) {
        clearInterval(timer);
      }
    };
  }, [isCountdownActive, countdown]);

  const handleAcknowledge = () => {
    if (!isCountdownActive) {
      setAcknowledged(true);
      setShowImmediateButton(true);
    }
  };

  const handleImmediateBackup = () => {
    // 跳转到备份步骤2页面
    router.push('/backup-step2');
  };

  const handleLaterBackup = () => {
    // 稍后备份按钮的处理逻辑
    console.log('稍后备份');
    router.back();
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <View style={styles.container}>
      {/* 顶部渐变背景区域 */}
      <LinearGradient
        colors={['#ddfad9', '#dffbdb', '#ffffff']}
        locations={[-0.0028, 0.0258, 0.9972]}
        style={styles.gradientHeader}
      >
        {/* 返回按钮 */}
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Ionicons name="chevron-back" size={24} color="#0a130f" />
        </TouchableOpacity>
      </LinearGradient>

      {/* 中心圆形图标 */}
      <View style={styles.iconContainer}>
        <View style={styles.circleIcon}>
          <View style={styles.innerCircle}>
            <View style={styles.checkmark} />
          </View>
        </View>
      </View>

      {/* 步骤指示器 */}
      <Text style={styles.stepIndicator}>
        <Text style={styles.stepNumber}>请注意1/</Text>
        <Text style={styles.stepTotal}>3</Text>
      </Text>

      {/* 标题 */}
      <Text style={styles.title}>助记词/私钥相当于您的钱包密码</Text>

      {/* 说明文字 */}
      <Text style={styles.description}>
        资产由私钥、助记词控制，一旦泄露，资产可被他{"\n"}人掌控!不要向任何人透露私钥、助记词，包括我们!
      </Text>

      {/* 底部按钮容器 */}
      <View style={styles.buttonContainer}>
        {!acknowledged ? (
          <TouchableOpacity 
            style={[
              styles.acknowledgeButton, 
              isCountdownActive && styles.disabledButton
            ]} 
            onPress={handleAcknowledge}
            disabled={isCountdownActive}
          >
            <Text style={styles.acknowledgeButtonText}>
              {isCountdownActive 
                ? `我已知晓(${countdown}秒)` 
                : '我已知晓'
              }
            </Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity style={styles.immediateButton} onPress={handleImmediateBackup}>
              <Text style={styles.immediateButtonText}>立即备份</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.laterButton} onPress={handleLaterBackup}>
              <Text style={styles.laterButtonText}>稍后备份</Text>
            </TouchableOpacity>
          </>
        )}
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
    paddingTop: 44,
    paddingBottom: 90,
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 15,
    zIndex: 10,
  },
  iconContainer: {
    position: 'absolute',
    top: 112,
    left: '50%',
    marginLeft: -38, // 76/2 = 38
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#21c161',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  innerCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#21c161',
  },
  stepIndicator: {
    marginTop: 78,
    marginLeft: 15,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'System',
  },
  stepNumber: {
    color: '#0a130f',
  },
  stepTotal: {
    color: '#a5adaf',
  },
  title: {
    marginTop: 13,
    marginHorizontal: 15,
    fontSize: 24,
    fontWeight: '700',
    color: '#0a130f',
    fontFamily: 'System',
    lineHeight: 29,
  },
  description: {
    marginTop: 29,
    marginHorizontal: 15,
    fontSize: 14,
    color: '#7a8080',
    fontFamily: 'System',
    lineHeight: 17.5,
  },
  buttonContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 15,
    paddingBottom: 37,
  },
  immediateButton: {
    backgroundColor: '#0a130f',
    borderRadius: 25,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
  },
  immediateButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    fontFamily: 'System',
  },
  laterButton: {
    backgroundColor: '#ffffff',
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#e1e1e1',
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laterButtonText: {
    color: '#0a130f',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    fontFamily: 'System',
  },
  acknowledgeButton: {
    backgroundColor: '#0a130f',
    borderRadius: 25,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
  },
  acknowledgeButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    fontFamily: 'System',
  },
  disabledButton: {
    opacity: 0.5,
  },
});

export default BackupStep1Page;