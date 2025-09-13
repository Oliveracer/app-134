import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Dimensions,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useWallet } from '../contexts/WalletContext';
import { generatePrivateKey, isValidPrivateKey, getAddressFromPrivateKey, formatPrivateKey } from '../utils/walletUtils';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '../utils/toast';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function CreateWalletScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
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
  const [invitationCode, setInvitationCode] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const handleGeneratePrivateKey = async () => {
    setIsGenerating(true);
    try {
      const newPrivateKey = await generatePrivateKey();
      const address = getAddressFromPrivateKey(newPrivateKey);

      setPrivateKey(newPrivateKey);
      setGeneratedAddress(address);
      showToast('success', '私钥生成成功');
    } catch (error) {
      showToast('error', '生成私钥失败');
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
      showToast('error', '请输入账户名称');
      return;
    }

    if (!privateKey) {
      showToast('error', '请输入或生成私钥');
      return;
    }

    try {
      const formattedKey = formatPrivateKey(privateKey);
      if (!isValidPrivateKey(formattedKey)) {
        showToast('error', '私钥格式无效');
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

      showToast('success', '私钥钱包创建成功');

      // 延迟跳转，确保状态更新完成
      setTimeout(() => {
        // 返回到首页并清空导航栈
        router.replace('/(tabs)/');
      }, 500);

    } catch (error) {
      console.error('Create account error:', error);
      if (error instanceof Error && error.message === '该地址已存在') {
        showToast('error', '该地址已存在，请使用其他私钥');
      } else {
        showToast('error', '创建账户失败');
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleGoBack = () => {
    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleGoBack}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>创建私钥钱包</Text>
        <View style={styles.placeholder} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 标题区域 */}
          <View style={styles.titleSection}>
            <View style={styles.iconContainer}>
              <Ionicons name="key" size={48} color="#18AD53" />
            </View>
            <ThemedText style={styles.title}>私钥钱包</ThemedText>
            <ThemedText style={styles.subtitle}>使用私钥创建您的钱包，快速便捷</ThemedText>
          </View>

          {/* 表单区域 */}
          <View style={styles.formSection}>
            {/* 账户名称 */}
            <View style={styles.inputGroup}>
              <ThemedText style={styles.inputLabel}>账户名称</ThemedText>
              <TextInput
                style={[styles.textInput, {
                  backgroundColor: isDark ? '#1a1a2e' : '#f7fafc',
                  color: isDark ? '#fff' : '#000',
                  borderColor: isDark ? '#2d3748' : '#e2e8f0',
                }]}
                placeholder="输入账户名称"
                placeholderTextColor={isDark ? '#4a5568' : '#a0aec0'}
                value={accountName}
                onChangeText={setAccountName}
              />
            </View>

            {/* 私钥管理 */}
            <View style={styles.inputGroup}>
              <View style={styles.privateKeyHeader}>
                <ThemedText style={styles.inputLabel}>私钥</ThemedText>
                <TouchableOpacity
                  style={styles.generateButton}
                  onPress={handleGeneratePrivateKey}
                  disabled={isGenerating}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={isGenerating ? "hourglass" : "dice"}
                    size={20}
                    color={isGenerating ? '#718096' : '#18AD53'}
                  />
                  <Text style={styles.generateButtonText}>
                    {isGenerating ? '生成中...' : '生成'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.textAreaContainer, { borderColor: isDark ? '#2d3748' : '#e2e8f0' }]}>
                <TextInput
                  style={[styles.textArea, {
                    backgroundColor: isDark ? '#1a1a2e' : '#f7fafc',
                    color: isDark ? '#fff' : '#000',
                  }]}
                  placeholder="输入或粘贴您的私钥 (0x开头的64位十六进制字符)"
                  placeholderTextColor={isDark ? '#4a5568' : '#a0aec0'}
                  value={privateKey}
                  onChangeText={handlePrivateKeyChange}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </View>

            {/* 钱包地址显示 */}
            {generatedAddress && (
              <View style={[styles.addressDisplay, { backgroundColor: isDark ? '#1a1a2e' : '#f0fdf4' }]}>
                <View style={styles.addressHeader}>
                  <Ionicons name="checkmark-circle" size={20} color="#48BB78" />
                  <ThemedText style={styles.addressLabel}>钱包地址</ThemedText>
                </View>
                <Text style={[styles.addressText, { color: isDark ? '#48BB78' : '#38A169' }]}>
                  {generatedAddress}
                </Text>
              </View>
            )}

            {/* 邀请码（可选） */}
            <View style={styles.inputGroup}>
              <ThemedText style={styles.inputLabel}>邀请码（可选）</ThemedText>
              <TextInput
                style={[styles.textInput, {
                  backgroundColor: isDark ? '#1a1a2e' : '#f7fafc',
                  color: isDark ? '#fff' : '#000',
                  borderColor: isDark ? '#2d3748' : '#e2e8f0',
                }]}
                placeholder="输入邀请码"
                placeholderTextColor={isDark ? '#4a5568' : '#a0aec0'}
                value={invitationCode}
                onChangeText={setInvitationCode}
              />
              <ThemedText style={styles.inputHint}>
                输入邀请码可获得额外奖励
              </ThemedText>
            </View>
          </View>
        </ScrollView>

        {/* 底部按钮区域 - 固定在底部 */}
        <View style={styles.bottomSection}>
          <TouchableOpacity
            style={[styles.createButton, !generatedAddress && styles.disabledButton]}
            onPress={handleCreateAccount}
            disabled={!generatedAddress || isCreating}
            activeOpacity={0.8}
          >
            <View style={[styles.createButtonContent, {
              backgroundColor: generatedAddress ? '#18AD53' : '#4a5568'
            }]}>
              <Ionicons
                name={generatedAddress ? "checkmark-circle" : "close-circle"}
                size={24}
                color="white"
              />
              <Text style={styles.createButtonText}>
                {isCreating ? '创建中...' : (generatedAddress ? '创建钱包' : '请先生成或输入私钥')}
              </Text>
            </View>
          </TouchableOpacity>

          {generatedAddress && (
            <ThemedText style={[styles.bottomHint, { color: isDark ? '#718096' : '#a0aec0' }]}>
              点击上方按钮完成钱包创建
            </ThemedText>
          )}
        </View>
      </KeyboardAvoidingView>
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
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  placeholder: {
    width: 40,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  titleSection: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 30,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(24, 173, 83, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    letterSpacing: 0.3,
  },
  formSection: {
    paddingHorizontal: 24,
  },
  inputGroup: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#18AD53',
  },
  textInput: {
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    fontWeight: '500',
  },
  privateKeyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(24, 173, 83, 0.1)',
  },
  generateButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#18AD53',
    marginLeft: 4,
  },
  textAreaContainer: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  textArea: {
    padding: 16,
    fontSize: 14,
    minHeight: 100,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  addressDisplay: {
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(72, 187, 120, 0.3)',
    minHeight: 80,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 6,
  },
  addressLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#48BB78',
  },
  addressText: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    lineHeight: 20,
  },
  inputHint: {
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
    color: '#6B7280',
  },
  bottomSection: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  createButton: {
    width: '100%',
  },
  disabledButton: {
    opacity: 0.6,
  },
  createButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomHint: {
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
  },
});