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
import { 
  generateMnemonic, 
  validateMnemonic, 
  deriveAccountFromMnemonic,
  generateMnemonicWalletId,
  formatMnemonic,
  mnemonicToArray,
  arrayToMnemonic
} from '../utils/mnemonic';
import { formatAddress } from '../utils/format';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ThemedText } from '@/components/ThemedText';
import { ToastManager } from '../utils/toast';
import { CustomButton } from '@/components/CustomButton';
import WalletVerificationModal from './WalletVerificationModal';

interface CreateMnemonicModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateMnemonicModal({ visible, onClose, onSuccess }: CreateMnemonicModalProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { addMnemonicWallet, mnemonicWallets, setCurrentAddress, setWalletMode } = useWallet();

  // 生成默认钱包名称
  const getDefaultWalletName = () => {
    const count = mnemonicWallets.length + 1;
    return `助记词钱包${count}`;
  };

  const [walletName, setWalletName] = useState(getDefaultWalletName());
  const [mnemonicWords, setMnemonicWords] = useState<string[]>(new Array(12).fill(''));
  const [isGenerating, setIsGenerating] = useState(false);
  const [derivedAddress, setDerivedAddress] = useState('');

  // 添加状态
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [createdWalletAddress, setCreatedWalletAddress] = useState('');
  const [createdWalletName, setCreatedWalletName] = useState('');

  // 动画值
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.9)).current;

  // 弹窗动画控制
  const showModalAnimation = useCallback(() => {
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
      setWalletName(getDefaultWalletName());
      setMnemonicWords(new Array(12).fill(''));
      setDerivedAddress('');
      showModalAnimation();
    }
  }, [visible, showModalAnimation]);

  // 生成随机助记词
  const handleGenerateMnemonic = async () => {
    setIsGenerating(true);
    try {
      const mnemonic = await generateMnemonic();
      const words = mnemonicToArray(mnemonic);
      setMnemonicWords(words);
      
      // 派生第一个地址
      const { address } = deriveAccountFromMnemonic(mnemonic, 0);
      setDerivedAddress(address);
      
      ToastManager.success({ title: '助记词生成成功' });
    } catch (error) {
      console.error('生成助记词失败:', error);
      ToastManager.error({ 
        title: '生成助记词失败',
        message: error instanceof Error ? error.message : '未知错误'
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // 处理助记词输入变化
  const handleWordChange = (index: number, word: string) => {
    const newWords = [...mnemonicWords];
    newWords[index] = word.trim().toLowerCase();
    setMnemonicWords(newWords);
    
    // 验证助记词并显示派生地址
    const mnemonic = arrayToMnemonic(newWords);
    if (mnemonic.split(' ').filter(w => w).length === 12) {
      if (validateMnemonic(mnemonic)) {
        try {
          const { address } = deriveAccountFromMnemonic(mnemonic, 0);
          setDerivedAddress(address);
        } catch {
          setDerivedAddress('');
        }
      } else {
        setDerivedAddress('');
      }
    } else {
      setDerivedAddress('');
    }
  };

  // 创建助记词钱包
  const handleCreateWallet = async () => {
    if (!walletName.trim()) {
      ToastManager.error({
        title: '输入错误',
        message: '请输入钱包名称',
      });
      return;
    }

    const mnemonic = arrayToMnemonic(mnemonicWords);
    if (!validateMnemonic(mnemonic)) {
      ToastManager.error({ title: '助记词无效' });
      return;
    }

    try {
      // 派生第一个账户
      const firstAccount = deriveAccountFromMnemonic(mnemonic, 0);
      const walletId = generateMnemonicWalletId();
      
      const mnemonicWallet = {
        id: walletId,
        name: walletName.trim(),
        mnemonic: formatMnemonic(mnemonic),
        createdAt: Date.now(),
        derivedAccounts: [{
          type: 'mnemonicDerived' as const,
          address: firstAccount.address,
          name: `${walletName.trim()} #1`,
          privateKey: firstAccount.privateKey,
          mnemonicId: walletId,
          derivationPath: firstAccount.derivationPath,
          index: 0,
          createdAt: Date.now(),
        }]
      };

      await addMnemonicWallet(mnemonicWallet);
      
      // 设置第一个派生账户为当前账户
      await setCurrentAddress(firstAccount.address);
      await setWalletMode('internal');

      ToastManager.success({ 
        title: '助记词钱包创建成功',
        message: '已自动生成第一个派生账户'
      });
      
      // 注释掉验证弹窗，避免遮挡问题
      // setCreatedWalletAddress(firstAccount.address);
      // setCreatedWalletName(walletName.trim());
      // setShowVerificationModal(true);

      // 关闭创建弹窗
      hideModalAnimation(() => {
        onClose();
      });

    } catch (error) {
      console.error('Create mnemonic wallet error:', error);
      ToastManager.error({ 
        title: '创建助记词钱包失败', 
        message: error instanceof Error ? error.message : '未知错误' 
      });
    }
  };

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
                  创建助记词钱包
                </ThemedText>

                {/* 钱包名称 */}
                <View style={styles.inputContainer}>
                  <ThemedText style={[styles.inputLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    钱包名称
                  </ThemedText>
                  <TextInput
                    style={[styles.input, { 
                      backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                      color: isDark ? '#fff' : '#333',
                      borderColor: isDark ? '#718096' : '#E2E8F0'
                    }]}
                    placeholder="输入钱包名称"
                    placeholderTextColor={isDark ? '#CBD5E0' : '#A0AEC0'}
                    value={walletName}
                    onChangeText={setWalletName}
                  />
                </View>

                {/* 助记词管理 */}
                <View style={styles.inputContainer}>
                  <View style={styles.labelRow}>
                    <ThemedText style={[styles.inputLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                      助记词 (12个)
                    </ThemedText>
                    <TouchableOpacity
                      onPress={handleGenerateMnemonic}
                      disabled={isGenerating}
                      style={styles.generateButton}
                    >
                      <Ionicons 
                        name={isGenerating ? "hourglass" : "dice"} 
                        size={20} 
                        color={isGenerating ? '#718096' : '#8b5cf6'} 
                      />
                      <ThemedText style={[styles.generateButtonText, { color: '#8b5cf6' }]}>
                        随机生成
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                  
                  <View style={styles.mnemonicGrid}>
                    {mnemonicWords.map((word, index) => (
                      <View key={index} style={styles.wordInputContainer}>
                        <Text style={[styles.wordNumber, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                          {index + 1}.
                        </Text>
                        <TextInput
                          style={[styles.wordInput, { 
                            backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                            color: isDark ? '#fff' : '#333',
                            borderColor: isDark ? '#718096' : '#E2E8F0'
                          }]}
                          placeholder={`词 ${index + 1}`}
                          placeholderTextColor={isDark ? '#CBD5E0' : '#A0AEC0'}
                          value={word}
                          onChangeText={(text) => handleWordChange(index, text)}
                          autoCapitalize="none"
                          autoCorrect={false}
                        />
                      </View>
                    ))}
                  </View>

                </View>

                {/* 派生的地址 */}
                {derivedAddress && (
                  <View style={[styles.addressDisplay, { backgroundColor: isDark ? '#1A202C' : '#F0FDF4' }]}>
                    <View style={styles.addressHeader}>
                      <Ionicons name="checkmark-circle" size={20} color="#48BB78" />
                      <ThemedText style={styles.addressLabel}>第一个派生地址</ThemedText>
                    </View>
                    <Text style={[styles.addressText, { color: isDark ? '#48BB78' : '#38A169' }]}>
                      {derivedAddress}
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
                    title="创建钱包"
                    onPress={handleCreateWallet}
                    variant="primary"
                    fullWidth={true}
                    style={{
                      ...styles.modalButton,
                      backgroundColor: derivedAddress ? '#8b5cf6' : '#718096',
                      opacity: derivedAddress ? 1 : 0.6
                    }}
                    disabled={!derivedAddress}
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
        onClose={() => setShowVerificationModal(false)}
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
    width: '90%',
    maxWidth: 500,
    maxHeight: '85%',
    borderRadius: 15,
    padding: 20,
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
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  generateButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  mnemonicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  wordInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    marginBottom: 8,
  },
  wordNumber: {
    fontSize: 12,
    fontWeight: '600',
    marginRight: 4,
    width: 20,
  },
  wordInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  mnemonicHint: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
    textAlign: 'center',
    fontStyle: 'italic',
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