import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useWallet } from '../contexts/WalletContext';
import { generatePrivateKey, isValidPrivateKey, getAddressFromPrivateKey, formatPrivateKey } from '../utils/walletUtils';
import { formatAddress } from '../utils/format';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ThemedText } from '@/components/ThemedText';
import { ToastManager } from '../utils/toast';
import { CustomButton } from '@/components/CustomButton';
import WalletVerificationModal from './WalletVerificationModal';
import { useRouter } from 'expo-router';

interface CreateAccountModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateAccountModal({ visible, onClose, onSuccess }: CreateAccountModalProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const router = useRouter();
  const { addAccount, accounts, setCurrentAddress, setWalletMode } = useWallet();

  // 生成默认账户名称
  const getDefaultAccountName = () => {
    const privateKeyAccounts = accounts.filter(acc => acc.type === 'privateKey');
    const count = privateKeyAccounts.length + 1;
    return `私钥钱包${count}`;
  };

  const [accountName, setAccountName] = useState(getDefaultAccountName());
  const [privateKey, setPrivateKey] = useState('');
  const [generatedAddress, setGeneratedAddress] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // 动画值 - 与转账弹窗保持一致
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.9)).current;

  // 弹窗动画控制 - 与转账弹窗保持一致
  const showModalAnimation = useCallback(() => {
    // 停止所有正在进行的动画
    modalOpacity.stopAnimation();
    modalScale.stopAnimation();
    
    modalOpacity.setValue(0);
    modalScale.setValue(0.9);
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.spring(modalScale, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [modalOpacity, modalScale]);

  const hideModalAnimation = useCallback((callback?: () => void) => {
    // 停止所有正在进行的动画
    modalOpacity.stopAnimation();
    modalScale.stopAnimation();
    
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 0,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(modalScale, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      callback && callback();
    });
  }, [modalOpacity, modalScale]);

  useEffect(() => {
    if (visible) {
      // 重置表单
      setAccountName(getDefaultAccountName());
      setPrivateKey('');
      setGeneratedAddress('');
      setShowVerificationModal(false); // 确保验证Modal关闭
      // 延迟执行动画，避免与其他动画冲突
      setTimeout(() => {
        showModalAnimation();
      }, 100);
    }
  }, [visible, showModalAnimation]);

  const handleGeneratePrivateKey = async () => {
    setIsGenerating(true);
    try {
      const newPrivateKey = await generatePrivateKey();
      const address = getAddressFromPrivateKey(newPrivateKey);
      
      setPrivateKey(newPrivateKey);
      setGeneratedAddress(address);
      ToastManager.success({ title: '私钥生成成功' });
    } catch (error) {
      ToastManager.error({ title: '生成私钥失败' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrivateKeyChange = (text: string) => {
    setPrivateKey(text);
    
    if (text) {
      try {
        const formattedKey = formatPrivateKey(text);
        if (isValidPrivateKey(formattedKey)) {
          const address = getAddressFromPrivateKey(formattedKey);
          setGeneratedAddress(address);
        } else {
          setGeneratedAddress('');
        }
      } catch {
        setGeneratedAddress('');
      }
    } else {
      setGeneratedAddress('');
    }
  };

  const handleCreateAccount = async () => {
    if (!accountName.trim()) {
      ToastManager.error({ title: '请输入账户名称' });
      return;
    }

    if (!privateKey) {
      ToastManager.error({ title: '请输入或生成私钥' });
      return;
    }

    try {
      const formattedKey = formatPrivateKey(privateKey);
      if (!isValidPrivateKey(formattedKey)) {
        ToastManager.error({ title: '私钥格式无效' });
        return;
      }

      const address = getAddressFromPrivateKey(formattedKey);
      
      console.log('Creating account with address:', address);
      console.log('Existing accounts:', accounts.map(acc => acc.address));
      
      await addAccount({
        type: 'privateKey',
        address,
        name: accountName.trim(),
        privateKey: formattedKey,
        createdAt: Date.now(),
      });

      // 设置新创建的账户为当前账户
      await setCurrentAddress(address);
      await setWalletMode('internal');

      ToastManager.success({ title: '账户创建成功' });
      
      // 注释掉验证弹窗，避免遮挡问题
      // setCreatedWalletAddress(address);
      // setCreatedWalletName(accountName.trim());
      // setShowVerificationModal(true);

      // 关闭创建弹窗
      hideModalAnimation(() => {
        onClose();
        
        // 立即调用成功回调，刷新首页数据
        onSuccess();
      });

    } catch (error) {
      console.error('Create account error:', error);
      if (error instanceof Error && error.message === '该地址已存在') {
        ToastManager.error({ title: '该地址已存在', message: '请使用其他私钥' });
      } else {
        ToastManager.error({ title: '创建账户失败', message: error instanceof Error ? error.message : '未知错误' });
      }
    }
  };

  // 添加状态
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [createdWalletAddress, setCreatedWalletAddress] = useState('');
  const [createdWalletName, setCreatedWalletName] = useState('');

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={() => {
          hideModalAnimation(() => {
            onClose();
          });
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <Animated.View style={[styles.modalOverlay, { opacity: modalOpacity }]}>
            <Animated.View style={[
              styles.modalContent,
              { 
                backgroundColor: isDark ? '#2D3748' : '#fff',
                transform: [{ scale: modalScale }]
              }
            ]}>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
                  创建新私钥账户11
                </ThemedText>

                {/* 账户名称 */}
                <View style={styles.inputContainer}>
                  <ThemedText style={[styles.inputLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    账户名称
                  </ThemedText>
                  <TextInput
                    style={[styles.input, { 
                      backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                      color: isDark ? '#fff' : '#333',
                      borderColor: isDark ? '#718096' : '#E2E8F0'
                    }]}
                    placeholder="输入账户名称"
                    placeholderTextColor={isDark ? '#CBD5E0' : '#A0AEC0'}
                    value={accountName}
                    onChangeText={setAccountName}
                  />
                </View>

                {/* 私钥管理 */}
                <View style={styles.inputContainer}>
                  <View style={styles.labelRow}>
                    <ThemedText style={[styles.inputLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                      私钥
                    </ThemedText>
                    <TouchableOpacity
                      onPress={handleGeneratePrivateKey}
                      disabled={isGenerating}
                      style={styles.generateButton}
                    >
                      <Ionicons 
                        name={isGenerating ? "hourglass" : "dice"} 
                        size={20} 
                        color={isGenerating ? '#718096' : '#8b5cf6'} 
                      />
                      <ThemedText style={[styles.generateButtonText, { color: '#8b5cf6' }]}>
                        生成私钥
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                  
                  <TextInput
                    style={[styles.textArea, { 
                      backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                      color: isDark ? '#fff' : '#333',
                      borderColor: isDark ? '#718096' : '#E2E8F0'
                    }]}
                    placeholder="输入或粘贴您的私钥 (0x开头的64位十六进制字符)"
                    placeholderTextColor={isDark ? '#CBD5E0' : '#A0AEC0'}
                    value={privateKey}
                    onChangeText={handlePrivateKeyChange}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>

                <View style={styles.inputContainer}>
                  <View style={styles.labelRow}>
                    <ThemedText style={[styles.inputLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                      邀请码(选填)
                    </ThemedText>
                    <TouchableOpacity
                      onPress={handleGeneratePrivateKey}
                      disabled={isGenerating}
                      style={styles.generateButton}
                    >
                    </TouchableOpacity>
                  </View>
                  
                  <TextInput
                    style={[styles.textArealow, { 
                      backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                      color: isDark ? '#fff' : '#333',
                      borderColor: isDark ? '#718096' : '#E2E8F0'
                    }]}
                    placeholder="请在这里输入您的邀请码"
                    placeholderTextColor={isDark ? '#CBD5E0' : '#A0AEC0'}
                    // value={inviteCode}
                    // onChangeText={handlePrivateKeyChange}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>

                {/* 生成的地址 */}
                {generatedAddress && (
                  <View style={[styles.addressDisplay, { backgroundColor: isDark ? '#1A202C' : '#F0FDF4' }]}>
                    <View style={styles.addressHeader}>
                      <Ionicons name="checkmark-circle" size={20} color="#48BB78" />
                      <ThemedText style={styles.addressLabel}>钱包地址</ThemedText>
                    </View>
                    <Text style={[styles.addressText, { color: isDark ? '#48BB78' : '#38A169' }]}>
                      {generatedAddress}
                    </Text>
                  </View>
                )}

                {/* 按钮区域 */}
                <View style={styles.modalButtons}>
                  <CustomButton
                    title="取消"
                    onPress={() => {
                      hideModalAnimation(() => {
                        onClose();
                      });
                    }}
                    variant="secondary"
                    fullWidth={true}
                    style={styles.modalButton}
                  />
                  <CustomButton
                    title="创建账户"
                    onPress={handleCreateAccount}
                    variant="primary"
                    fullWidth={true}
                    style={{
                      ...styles.modalButton,
                      backgroundColor: generatedAddress ? '#8b5cf6' : '#718096',
                      opacity: generatedAddress ? 1 : 0.6
                    }}
                    disabled={!generatedAddress}
                  />
                </View>
              </ScrollView>
            </Animated.View>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
      
      {/* 钱包验证弹窗 - 暂时禁用以解决遮挡问题 */}
      {/* <WalletVerificationModal
        visible={showVerificationModal}
        onClose={() => {
          setShowVerificationModal(false);
          // 清理状态
          setCreatedWalletAddress('');
          setCreatedWalletName('');
        }}
        walletAddress={createdWalletAddress}
        walletName={createdWalletName}
      /> */}
    </>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    maxWidth: 400,
    maxHeight: Platform.OS === 'android' ? '70%' : '80%',
    borderRadius: 15,
    padding: Platform.OS === 'android' ? 15 : 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    minHeight: 80,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  textArealow: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    minHeight: 80,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  generateButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  addressDisplay: {
    marginTop: 10,
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(72, 187, 120, 0.3)',
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  addressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#48BB78',
  },
  addressText: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    lineHeight: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  modalButton: {
    flex: 1,
    borderRadius: 8,
  },
});