import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, Modal, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BackupMnemonicPage = () => {
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [mnemonic, setMnemonic] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);

  useEffect(() => {
    // 记录页面访问
    AsyncStorage.setItem('backup_mnemonic_visited', 'true');
    
    // 获取助记词（这里使用模拟数据，实际应该从钱包上下文获取）
    setMnemonic('0x20d58b1e5b1ce8024bbc00991a566f3c139a25afa7e23409598e356af37ad47a');
  }, []);

  const handleBack = () => {
    router.back();
  };

  const handleShowMnemonic = () => {
    setShowMnemonic(true);
  };

  const handleCopyMnemonic = async () => {
    try {
      await Clipboard.setStringAsync(mnemonic);
      setShowSuccessModal(true);
    } catch (error) {
      Alert.alert('复制失败', '请重试');
    }
  };

  const handleCloseModal = () => {
    setShowSuccessModal(false);
    setShowSecurityModal(true);
  };

  const handleCloseSecurityModal = () => {
    setShowSecurityModal(false);
    router.back();
  };

  const handleContinue = () => {
    // 跳转到下一个备份步骤或完成备份
    router.push('/backup-step2');
  };

  return (
    <View style={styles.container}>
      {/* 顶部渐变背景 */}
      <LinearGradient
        colors={['#E8F5E8', '#FFFFFF']}
        style={styles.gradientBackground}
      >
        {/* 头部导航 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color="#0A130F" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>备份助记词</Text>
          <View style={styles.placeholder} />
        </View>

        {/* 主标题 */}
        <Text style={styles.mainTitle}>私钥备份</Text>

        {/* 说明文字 */}
        <Text style={styles.description}>
          私钥未加密，请谨慎导出，做好安全备份!做私钥备份时，请确保周边没有其他人！
        </Text>

        {/* 助记词显示区域 */}
        <View style={styles.mnemonicContainer}>
          {!showMnemonic ? (
            // 隐藏状态
            <TouchableOpacity 
              style={styles.hiddenMnemonicArea} 
              onPress={handleShowMnemonic}
            >
              <Ionicons name="eye-off" size={37} color="#0A130F" />
              <Text style={styles.hiddenText}>
                点击查看助记词{"\n"}
                请确保周围没有其他人及摄像头
              </Text>
            </TouchableOpacity>
          ) : (
            // 显示状态
            <>
              <View style={styles.mnemonicDisplay}>
                <Text style={styles.mnemonicText}>{mnemonic}</Text>
              </View>
              <TouchableOpacity 
                style={styles.copyButton} 
                onPress={handleCopyMnemonic}
              >
                <Text style={styles.copyText}>一键复制</Text>
                <Ionicons name="copy-outline" size={16} color="#0A130F" />
              </TouchableOpacity>
            </>
          )}
        </View>
      </LinearGradient>

      {/* 底部按钮 */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
          <Text style={styles.continueButtonText}>继续</Text>
        </TouchableOpacity>
        {showMnemonic && <View style={styles.homeIndicator} />}
      </View>

      {/* 复制成功弹窗 */}
      <Modal
        visible={showSuccessModal}
        transparent={true}
        animationType="slide"
        onRequestClose={handleCloseModal}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={handleCloseModal}
        >
          <View style={styles.modalContainer}>
            {/* 顶部背景图片 */}
            <Image 
              source={require('../assets/images/Rectangle 5260.png')} 
              style={styles.modalBackgroundImage}
            />
            <View style={styles.modalContent}>
              <Image 
                source={require('../assets/images/Vector2.png')} 
                style={styles.successIcon}
              />
              <Text style={styles.modalTitle}>私钥已复制</Text>
              <Text style={styles.modalDescription}>
                我们不会向你提供任何助记词或私钥，请勿导入陌生助记词或私钥。若有人向你提供此类信息，请警惕诈骗风险。
              </Text>
              <TouchableOpacity 
                style={styles.modalButton} 
                onPress={handleCloseModal}
              >
                <Text style={styles.modalButtonText}>知道了</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 安全提示弹窗 */}
      <Modal
        visible={showSecurityModal}
        transparent={true}
        animationType="slide"
        onRequestClose={handleCloseSecurityModal}
      >
        <TouchableOpacity 
          style={styles.securityModalOverlay}
          activeOpacity={1}
          onPress={handleCloseSecurityModal}
        >
          <View style={styles.securityModalContainer}>
            {/* 顶部背景图片 */}
            <Image 
              source={require('../assets/images/Rectangle 5260.png')} 
              style={styles.securityModalBackgroundImage}
            />
            
            <View style={styles.securityModalContent}>
              {/* 绿色盾牌图标 */}
              <View style={styles.shieldIconContainer}>
                <Ionicons name="shield-checkmark" size={48} color="#4CAF50" />
              </View>
              
              {/* 安全提示标题 */}
              <Text style={styles.securityModalTitle}>安全提示</Text>
              
              {/* 提示内容 */}
              <View style={styles.securityTipsContainer}>
                <View style={styles.securityTipItem}>
                  <Text style={styles.securityTipTitle}>防范钓鱼诈骗</Text>
                  <Text style={styles.securityTipDescription}>
                    我们不会向你提供任何助记词或私钥，请勿导入陌生助记词或私钥。若有人向你提供此类信息，请警惕诈骗风险。
                  </Text>
                </View>
                
                <View style={styles.securityTipItem}>
                  <Text style={styles.securityTipTitle}>资产由你掌控</Text>
                  <Text style={styles.securityTipDescription}>
                    我们不会保存你的助记词或私钥，当你忘记助记词或私钥时，我们无法为你找回。请务必妥善保管你的助记词或私钥。
                  </Text>
                </View>
              </View>
              
              {/* 知道了按钮 */}
              <TouchableOpacity 
                style={styles.securityModalButton} 
                onPress={handleCloseSecurityModal}
              >
                <Text style={styles.securityModalButtonText}>知道了</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  gradientBackground: {
    flex: 1,
    paddingTop: 44,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    height: 44,
  },
  backButton: {
    width: 23,
    height: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#0A130F',
    lineHeight: 22,
  },
  placeholder: {
    width: 23,
    height: 23,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0A130F',
    lineHeight: 34,
    marginTop: 25,
    marginLeft: 14,
  },
  description: {
    fontSize: 14,
    color: '#7A8080',
    lineHeight: 20,
    marginTop: 14,
    marginHorizontal: 15,
    width: 344,
  },
  mnemonicContainer: {
    marginTop: 23,
    marginHorizontal: 15,
    flex: 1,
  },
  hiddenMnemonicArea: {
    backgroundColor: '#F8F8F8',
    borderRadius: 6,
    paddingVertical: 92,
    paddingHorizontal: 67,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenText: {
    fontSize: 15,
    color: '#0A130F',
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 12,
  },
  mnemonicDisplay: {
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    paddingVertical: 23,
    paddingHorizontal: 22,
    marginBottom: 24,
  },
  mnemonicText: {
    fontSize: 14,
    color: '#7A8080',
    lineHeight: 20,
    width: 311,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  copyText: {
    fontSize: 14,
    color: '#0A130F',
    lineHeight: 20,
    marginRight: 8,
  },
  bottomContainer: {
    paddingHorizontal: 14,
    paddingBottom: 35,
    alignItems: 'center',
  },
  continueButton: {
    backgroundColor: '#0A130F',
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 158,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 22,
  },
  homeIndicator: {
    width: 134,
    height: 5,
    backgroundColor: '#0A130F',
    borderRadius: 100,
    marginTop: 15,
  },
  // 弹窗样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    width: '100%',
    height: '50%',
    position: 'relative',
    overflow: 'hidden',
  },
  modalBackgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    width: '100%',
    height: 120,
    resizeMode: 'cover',
  },
  modalContent: {
    flex: 1,
    paddingVertical: 40,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  successIcon: {
    width: 48,
    height: 48,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0A130F',
    lineHeight: 24,
    marginBottom: 12,
    textAlign: 'center',
  },
  modalDescription: {
    fontSize: 14,
    color: '#7A8080',
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 10,
  },
  modalButton: {
    backgroundColor: '#0A130F',
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 60,
    marginHorizontal: 24,
    width: '85%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    lineHeight: 22,
  },
  // 安全提示弹窗样式
  securityModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  securityModalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    width: '100%',
    height: '80%',
    position: 'relative',
    overflow: 'hidden',
    margin: 0,
    padding: 0,
  },
  securityModalBackgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    width: '100%',
    height: 120,
    resizeMode: 'cover',
  },
  securityModalContent: {
    flex: 1,
    paddingTop: 140,
    paddingBottom: 24,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  shieldIconContainer: {
    marginBottom: 20,
  },
  securityModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0A130F',
    lineHeight: 28,
    marginBottom: 32,
    textAlign: 'center',
  },
  securityTipsContainer: {
    width: '100%',
    flex: 1,
    marginBottom: 32,
  },
  securityTipItem: {
    marginBottom: 28,
  },
  securityTipTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0A130F',
    lineHeight: 22.4,
    marginBottom: 12,
  },
  securityTipDescription: {
    fontSize: 14,
    color: '#7A8080',
    lineHeight: 19.6,
    textAlign: 'left',
  },
  securityModalButton: {
    backgroundColor: '#0A130F',
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 60,
    width: '85%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  securityModalButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    lineHeight: 22,
  },
});

export default BackupMnemonicPage;