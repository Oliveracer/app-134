import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Dimensions, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const { width: screenWidth } = Dimensions.get('window');

const BackupStepsPage = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const [isCountdownActive, setIsCountdownActive] = useState(false);
  const [countdownFinished, setCountdownFinished] = useState(false);
  const [buttonClicked, setButtonClicked] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // 倒计时逻辑
  useEffect(() => {
    let timer: NodeJS.Timeout;
    
    if (isCountdownActive && countdown > 0) {
      timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            setIsCountdownActive(false);
            setCountdownFinished(true);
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

  // 监听滑动到步骤3时启动倒计时
  useEffect(() => {
    if (currentStep === 2 && !isCountdownActive && !countdownFinished) {
      setIsCountdownActive(true);
    }
  }, [currentStep, isCountdownActive, countdownFinished]);

  const handleScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const step = Math.round(offsetX / screenWidth);
    setCurrentStep(step);
  };

  const handleBack = () => {
    router.back();
  };

  const handleButtonPress = () => {
    if (currentStep === 2) {
      // 步骤3的按钮逻辑
      if (countdownFinished && !buttonClicked) {
        // 倒计时结束且未点击过，点击后切换按钮文字
        setButtonClicked(true);
      } else if (buttonClicked) {
        // 已点击过，现在是"立即备份"按钮，执行跳转
        router.push('/backup-mnemonic');
      }
      // 倒计时中或未开始，不执行任何操作
    }
    // 步骤1和2的按钮不可点击，不执行任何操作
  };

  const getButtonText = () => {
    if (currentStep === 2) {
      if (isCountdownActive) {
        return `我已知晓(${countdown}秒)`;
      } else if (countdownFinished && buttonClicked) {
        return '立即备份';
      } else if (countdownFinished) {
        return '我已知晓';
      } else {
        return '我已知晓(3秒)';
      }
    }
    return '我已知晓';
  };

  const isButtonDisabled = () => {
    if (currentStep === 2) {
      return !countdownFinished;
    }
    return true; // 步骤1和2始终禁用
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      {/* 图片容器 */}
      <View style={styles.imageContainer}>
        <Image 
          source={require('../assets/images/Vector.png')} 
          style={styles.stepImage}
          resizeMode="contain"
        />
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
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      {/* 图片容器 */}
      <View style={styles.imageContainer}>
        <Image 
          source={require('../assets/images/Group 1000006501.png')} 
          style={styles.stepImage}
          resizeMode="contain"
        />
      </View>

      {/* 步骤指示器 */}
      <Text style={styles.stepIndicator}>
        <Text style={styles.stepNumber}>请注意2/</Text>
        <Text style={styles.stepTotal}>3</Text>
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
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      {/* 图片容器 */}
      <View style={styles.imageContainer}>
        <Image 
          source={require('../assets/images/Group 1000006908.png')} 
          style={styles.stepImage}
          resizeMode="contain"
        />
      </View>

      {/* 步骤指示器 */}
      <Text style={styles.stepIndicator}>
        <Text style={styles.stepNumber}>请注意3/</Text>
        <Text style={styles.stepTotal}>3</Text>
      </Text>

      {/* 标题 */}
      <Text style={styles.title}>
        谁拥有助记词，谁就能控制钱包
      </Text>

      {/* 说明文字 */}
      <Text style={styles.description}>
        助记词一旦泄露，可能导致你的资产被盗，掌握助记词的人可以完全控制你的钱包，一旦丢失资产将无法找回。
      </Text>
    </View>
  );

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

      {/* 可滑动的步骤内容 */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.scrollView}
      >
        {renderStep1()}
        {renderStep2()}
        {renderStep3()}
      </ScrollView>

      {/* 页面指示器 */}
      <View style={styles.pageIndicator}>
        {[0, 1, 2].map((index) => (
          <View
            key={index}
            style={[
              styles.dot,
              currentStep === index ? styles.activeDot : styles.inactiveDot
            ]}
          />
        ))}
      </View>

      {/* 底部按钮容器 */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[
            styles.acknowledgeButton, 
            isButtonDisabled() && styles.disabledButton
          ]} 
          onPress={handleButtonPress}
          disabled={isButtonDisabled()}
        >
          <Text style={styles.acknowledgeButtonText}>
            {getButtonText()}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.laterButton} onPress={() => router.push('/(tabs)')}>
          <Text style={styles.laterButtonText}>稍后备份</Text>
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
    height: 177,
    paddingTop: 44,
    paddingBottom: 89,
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 15,
    zIndex: 10,
  },
  scrollView: {
    flex: 1,
  },
  stepContainer: {
    width: screenWidth,
    flex: 1,
    paddingHorizontal: 15,
    paddingBottom: 36,
  },

  imageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 0,
    marginBottom: 99,
  },
  stepImage: {
    width: 76,
    height: 76,
  },
  stepIndicator: {
    marginTop: 60,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'Noto Sans SC, PingFang SC, Hiragino Sans GB, Microsoft YaHei, SimHei, Arial, Helvetica, sans-serif',
    letterSpacing: 0,
  },
  stepNumber: {
    color: '#0a130f',
  },
  stepTotal: {
    color: '#a5adaf',
  },
  title: {
    marginTop: 13,
    fontSize: 24,
    fontWeight: '700',
    color: '#0a130f',
    fontFamily: 'Noto Sans SC, PingFang SC, Hiragino Sans GB, Microsoft YaHei, SimHei, Arial, Helvetica, sans-serif',
    letterSpacing: 0,
    lineHeight: 29,
  },
  description: {
    marginTop: 29,
    fontSize: 14,
    color: '#7a8080',
    fontFamily: 'Noto Sans SC, PingFang SC, Hiragino Sans GB, Microsoft YaHei, SimHei, Arial, Helvetica, sans-serif',
    letterSpacing: 0,
    lineHeight: 22,
  },
  pageIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  activeDot: {
    backgroundColor: '#0a130f',
  },
  inactiveDot: {
    backgroundColor: '#e1e1e1',
  },
  buttonContainer: {
    paddingHorizontal: 19,
    paddingBottom: 37,
    paddingTop: 10,
  },
  acknowledgeButton: {
    backgroundColor: '#0a130f',
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 140,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
  },
  acknowledgeButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    fontFamily: 'Noto Sans SC, PingFang SC, Hiragino Sans GB, Microsoft YaHei, SimHei, Arial, Helvetica, sans-serif',
    letterSpacing: 0,
  },
  laterButton: {
    backgroundColor: '#ffffff',
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#e1e1e1',
    paddingVertical: 11,
    paddingHorizontal: 139,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laterButtonText: {
    color: '#0a130f',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    fontFamily: 'Noto Sans SC, PingFang SC, Hiragino Sans GB, Microsoft YaHei, SimHei, Arial, Helvetica, sans-serif',
    letterSpacing: 0,
  },
  disabledButton: {
    backgroundColor: '#a5adaf',
  },
});

export default BackupStepsPage;