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
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Card } from 'react-native-elements';
import { useWallet } from '../contexts/WalletContext';
import { generatePrivateKey, isValidPrivateKey, getAddressFromPrivateKey, formatPrivateKey } from '../utils/walletUtils';
import { formatAddress } from '../utils/format';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '../utils/toast';

export default function CreateAccountScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { addAccount, accounts, setCurrentAddress, setWalletMode } = useWallet();

  // 生成默认账户名称
  const getDefaultAccountName = () => {
    const internalWalletCount = accounts.length + 1;
    return `内部钱包${internalWalletCount}`;
  };

  const [accountName, setAccountName] = useState(getDefaultAccountName());
  const [privateKey, setPrivateKey] = useState('');
  const [generatedAddress, setGeneratedAddress] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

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

    // 实时验证并显示地址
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

      await addAccount({
        address,
        name: accountName.trim(),
        privateKey: formattedKey,
        createdAt: Date.now(),
      });

      // 设置新创建的账户为当前账户
      await setCurrentAddress(address);
      await setWalletMode('internal');

      showToast('success', '账户创建成功');
      // 返回到首页
      router.push('/(tabs)/index');
      // 清空导航栈，确保不能返回
      setTimeout(() => {
        router.dismissAll();
      }, 100);
    } catch (error) {
      if (error instanceof Error && error.message === '该地址已存在') {
        showToast('error', '该地址已存在，请使用其他私钥');
      } else {
        showToast('error', '创建账户失败');
      }
    }
  };

  return (
    <ThemedView style={styles.container}>
      <LinearGradient
        colors={isDark ? ['#2d1b69', '#5b21b6', '#7c3aed'] : ['#ffffff', '#ffffff', '#ffffff']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.title}>创建账户</Text>
          </View>
        </View>
        <View style={styles.headerDecoration}>
          <Ionicons name="shield-checkmark" size={60} color="rgba(255,255,255,0.2)" />
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* 账户名称卡片 */}
          <Card containerStyle={[styles.card, { backgroundColor: isDark ? '#1a1a2e' : '#fff' }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="person-circle" size={20} color="#8b5cf6" />
              <ThemedText style={styles.cardTitle}>账户名称</ThemedText>
            </View>
            <View style={styles.inputGroup}>
              <TextInput
                style={[styles.input, {
                  backgroundColor: isDark ? '#0f0f23' : '#f7fafc',
                  color: isDark ? '#fff' : '#000',
                  borderColor: isDark ? '#2d3748' : '#e2e8f0',
                }]}
                placeholder="输入账户名称"
                placeholderTextColor={isDark ? '#4a5568' : '#a0aec0'}
                value={accountName}
                onChangeText={setAccountName}
              />
            </View>
          </Card>

          {/* 私钥管理卡片 */}
          <Card containerStyle={[styles.card, { backgroundColor: isDark ? '#1a1a2e' : '#fff' }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="key" size={20} color="#8b5cf6" />
              <ThemedText style={styles.cardTitle}>私钥管理</ThemedText>
            </View>

            <View style={styles.importSection}>
              <View style={styles.privateKeyInputRow}>
                <ThemedText style={styles.label}>输入私钥</ThemedText>
                <TouchableOpacity
                  style={styles.diceButton}
                  onPress={handleGeneratePrivateKey}
                  disabled={isGenerating}
                >
                  <Ionicons
                    name={isGenerating ? "hourglass" : "dice"}
                    size={20}
                    color={isGenerating ? '#718096' : '#8b5cf6'}
                  />
                </TouchableOpacity>
              </View>
              <View style={[styles.textAreaContainer, { borderColor: isDark ? '#2d3748' : '#e2e8f0' }]}>
                <TextInput
                  style={[styles.textArea, {
                    backgroundColor: isDark ? '#0f0f23' : '#f7fafc',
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
          </Card>

          {/* 底部按钮 */}
          <View style={styles.bottomSection}>
            <TouchableOpacity
              style={[styles.createAccountButton, !generatedAddress && styles.disabledButton]}
              onPress={handleCreateAccount}
              disabled={!generatedAddress}
            >
              <LinearGradient
                colors={generatedAddress ? ['#8b5cf6', '#6b21a8'] : ['#4a5568', '#2d3748']}
                style={styles.createAccountButtonGradient}
              >
                <Ionicons
                  name={generatedAddress ? "checkmark-circle" : "close-circle"}
                  size={28}
                  color="white"
                />
                <Text style={styles.createAccountButtonText}>
                  {generatedAddress ? '创建账户' : '请先生成或输入私钥'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            {generatedAddress && (
              <Text style={[styles.bottomHint, { color: isDark ? '#718096' : '#a0aec0' }]}>
                点击上方按钮完成账户创建
              </Text>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1,
  },
  backButton: {
    marginRight: 16,
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  headerDecoration: {
    position: 'absolute',
    right: 20,
    bottom: -10,
    opacity: 0.3,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  card: {
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.1)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 10,
  },
  inputGroup: {
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
    color: '#8b5cf6',
  },
  input: {
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    fontWeight: '500',
  },
  inputHint: {
    fontSize: 12,
    marginTop: 6,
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
  importSection: {
    marginTop: 10,
  },
  privateKeyInputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  diceButton: {
    padding: 8,
    borderRadius: 8,
  },
  modeSelector: {
    flexDirection: 'row',
    marginBottom: 24,
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    borderRadius: 12,
    padding: 4,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    gap: 6,
  },
  activeModeButton: {
    backgroundColor: '#8b5cf6',
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  modeButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8b5cf6',
  },
  activeModeButtonText: {
    color: 'white',
  },
  generateSection: {
    alignItems: 'center',
  },
  generateButton: {
    width: '100%',
    marginBottom: 20,
  },
  generateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
  },
  generateButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  privateKeyDisplay: {
    width: '100%',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  privateKeyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 6,
  },
  privateKeyLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#8b5cf6',
  },
  privateKeyText: {
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    lineHeight: 20,
    wordBreak: 'break-all',
  },
  securityWarning: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 12,
    textAlign: 'center',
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
  bottomSection: {
    marginTop: 20,
    marginBottom: 40,
    alignItems: 'center',
  },
  createAccountButton: {
    width: '100%',
  },
  disabledButton: {
    opacity: 0.6,
  },
  createAccountButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: 16,
    gap: 10,
  },
  createAccountButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
  bottomHint: {
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
  },
});