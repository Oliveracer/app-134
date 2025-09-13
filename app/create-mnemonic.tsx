import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  SafeAreaView,
  ScrollView,
  Alert,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { generateMnemonic, validateMnemonic, deriveAccountFromMnemonic, generateMnemonicWalletId, formatMnemonic } from '../utils/mnemonic';
import { useWallet } from '../contexts/WalletContext';
import { showToast } from '../utils/toast';

const { width, height } = Dimensions.get('window');

export default function CreateMnemonicScreen() {
  const router = useRouter();
  const { addMnemonicWallet, setCurrentAddress, setWalletMode } = useWallet();
  const [step, setStep] = useState(1); // 1: 生成助记词, 2: 确认助记词
  const [mnemonic, setMnemonic] = useState('');
  const [walletName, setWalletName] = useState('我的助记词钱包');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const handleGenerateMnemonic = async () => {
    setIsGenerating(true);
    try {
      const newMnemonic = await generateMnemonic();
      setMnemonic(newMnemonic);
      setStep(2);
    } catch (error) {
      Alert.alert('生成失败', '助记词生成失败，请重试');
      console.error('Generate mnemonic error:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleConfirmMnemonic = async () => {
    if (!walletName.trim()) {
      showToast('error', '请输入钱包名称');
      return;
    }

    if (!mnemonic || !validateMnemonic(mnemonic)) {
      showToast('error', '助记词无效');
      return;
    }

    setIsCreating(true);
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

      showToast('success', '助记词钱包创建成功');

      console.log('钱包创建成功，准备跳转到首页...');

      // 延迟跳转，确保状态更新完成
      setTimeout(() => {
        console.log('开始执行跳转...');
        // 返回到首页并清空导航栈
        router.replace('/(tabs)/');
        console.log('跳转命令已执行');
      }, 500);

    } catch (error) {
      console.error('Create mnemonic wallet error:', error);
      showToast('error', '创建助记词钱包失败');
    } finally {
      setIsCreating(false);
    }
  };

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
    } else {
      router.back();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {step === 1 ? '创建新钱包' : '确认助记词'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {step === 1 ? (
          <>
            {/* 第一步：生成助记词 */}
            <View style={styles.stepContainer}>
              <View style={styles.iconContainer}>
                <Ionicons name="key" size={48} color="#4CAF50" />
              </View>

              <Text style={styles.stepTitle}>生成助记词</Text>
              <Text style={styles.stepDescription}>
                助记词是恢复钱包的重要凭证，请务必妥善保管，不要泄露给他人。助记词创建更安全，推荐使用。
              </Text>

              <View style={styles.warningBox}>
                <Ionicons name="warning" size={20} color="#FF9800" />
                <Text style={styles.warningText}>
                  请将助记词抄写在纸上，不要截图或保存在联网设备上
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.generateButton, isGenerating && styles.disabledButton]}
                onPress={handleGenerateMnemonic}
                activeOpacity={0.8}
                disabled={isGenerating}
              >
                <Text style={styles.generateButtonText}>
                  {isGenerating ? '生成中...' : '生成助记词'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            {/* 第二步：确认助记词 */}
            <View style={styles.stepContainer}>
              <View style={styles.iconContainer}>
                <Ionicons name="checkmark-circle" size={48} color="#4CAF50" />
              </View>

              <Text style={styles.stepTitle}>确认助记词</Text>
              <Text style={styles.stepDescription}>
                请按顺序点击助记词，确认您已正确记录。
              </Text>

              {/* 钱包名称输入 */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>钱包名称</Text>
                <TextInput
                  style={styles.walletNameInput}
                  placeholder="输入钱包名称"
                  value={walletName}
                  onChangeText={setWalletName}
                  placeholderTextColor="#999999"
                />
              </View>

              {/* 助记词显示区域 */}
              <View style={styles.mnemonicContainer}>
                {mnemonic ? mnemonic.split(' ').map((word, index) => (
                  <View key={index} style={styles.mnemonicWord}>
                    <Text style={styles.mnemonicWordText}>{word}</Text>
                  </View>
                )) : (
                  <Text style={styles.noMnemonicText}>暂无助记词</Text>
                )}
              </View>

              <TouchableOpacity
                style={[styles.confirmButton, isCreating && styles.disabledButton]}
                onPress={handleConfirmMnemonic}
                activeOpacity={0.8}
                disabled={isCreating}
              >
                <Text style={styles.confirmButtonText}>
                  {isCreating ? '创建中...' : '确认并创建钱包'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: StatusBar.currentHeight || 44,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  stepContainer: {
    alignItems: 'center',
    paddingTop: 20,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E8F5E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 12,
  },
  stepDescription: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    padding: 16,
    borderRadius: 12,
    marginBottom: 32,
    width: '100%',
  },
  warningText: {
    fontSize: 14,
    color: '#FF9800',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
  generateButton: {
    width: '100%',
    height: 56,
    backgroundColor: '#4CAF50',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4CAF50',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  generateButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  mnemonicContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 32,
    width: '100%',
  },
  mnemonicWord: {
    width: '30%',
    backgroundColor: '#F5F5F5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    alignItems: 'center',
  },
  mnemonicWordText: {
    fontSize: 14,
    color: '#1A1A1A',
    fontWeight: '500',
  },
  confirmButton: {
    width: '100%',
    height: 56,
    backgroundColor: '#4CAF50',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4CAF50',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  confirmButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  disabledButton: {
    opacity: 0.6,
  },
  noMnemonicText: {
    fontSize: 16,
    color: '#999999',
    textAlign: 'center',
    padding: 20,
  },
  inputContainer: {
    width: '100%',
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  walletNameInput: {
    width: '100%',
    height: 48,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
});
