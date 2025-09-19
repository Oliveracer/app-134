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
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useWallet } from '../contexts/WalletContext';
import { validateMnemonic, deriveAccountFromMnemonic, generateMnemonicWalletId, formatMnemonic } from '../utils/mnemonic';
import { isValidPrivateKey, getAddressFromPrivateKey, formatPrivateKey } from '../utils/walletUtils';
import { showToast } from '../utils/toast';

const { width, height } = Dimensions.get('window');

export default function ImportWalletScreen() {
  const router = useRouter();
  const { addMnemonicWallet, addAccount, accounts, setCurrentAddress, setWalletMode } = useWallet();

  const [step, setStep] = useState(1); // 1: 选择导入方式, 2: 输入助记词, 3: 输入私钥
  const [mnemonic, setMnemonic] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [walletName, setWalletName] = useState('导入的助记词钱包');
  const [accountName, setAccountName] = useState('导入的私钥钱包');
  const [isImporting, setIsImporting] = useState(false);

  // 生成默认账户名称
  const getDefaultAccountName = () => {
    const privateKeyAccounts = accounts.filter(acc => acc.type === 'privateKey');
    const count = privateKeyAccounts.length + 1;
    return `导入的私钥钱包${count}`;
  };

  const handleImportMethod = (method: 'mnemonic' | 'privateKey') => {
    if (method === 'mnemonic') {
      setStep(2);
    } else {
      setStep(3);
      setAccountName(getDefaultAccountName());
    }
  };

  const handleImportMnemonic = async () => {
    if (!mnemonic.trim()) {
      showToast('error', '请输入助记词');
      return;
    }

    if (!walletName.trim()) {
      showToast('error', '请输入钱包名称');
      return;
    }

    setIsImporting(true);

    try {
      // 验证助记词格式
      const formattedMnemonic = formatMnemonic(mnemonic.trim());
      if (!validateMnemonic(formattedMnemonic)) {
        showToast('error', '助记词格式无效');
        return;
      }

      // 生成钱包ID
      const walletId = generateMnemonicWalletId();

      // 派生第一个账户
      const firstAccount = deriveAccountFromMnemonic(formattedMnemonic, 0);

      // 检查地址是否已存在
      const existingAccount = accounts.find(acc => acc.address === firstAccount.address);
      if (existingAccount) {
        showToast('error', '该地址已存在，请使用其他助记词');
        return;
      }

      // 创建助记词钱包
      const mnemonicWallet = {
        id: walletId,
        mnemonic: formattedMnemonic,
        name: walletName.trim(),
        createdAt: Date.now(),
        derivedAccounts: [{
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
      await setCurrentAddress(firstAccount.address);
      await setWalletMode('internal');

      showToast('success', '助记词钱包导入成功');

      // 直接跳转到首页并显示备份提示弹窗
      setTimeout(() => {
        router.replace('/(tabs)/?showBackupPrompt=true');
      }, 500);

    } catch (error) {
      console.error('Import mnemonic wallet error:', error);
      showToast('error', '导入助记词钱包失败');
    } finally {
      setIsImporting(false);
    }
  };

  const handleImportPrivateKey = async () => {
    if (!privateKey.trim()) {
      showToast('error', '请输入私钥');
      return;
    }

    if (!accountName.trim()) {
      showToast('error', '请输入账户名称');
      return;
    }

    setIsImporting(true);

    try {
      // 验证私钥格式
      const formattedKey = formatPrivateKey(privateKey.trim());
      if (!isValidPrivateKey(formattedKey)) {
        showToast('error', '私钥格式无效');
        return;
      }

      // 获取地址
      const address = getAddressFromPrivateKey(formattedKey);

      // 检查地址是否已存在
      const existingAccount = accounts.find(acc => acc.address === address);
      if (existingAccount) {
        showToast('error', '该地址已存在，请使用其他私钥');
        return;
      }

      // 创建私钥账户
      await addAccount({
        type: 'privateKey',
        address,
        name: accountName.trim(),
        privateKey: formattedKey,
        createdAt: Date.now(),
      });

      await setCurrentAddress(address);
      await setWalletMode('internal');

      showToast('success', '私钥钱包导入成功');

      // 直接跳转到首页并显示备份提示弹窗
      setTimeout(() => {
        router.replace('/(tabs)/?showBackupPrompt=true');
      }, 500);

    } catch (error) {
      console.error('Import private key wallet error:', error);
      showToast('error', '导入私钥钱包失败');
    } finally {
      setIsImporting(false);
    }
  };

  const handleBack = () => {
    if (step === 1) {
      router.back();
    } else {
      setStep(1);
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
          {step === 1 ? '导入已有钱包' : step === 2 ? '输入助记词' : '输入私钥'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {step === 1 ? (
          <>
            {/* 第一步：选择导入方式 */}
            <View style={styles.stepContainer}>
              <View style={styles.iconContainer}>
                <Ionicons name="download" size={48} color="#4CAF50" />
              </View>

              <Text style={styles.stepTitle}>选择导入方式</Text>
              <Text style={styles.stepDescription}>
                请选择您要使用的导入方式
              </Text>

              {/* 导入方式选择 */}
              <View style={styles.methodContainer}>
                <TouchableOpacity
                  style={styles.methodButton}
                  onPress={() => handleImportMethod('mnemonic')}
                  activeOpacity={0.8}
                >
                  <View style={styles.methodIcon}>
                    <Ionicons name="key" size={24} color="#4CAF50" />
                  </View>
                  <Text style={styles.methodTitle}>助记词导入</Text>
                  <Text style={styles.methodDescription}>
                    使用12个单词的助记词恢复钱包
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.methodButton}
                  onPress={() => handleImportMethod('privateKey')}
                  activeOpacity={0.8}
                >
                  <View style={styles.methodIcon}>
                    <Ionicons name="lock-closed" size={24} color="#4CAF50" />
                  </View>
                  <Text style={styles.methodTitle}>私钥导入</Text>
                  <Text style={styles.methodDescription}>
                    使用64位十六进制私钥恢复钱包
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        ) : step === 2 ? (
          <>
            {/* 第二步：输入助记词 */}
            <View style={styles.stepContainer}>
              <View style={styles.iconContainer}>
                <Ionicons name="key" size={48} color="#4CAF50" />
              </View>

              <Text style={styles.stepTitle}>输入助记词</Text>
              <Text style={styles.stepDescription}>
                请输入您的12个助记词，用空格分隔
              </Text>

              {/* 钱包名称输入 */}
              <TextInput
                style={styles.nameInput}
                value={walletName}
                onChangeText={setWalletName}
                placeholder="输入钱包名称"
                placeholderTextColor="#999999"
              />

              <TextInput
                style={styles.mnemonicInput}
                value={mnemonic}
                onChangeText={setMnemonic}
                placeholder="请输入助记词，用空格分隔"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                autoCapitalize="none"
                autoCorrect={false}
              />

              <TouchableOpacity
                style={[styles.importButton, isImporting && styles.disabledButton]}
                onPress={handleImportMnemonic}
                disabled={isImporting}
                activeOpacity={0.8}
              >
                <Text style={styles.importButtonText}>
                  {isImporting ? '导入中...' : '导入钱包'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            {/* 第三步：输入私钥 */}
            <View style={styles.stepContainer}>
              <View style={styles.iconContainer}>
                <Ionicons name="lock-closed" size={48} color="#4CAF50" />
              </View>

              <Text style={styles.stepTitle}>输入私钥</Text>
              <Text style={styles.stepDescription}>
                请输入您的64位十六进制私钥
              </Text>

              {/* 账户名称输入 */}
              <TextInput
                style={styles.nameInput}
                value={accountName}
                onChangeText={setAccountName}
                placeholder="输入账户名称"
                placeholderTextColor="#999999"
              />

              <TextInput
                style={styles.privateKeyInput}
                value={privateKey}
                onChangeText={setPrivateKey}
                placeholder="请输入私钥"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                autoCapitalize="none"
                autoCorrect={false}
              />

              <TouchableOpacity
                style={[styles.importButton, isImporting && styles.disabledButton]}
                onPress={handleImportPrivateKey}
                disabled={isImporting}
                activeOpacity={0.8}
              >
                <Text style={styles.importButtonText}>
                  {isImporting ? '导入中...' : '导入钱包'}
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
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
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
    marginBottom: 32,
  },
  methodContainer: {
    width: '100%',
  },
  methodButton: {
    backgroundColor: '#F8F8F8',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  methodIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E8F5E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  methodTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  methodDescription: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 20,
  },
  nameInput: {
    width: '100%',
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginBottom: 16,
  },
  mnemonicInput: {
    width: '100%',
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginBottom: 32,
    minHeight: 100,
  },
  privateKeyInput: {
    width: '100%',
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginBottom: 32,
    minHeight: 80,
  },
  importButton: {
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
  disabledButton: {
    opacity: 0.6,
  },
  importButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
