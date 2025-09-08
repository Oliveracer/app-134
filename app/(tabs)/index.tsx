import { StyleSheet, ScrollView, View, Alert, Modal, TextInput, TouchableOpacity, Animated, Platform, RefreshControl, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ToastManager } from '../../utils/toast';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Card } from 'react-native-elements';
import { CustomButton, PrimaryButton, SecondaryButton, SuccessButton } from '@/components/CustomButton';
import { ThemedText } from '@/components/ThemedText';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedView } from '@/components/ThemedView';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { TransactionHistory } from '@/components/TransactionHistory';
import SciFiAnimatedTitle from '@/components/SciFiAnimatedTitle';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useWallet } from '@/contexts/WalletContext';
import { usePaymentPassword } from '../../contexts/PaymentPasswordContext';
import { useRouter, useGlobalSearchParams } from 'expo-router';
import { CHAINS, DEFAULT_TOKENS, TokenInfo } from '../../constants/rpc';
import { getNativeBalance, getTokenBalance, getTokenInfo, generateTransferData, sendNativeTransaction, sendTokenTransaction, calculateMaxNativeAmount, getGasPrice } from '../../utils/blockchain';
import { calculateCnyValue } from '../../utils/currencyConverter';
import { formatBalanceDisplay, formatBalancePrecise, getBalanceUnitDescription } from '../../utils/format';
import { getTokenImageSmart, getChainImage } from '../../utils/imageUtils';
import { Image } from 'expo-image';
import { PAGE_TITLES, TITLE_HEIGHT_CONFIG } from '@/constants/Titles';
import AccountsModal from '@/components/AccountsModal';
import CreateAccountModal from '@/components/CreateAccountModal';
import CreateMnemonicModal from '@/components/CreateMnemonicModal';
import PaymentPasswordModal from '../../components/PaymentPasswordModal';
import PaymentPasswordVerifyModal from '../../components/PaymentPasswordVerifyModal';
import QRCode from 'react-native-qrcode-svg';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { getCardStyle, getTextStyle, getButtonStyle, getMonospaceFont, getScrollViewProps } from '@/utils/platformStyles';
import { useAndroidFadeIn, useAndroidRefreshAnimation } from '@/utils/androidAnimations';
import { ActivityBanner } from '@/components/ActivityBanner';
import { ACTIVITY_BANNERS } from '@/constants/banners';
import { getCryptoPrices, formatCNYPrice, calculateTokenValueCNY, type CryptoPrice } from '@/utils/cryptoPrice';
import { Invitation, shouldShowInvitation, shouldShowInvitationForAddress } from '@/components/Invitation';
import { Asset } from 'expo-asset';
import * as Sharing from 'expo-sharing';
// 使用全局钱包地址，不再硬编码
const STORAGE_KEY = 'imported_tokens';

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { walletConnected, setWalletConnected, walletMode, setWalletMode, currentAddress, getAccount, removeAccount, removeMnemonicWallet } = useWallet();
  const { isPasswordSet, isPasswordVerified, resetPasswordVerification } = usePaymentPassword();
  const routerNav = useRouter();
  const searchParams = useGlobalSearchParams();
  const [showInvitation, setShowInvitation] = useState(false);
  // 钱包是否可用（硬件钱包已连接 或 使用内部钱包）
  const isWalletAvailable = walletConnected || walletMode === 'internal';
  const [selectedChain, setSelectedChain] = useState('life');
  const [tokens, setTokens] = useState<Record<string, TokenInfo[]>>({});
  const [tokenCnyValues, setTokenCnyValues] = useState<Record<string, string>>({});
  const [cryptoPrices, setCryptoPrices] = useState<Record<string, CryptoPrice>>({});
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [contractAddress, setContractAddress] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [selectedToken, setSelectedToken] = useState<TokenInfo | null>(null);
  const [transactionData, setTransactionData] = useState<any>(null);
  const [txModalVisible, setTxModalVisible] = useState(false);
  const [importedTokenInfo, setImportedTokenInfo] = useState<TokenInfo | null>(null);
  const [loadingTokenInfo, setLoadingTokenInfo] = useState(false);
  const [customTokens, setCustomTokens] = useState<Record<string, TokenInfo[]>>({});
  const [hardwareWalletModalVisible, setHardwareWalletModalVisible] = useState(false);
  const [walletTypeModalVisible, setWalletTypeModalVisible] = useState(false);
  const [accountsModalVisible, setAccountsModalVisible] = useState(false);
  const [createAccountModalVisible, setCreateAccountModalVisible] = useState(false);
  const [createMnemonicModalVisible, setCreateMnemonicModalVisible] = useState(false);
  const [qrCodeModalVisible, setQrCodeModalVisible] = useState(false);
  const [scannerModalVisible, setScannerModalVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  // 支付密码相关弹窗
  const [paymentPasswordSetupModalVisible, setPaymentPasswordSetupModalVisible] = useState(false);
  // 手动邀请码弹框状态
  const [manualInvitationVisible, setManualInvitationVisible] = useState(false);

  const [invitationLoading, setInvitationLoading] = useState(false);
  // 数字滚动动画相关
  const [displayValue, setDisplayValue] = useState(0);
  const [targetValue, setTargetValue] = useState(0);
  const animationRef = useRef<NodeJS.Timeout | null>(null);
  const [paymentPasswordVerifyModalVisible, setPaymentPasswordVerifyModalVisible] = useState(false);
  const [pendingPasswordOperation, setPendingPasswordOperation] = useState<{
    operation: 'exportPrivateKey' | 'exportMnemonic' | 'deleteAccount' | 'deleteWallet' | 'transfer';
    data: any;
  } | null>(null);

  // 更多菜单弹窗
  const [moreMenuVisible, setMoreMenuVisible] = useState(false);

  // 监听密码设置弹窗状态变化
  useEffect(() => {
  }, [paymentPasswordSetupModalVisible]);
  // 连接动画状态
  const [connectingWallet, setConnectingWallet] = useState<'hardware' | 'internal' | null>(null);
  const hardwareAnimValue = useRef(new Animated.Value(0)).current;
  const internalAnimValue = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const rotateAnimationRef = useRef<Animated.CompositeAnimation | null>(null);
  // 移除未使用的 refreshing 状态（已被 manualRefreshing 替代）
  const [importing, setImporting] = useState(false);
  // 余额加载状态管理
  const [loadingBalances, setLoadingBalances] = useState(true); // 初始状态设为true
  const [balancesLoaded, setBalancesLoaded] = useState(false); // 新增：标记余额是否已加载过
  const [generatingTx, setGeneratingTx] = useState(false);
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const isInitialLoad = useRef(true);
  const isMounted = useRef(true);
  const transactionHistoryRef = useRef<any>(null);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const animationTimeoutsRef = useRef<NodeJS.Timeout[]>([]);

  // 动画值
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.9)).current;
  const scrollY = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateX = useRef(new Animated.Value(-30)).current;

  // 内容过渡动画
  const balanceOpacity = useRef(new Animated.Value(0)).current;
  const tokenListOpacity = useRef(new Animated.Value(0)).current;
  const balanceTranslateY = useRef(new Animated.Value(10)).current;
  const tokenListTranslateY = useRef(new Animated.Value(15)).current;

  // 弹窗动画控制
  const showModalAnimation = useCallback(() => {
    modalOpacity.setValue(0);
    modalScale.setValue(0.9);
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 1,
        duration: 150, // 非常快的背景出现
        useNativeDriver: true,
      }),
      Animated.spring(modalScale, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const hideModalAnimation = useCallback((callback?: () => void) => {
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 0,
        duration: 100, // 快速消失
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
  }, []);

  // 内容过渡动画控制
  const animateContentIn = useCallback(() => {
    Animated.parallel([
      Animated.timing(balanceOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(balanceTranslateY, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const animateTokenListIn = useCallback(() => {
    Animated.parallel([
      Animated.timing(tokenListOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(tokenListTranslateY, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const resetContentAnimation = useCallback(() => {
    balanceOpacity.setValue(0);
    balanceTranslateY.setValue(10);
    tokenListOpacity.setValue(0);
    tokenListTranslateY.setValue(15);
  }, []);

  // 从本地存储加载自定义代币
  const loadCustomTokens = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsedTokens = JSON.parse(stored);
        setCustomTokens(parsedTokens);
      }
    } catch (error) {
      console.error('加载自定义代币失败:', error);
    }
  }, []);

  // 保存自定义代币到本地存储
  const saveCustomTokens = async (tokens: Record<string, TokenInfo[]>) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
    } catch (error) {
      console.error('保存自定义代币失败:', error);
    }
  };

  // 合并默认代币和自定义代币
  const getAllTokensForChain = useCallback((chainKey: string): TokenInfo[] => {
    const defaultTokens = DEFAULT_TOKENS[chainKey] || [];
    const customTokensForChain = customTokens[chainKey] || [];
    return [...defaultTokens, ...customTokensForChain];
  }, [customTokens]);


  // 获取代币信息
  const fetchTokenInfo = async () => {
    if (!contractAddress || loadingTokenInfo) return;

    setLoadingTokenInfo(true);
    setImportedTokenInfo(null);

    try {
      const tokenInfo = await getTokenInfo(selectedChain, contractAddress);
      if (tokenInfo) {
        setImportedTokenInfo(tokenInfo);
      } else {
        Alert.alert('获取代币信息失败', '请检查合约地址是否正确，或者该代币在当前网络上不存在', [
          { text: '重新输入', style: 'default' }
        ]);
      }
    } catch {
      Alert.alert('网络错误', '获取代币信息时发生网络错误，请检查网络连接', [
        { text: '重试', style: 'default' }
      ]);
    } finally {
      setLoadingTokenInfo(false);
    }
  };

  // 确认导入代币
  const confirmImportToken = async () => {
    if (!importedTokenInfo || importing) return;

    setImporting(true);
    try {
      // 检查代币是否已存在
      const allTokensForChain = getAllTokensForChain(selectedChain);
      const tokenExists = allTokensForChain.some(token =>
        token.address.toLowerCase() === importedTokenInfo.address.toLowerCase()
      );

      if (tokenExists) {
        // 使用动画关闭弹窗
        hideModalAnimation(() => {
          setContractAddress('');
          setImportedTokenInfo(null);
          setImportModalVisible(false);
        });

        // 显示Toast提示
        ToastManager.info({
          title: '⚠️ 代币已存在',
          message: `${importedTokenInfo.name} (${importedTokenInfo.symbol}) 已在 ${CHAINS[selectedChain].name} 中`,
          duration: 3000,
        });
        return;
      }

      // 更新自定义代币列表
      const updatedCustomTokens = { ...customTokens };
      if (!updatedCustomTokens[selectedChain]) {
        updatedCustomTokens[selectedChain] = [];
      }
      updatedCustomTokens[selectedChain].push(importedTokenInfo);

      // 保存到本地存储
      await saveCustomTokens(updatedCustomTokens);
      setCustomTokens(updatedCustomTokens);

      // 获取余额并更新代币列表
      const balance = await getTokenBalance(selectedChain, importedTokenInfo.address, currentAddress, importedTokenInfo.decimals);

      setTokens(prev => ({
        ...prev,
        [selectedChain]: [
          ...prev[selectedChain],
          { ...importedTokenInfo, balance }
        ]
      }));

      // 使用动画关闭弹窗
      hideModalAnimation(() => {
        setContractAddress('');
        setImportedTokenInfo(null);
        setImportModalVisible(false);
      });

      // 显示成功Toast
      ToastManager.success({
        title: '✅ 代币导入成功',
        message: `${importedTokenInfo.name} (${importedTokenInfo.symbol}) 已添加到 ${CHAINS[selectedChain].name}`,
        duration: 4000,
      });
    } catch {
      ToastManager.error({
        title: '❌ 导入失败',
        message: '无法导入代币，请检查网络连接或稍后重试',
        duration: 4000,
      });
    } finally {
      setImporting(false);
    }
  };

  // 分享设置相关状态
  const [shareSettingsVisible, setShareSettingsVisible] = useState(false);
  const [shareUrl, setShareUrl] = useState('https://life.voto/apk/life.apk');
  const [shareMessage, setShareMessage] = useState('LifeChain下载链接，请复制到浏览器下载！');
  const [shareTitle, setShareTitle] = useState('分享链接');
  const [shareTypeModalVisible, setShareTypeModalVisible] = useState(false);

  // 分享功能
  const handleShare = async () => {
    try {
      const result = await Share.share({
        message: `${shareMessage}\n\n${shareUrl}`,
        url: shareUrl,
        title: shareTitle
      });

      if (result.action === Share.sharedAction) {
        // 显示分享成功后的选择弹窗
        Alert.alert(
          '分享成功',
          '您想要做什么？',
          [
            {
              text: '留在当前应用',
              style: 'default',
              onPress: () => {
                ToastManager.success({
                  title: '✅ 分享成功',
                  message: '链接已成功分享',
                  duration: 2000,
                });
              }
            },
            {
              text: '返回应用',
              style: 'default',
              onPress: () => {
                // 这里可以添加返回应用的逻辑
                ToastManager.success({
                  title: '✅ 分享成功',
                  message: '已返回应用',
                  duration: 2000,
                });
              }
            }
          ],
          { cancelable: true }
        );
      }
    } catch (error) {
      ToastManager.error({
        title: '❌ 分享失败',
        message: '无法分享链接，请稍后重试',
        duration: 3000,
      });
    }
  };

  // 海报分享功能
  const handlePosterShare = async () => {
    try {
      // 检查 Sharing 是否可用
      const isAvailable = await Sharing.isAvailableAsync();

      if (!isAvailable) {
        ToastManager.error({
          title: '❌ 分享失败',
          message: '您的设备不支持分享功能',
          duration: 3000,
        });
        return;
      }

      // 检查 Asset 是否可用
      if (!Asset) {
        ToastManager.error({
          title: '❌ 分享失败',
          message: '资源加载失败，请稍后重试',
          duration: 3000,
        });
        return;
      }

      // 使用 Asset.fromModule 来获取正确的文件路径
      const asset = Asset.fromModule(require('../../assets/images/poster02.png'));

      // 确保资源已下载
      if (!asset.downloaded) {
        await asset.downloadAsync();
      }

      // 检查本地 URI 是否可用
      const localUri = asset.localUri || asset.uri;
      if (!localUri) {
        ToastManager.error({
          title: '❌ 分享失败',
          message: '图片资源路径无效',
          duration: 3000,
        });
        return;
      }

      // 分享图片
      const result = await Sharing.shareAsync(localUri, {
        mimeType: 'image/png',
        dialogTitle: shareTitle,
        UTI: 'public.png'
      });

      // 显示分享成功后的选择弹窗
      Alert.alert(
        '分享成功',
        '您想要做什么？',
        [
          {
            text: '留在当前应用',
            style: 'default',
            onPress: () => {
              ToastManager.success({
                title: '✅ 分享成功',
                message: '海报已成功分享',
                duration: 2000,
              });
            }
          },
          {
            text: '返回应用',
            style: 'default',
            onPress: () => {
              ToastManager.success({
                title: '✅ 分享成功',
                message: '已返回应用',
                duration: 2000,
              });
            }
          }
        ],
        { cancelable: true }
      );
    } catch (error) {
      console.log('海报分享错误:', error);

      // 根据错误类型提供更具体的错误信息
      let errorMessage = '无法分享海报，请稍后重试';
      if (error instanceof Error && error.message) {
        if (error.message.includes('permission')) {
          errorMessage = '缺少必要权限，请在设置中允许应用访问存储';
        } else if (error.message.includes('not found')) {
          errorMessage = '图片文件未找到，请检查资源文件';
        } else if (error.message.includes('network')) {
          errorMessage = '网络连接失败，请检查网络设置';
        }
      }

      ToastManager.error({
        title: '❌ 分享失败',
        message: errorMessage,
        duration: 3000,
      });
    }
  };

  // 打开分享设置
  const openShareSettings = () => {
    setShareSettingsVisible(true);
  };

  // 保存分享设置
  const saveShareSettings = async () => {
    try {
      await AsyncStorage.setItem('shareSettings', JSON.stringify({
        url: shareUrl,
        message: shareMessage,
        title: shareTitle
      }));

      setShareSettingsVisible(false);
      ToastManager.success({
        title: '✅ 设置已保存',
        message: '分享设置已更新',
        duration: 2000,
      });
    } catch (error) {
      ToastManager.error({
        title: '❌ 保存失败',
        message: '无法保存设置，请稍后重试',
        duration: 3000,
      });
    }
  };

  // 加载分享设置
  const loadShareSettings = async () => {
    try {
      const settings = await AsyncStorage.getItem('shareSettings');
      if (settings) {
        const parsedSettings = JSON.parse(settings);
        setShareUrl(parsedSettings.url || 'https://www.baidu.com');
        setShareMessage(parsedSettings.message || '分享一个有趣的链接给您！');
        setShareTitle(parsedSettings.title || '分享链接');
      }
    } catch (error) {
      console.log('加载分享设置失败:', error);
    }
  };

  // 组件加载时读取分享设置
  useEffect(() => {
    loadShareSettings();
  }, []);

  // 支付密码验证成功后的回调
  const handlePasswordVerified = async () => {
    // 检查是否有待处理的账户操作
    if (pendingPasswordOperation) {
      const { operation, data } = pendingPasswordOperation;

      try {
        switch (operation) {
          case 'exportPrivateKey':
            // 导出私钥
            await Clipboard.setStringAsync(data.privateKey);
            ToastManager.success({
              title: '私钥已复制',
              message: '请妥善保管您的私钥',
            });
            break;

          case 'exportMnemonic':
            // 导出助记词
            await Clipboard.setStringAsync(data.mnemonic);
            ToastManager.success({
              title: '助记词已复制',
              message: '请妥善保管您的助记词',
            });
            break;

          case 'deleteAccount':
            // 删除账户
            await removeAccount(data.address);
            ToastManager.success({
              title: '删除成功',
              message: '账户已删除',
            });
            break;

          case 'deleteWallet':
            // 删除钱包
            await removeMnemonicWallet(data.id);
            ToastManager.success({
              title: '删除成功',
              message: `钱包 "${data.name}" 已删除`,
            });
            break;

          case 'transfer':
            // 执行转账
            // 恢复转账数据到状态中
            setSelectedToken(data.selectedToken);
            setTransferAmount(data.transferAmount);
            setRecipientAddress(data.recipientAddress);
            setSelectedChain(data.selectedChain);
            // walletMode已经在全局状态中

            // 执行转账逻辑
            executeTransferWithData(data);
            // 清除待处理操作
            setPendingPasswordOperation(null);
            return; // 不需要重新打开账户管理弹窗
        }

        // 操作完成后，重新打开账户管理弹窗（仅对账户管理操作）
        setTimeout(() => {
          setAccountsModalVisible(true);
        }, 100);
      } catch (error) {
        ToastManager.error({
          title: '操作失败',
          message: error instanceof Error ? error.message : '未知错误',
        });
        // 失败时也重新打开账户管理弹窗
        setTimeout(() => {
          setAccountsModalVisible(true);
        }, 100);
      }

      // 清除待处理操作
      setPendingPasswordOperation(null);
    } else {
      // 没有待处理的账户操作，执行转账
      handleTransfer();
    }
  };

  // 执行转账逻辑（带数据参数）
  const executeTransferWithData = async (transferData: {
    selectedToken: any;
    transferAmount: string;
    recipientAddress: string;
    selectedChain: string;
    walletMode: string;
  }) => {
    if (generatingTx) return;

    const { selectedToken, transferAmount, recipientAddress, selectedChain, walletMode } = transferData;

    // 区分内部钱包和硬件钱包
    if (walletMode === 'internal') {
      // 内部钱包：先进行gas检查
      const isNativeToken = selectedToken?.address === '0x0000000000000000000000000000000000000000';

      try {
        // 检查gas费用
        const gasPrice = await getGasPrice(selectedChain);
        const gasLimit = isNativeToken ? 21000 : 70000; // 主币21000，代币70000
        const gasCostInWei = BigInt(gasPrice) * BigInt(gasLimit);
        const gasCostInEth = Number(gasCostInWei) / Math.pow(10, CHAINS[selectedChain].decimals);

        if (isNativeToken) {
          // 主币转账：检查余额是否足够（转账金额 + gas费）
          const nativeBalance = await getNativeBalance(selectedChain, currentAddress);
          const totalCost = parseFloat(transferAmount) + gasCostInEth;

          if (parseFloat(nativeBalance) < totalCost) {
            Alert.alert('余额不足',
              `当前余额: ${nativeBalance} ${CHAINS[selectedChain].symbol}\n` +
              `转账金额: ${transferAmount} ${CHAINS[selectedChain].symbol}\n` +
              `Gas费用: ${gasCostInEth.toFixed(6)} ${CHAINS[selectedChain].symbol}\n` +
              `所需总额: ${totalCost.toFixed(6)} ${CHAINS[selectedChain].symbol}`,
              [{ text: '确定', style: 'default' }]
            );
            return;
          }
        } else {
          // 代币转账：检查主币余额是否足够支付gas
          const nativeBalance = await getNativeBalance(selectedChain, currentAddress);

          if (parseFloat(nativeBalance) < gasCostInEth) {
            Alert.alert('Gas费不足',
              `转账代币需要 ${CHAINS[selectedChain].symbol} 作为gas费\n` +
              `当前 ${CHAINS[selectedChain].symbol} 余额: ${nativeBalance}\n` +
              `所需gas费: ${gasCostInEth.toFixed(6)} ${CHAINS[selectedChain].symbol}`,
              [{ text: '确定', style: 'default' }]
            );
            return;
          }
        }

        // 显示确认弹窗，包含gas费信息
        Alert.alert(
          '确认交易',
          `发送: ${transferAmount} ${selectedToken.symbol}\n` +
          `到: ${formatAddress(recipientAddress)}\n` +
          `网络: ${CHAINS[selectedChain].symbol}\n` +
          `预估Gas费: ${gasCostInEth.toFixed(6)} ${CHAINS[selectedChain].symbol}\n\n` +
          '请确认交易信息无误',
          [
            { text: '取消', style: 'cancel' },
            {
              text: '确认发送',
              style: 'default',
              onPress: async () => {
                setGeneratingTx(true);
                setTransferModalVisible(false);

                try {
                  // 获取私钥
                  const account = getAccount(currentAddress);
                  if (!account?.privateKey) {
                    throw new Error('找不到账户私钥');
                  }

                  // 显示发送中提示
                  ToastManager.info({
                    title: '交易发送中...',
                    message: '请稍候，正在广播交易',
                    duration: 5000,
                  });

                  let receipt;

                  if (isNativeToken) {
                    // 发送主币交易
                    receipt = await sendNativeTransaction(
                      selectedChain,
                      account.privateKey,
                      recipientAddress,
                      transferAmount
                    );
                  } else {
                    // 发送代币交易
                    receipt = await sendTokenTransaction(
                      selectedChain,
                      account.privateKey,
                      selectedToken!.address,
                      recipientAddress,
                      transferAmount,
                      selectedToken!.decimals
                    );
                  }

                  // 交易成功
                  ToastManager.success({
                    title: '✅ 交易成功',
                    message: `交易哈希: ${receipt.hash.slice(0, 10)}...${receipt.hash.slice(-8)}`,
                    duration: 5000,
                  });

                  // 清空表单
                  setTransferAmount('');
                  setRecipientAddress('');
                  setSelectedToken(null);

                  // 重置密码验证状态，下次转账需要重新验证
                  resetPasswordVerification();

                  // 刷新余额
                  const refreshTimeout = setTimeout(() => {
                    if (isMounted.current) {
                      handleManualRefresh();
                    }
                  }, 2000);
                  animationTimeoutsRef.current.push(refreshTimeout);

                } catch (error) {
                  console.error('发送交易失败:', error);
                  ToastManager.error({
                    title: '❌ 交易失败',
                    message: error instanceof Error ? error.message : '未知错误',
                    duration: 5000,
                  });
                } finally {
                  setGeneratingTx(false);
                }
              }
            }
          ]
        );
      } catch (error) {
        console.error('Gas检查失败:', error);
        Alert.alert('错误', '无法获取gas费用信息，请稍后重试', [
          { text: '确定', style: 'default' }
        ]);
      }
    } else {
      // 硬件钱包：生成交易数据供签名
      setGeneratingTx(true);
      try {
        console.log('Generating transaction data:', {
          selectedChain,
          currentAddress,
          recipientAddress,
          transferAmount,
          tokenAddress: selectedToken?.address
        });

        const txData = await generateTransferData(
          selectedChain,
          currentAddress,
          recipientAddress,
          transferAmount,
          selectedToken?.address === '0x0000000000000000000000000000000000000000' ? undefined : selectedToken?.address,
          selectedToken?.decimals
        );

        console.log('Transaction data generated successfully:', txData);

        if (!txData) {
          throw new Error('交易数据生成为空');
        }

        setTransactionData(txData);
        setTransferModalVisible(false);
        setTxModalVisible(true);

        // 清空输入
        setTransferAmount('');
        setRecipientAddress('');
        setSelectedToken(null);

      } catch (error) {
        console.error('生成交易数据失败:', error);
        Alert.alert('生成失败', `无法生成交易签名数据\n错误详情: ${error instanceof Error ? error.message : '未知错误'}\n\n请检查:\n• 网络连接是否正常\n• 输入信息是否正确\n• 代币合约是否有效`, [
          { text: '重试', style: 'default' }
        ]);
      } finally {
        setGeneratingTx(false);
      }
    }
  };

  // 处理MAX按钮点击
  const handleMaxAmount = async () => {
    if (!selectedToken) {
      ToastManager.error({ title: '请先选择代币' });
      return;
    }

    try {
      const isNativeToken = selectedToken.address === '0x0000000000000000000000000000000000000000';

      if (isNativeToken) {
        // 主币：计算最大可转账金额（扣除gas费）
        const maxAmount = await calculateMaxNativeAmount(selectedChain, currentAddress);

        if (parseFloat(maxAmount) <= 0) {
          ToastManager.error({
            title: '余额不足',
            message: '当前余额不足以支付gas费'
          });
          setTransferAmount('0');
        } else {
          setTransferAmount(maxAmount);
          ToastManager.info({
            title: '已设置最大金额',
            message: `已预留gas费用`
          });
        }
      } else {
        // 代币：直接使用全部余额（但需要检查主币gas是否充足）
        const tokenBalance = await getTokenBalance(
          selectedChain,
          selectedToken.address,
          currentAddress,
          selectedToken.decimals
        );

        // 检查主币余额是否足够支付gas
        const nativeBalance = await getNativeBalance(selectedChain, currentAddress);
        const gasPrice = await getGasPrice(selectedChain);
        const gasLimit = 70000; // ERC20转账的gas限制
        const gasCostInWei = BigInt(gasPrice) * BigInt(gasLimit);
        const gasCostInEth = Number(gasCostInWei) / Math.pow(10, CHAINS[selectedChain].decimals);

        if (parseFloat(nativeBalance) < gasCostInEth) {
          ToastManager.error({
            title: 'Gas费不足',
            message: `需要至少 ${gasCostInEth.toFixed(6)} ${CHAINS[selectedChain].symbol} 作为gas费`
          });
          return;
        }

        setTransferAmount(tokenBalance);
        ToastManager.info({
          title: '已设置最大金额',
          message: `将转账所有 ${selectedToken.symbol}`
        });
      }
    } catch (error) {
      console.error('获取最大金额失败:', error);
      ToastManager.error({ title: '获取最大金额失败' });
    }
  };



  const handleTransfer = async () => {
    if (generatingTx) return;

    // 强制检查支付密码状态
    console.log('=== 转账开始 ===');
    console.log('当前支付密码状态:', { isPasswordSet, isPasswordVerified });
    console.log('usePaymentPassword hook 状态:', { isPasswordSet, isPasswordVerified });

    // 验证输入数据
    if (!selectedToken) {
      Alert.alert('选择代币', '请先选择要转账的代币', [
        { text: '确定', style: 'default' }
      ]);
      return;
    }

    if (!transferAmount || parseFloat(transferAmount) <= 0) {
      Alert.alert('输入金额', '请输入有效的转账金额', [
        { text: '确定', style: 'default' }
      ]);
      return;
    }

    if (!recipientAddress) {
      Alert.alert('输入地址', '请输入接收方地址', [
        { text: '确定', style: 'default' }
      ]);
      return;
    }

    if (recipientAddress.length !== 42 || !recipientAddress.startsWith('0x')) {
      Alert.alert('地址格式错误', '请输入有效的以太坊地址格式 (0x开头，42位)', [
        { text: '重新输入', style: 'default' }
      ]);
      return;
    }

    // 检查支付密码是否已设置
    if (!isPasswordSet) {
      console.log('检测到未设置密码，准备显示Alert');
      Alert.alert(
        '请先设置支付密码',
        '为了保障您的资金安全，请先设置支付密码',
        [
          { text: '取消', style: 'cancel' },
          {
            text: '设置密码',
            style: 'default',
            onPress: () => {
              console.log('用户点击了设置密码按钮');
              // 延迟显示 Modal，确保 Alert 已经关闭
              setTimeout(() => {
                console.log('延迟后设置 Modal visible');
                setPaymentPasswordSetupModalVisible(true);
              }, 100);
            }
          }
        ]
      );
      return;
    }

    // 检查支付密码是否已验证（如果未验证，显示验证弹窗）
    if (!isPasswordVerified) {
      // 保存待处理的转账数据
      setPendingPasswordOperation({
        operation: 'transfer',
        data: {
          selectedToken,
          transferAmount,
          recipientAddress,
          selectedChain,
          walletMode
        }
      });
      // 关闭转账弹窗
      setTransferModalVisible(false);
      // 延迟显示密码验证弹窗，确保动画流畅
      setTimeout(() => {
        setPaymentPasswordVerifyModalVisible(true);
      }, 300);
      return;
    }

    // 区分内部钱包和硬件钱包
    if (walletMode === 'internal') {
      // 内部钱包：先进行gas检查
      const isNativeToken = selectedToken.address === '0x0000000000000000000000000000000000000000';

      try {
        // 检查gas费用
        const gasPrice = await getGasPrice(selectedChain);
        const gasLimit = isNativeToken ? 21000 : 70000; // 主币21000，代币70000
        const gasCostInWei = BigInt(gasPrice) * BigInt(gasLimit);
        const gasCostInEth = Number(gasCostInWei) / Math.pow(10, CHAINS[selectedChain].decimals);

        if (isNativeToken) {
          // 主币转账：检查余额是否足够（转账金额 + gas费）
          const nativeBalance = await getNativeBalance(selectedChain, currentAddress);
          const totalCost = parseFloat(transferAmount) + gasCostInEth;

          if (parseFloat(nativeBalance) < totalCost) {
            Alert.alert('余额不足',
              `当前余额: ${nativeBalance} ${CHAINS[selectedChain].symbol}\n` +
              `转账金额: ${transferAmount} ${CHAINS[selectedChain].symbol}\n` +
              `Gas费用: ${gasCostInEth.toFixed(6)} ${CHAINS[selectedChain].symbol}\n` +
              `所需总额: ${totalCost.toFixed(6)} ${CHAINS[selectedChain].symbol}`,
              [{ text: '确定', style: 'default' }]
            );
            return;
          }
        } else {
          // 代币转账：检查主币余额是否足够支付gas
          const nativeBalance = await getNativeBalance(selectedChain, currentAddress);

          if (parseFloat(nativeBalance) < gasCostInEth) {
            Alert.alert('Gas费不足',
              `转账代币需要 ${CHAINS[selectedChain].symbol} 作为gas费\n` +
              `当前 ${CHAINS[selectedChain].symbol} 余额: ${nativeBalance}\n` +
              `所需gas费: ${gasCostInEth.toFixed(6)} ${CHAINS[selectedChain].symbol}`,
              [{ text: '确定', style: 'default' }]
            );
            return;
          }
        }

        // 显示确认弹窗，包含gas费信息
        Alert.alert(
          '确认交易',
          `发送: ${transferAmount} ${selectedToken.symbol}\n` +
          `到: ${formatAddress(recipientAddress)}\n` +
          `网络: ${CHAINS[selectedChain].symbol}\n` +
          `预估Gas费: ${gasCostInEth.toFixed(6)} ${CHAINS[selectedChain].symbol}\n\n` +
          '请确认交易信息无误',
          [
            { text: '取消', style: 'cancel' },
            {
              text: '确认发送',
              style: 'default',
              onPress: async () => {
                setGeneratingTx(true);
                setTransferModalVisible(false);

                try {
                  // 获取私钥
                  const account = getAccount(currentAddress);
                  if (!account?.privateKey) {
                    throw new Error('找不到账户私钥');
                  }

                  // 显示发送中提示
                  ToastManager.info({
                    title: '交易发送中...',
                    message: '请稍候，正在广播交易',
                    duration: 5000,
                  });

                  let receipt;

                  if (isNativeToken) {
                    // 发送主币交易
                    receipt = await sendNativeTransaction(
                      selectedChain,
                      account.privateKey,
                      recipientAddress,
                      transferAmount
                    );
                  } else {
                    // 发送代币交易
                    receipt = await sendTokenTransaction(
                      selectedChain,
                      account.privateKey,
                      selectedToken.address,
                      recipientAddress,
                      transferAmount,
                      selectedToken.decimals
                    );
                  }

                  // 交易成功
                  ToastManager.success({
                    title: '✅ 交易成功',
                    message: `交易哈希: ${receipt.hash.slice(0, 10)}...${receipt.hash.slice(-8)}`,
                    duration: 5000,
                  });

                  // 清空表单
                  setTransferAmount('');
                  setRecipientAddress('');
                  setSelectedToken(null);

                  // 重置密码验证状态，下次转账需要重新验证
                  resetPasswordVerification();

                  // 刷新余额
                  const refreshTimeout = setTimeout(() => {
                    if (isMounted.current) {
                      handleManualRefresh();
                    }
                  }, 2000);
                  animationTimeoutsRef.current.push(refreshTimeout);

                } catch (error) {
                  console.error('发送交易失败:', error);
                  ToastManager.error({
                    title: '❌ 交易失败',
                    message: error instanceof Error ? error.message : '未知错误',
                    duration: 5000,
                  });
                } finally {
                  setGeneratingTx(false);
                }
              }
            }
          ]
        );
      } catch (error) {
        console.error('Gas检查失败:', error);
        Alert.alert('错误', '无法获取gas费用信息，请稍后重试', [
          { text: '确定', style: 'default' }
        ]);
      }
    } else {
      // 硬件钱包：生成交易数据供签名
      setGeneratingTx(true);
      try {
        console.log('Generating transaction data:', {
          selectedChain,
          currentAddress,
          recipientAddress,
          transferAmount,
          tokenAddress: selectedToken.address
        });

        const txData = await generateTransferData(
          selectedChain,
          currentAddress,
          recipientAddress,
          transferAmount,
          selectedToken.address === '0x0000000000000000000000000000000000000000' ? undefined : selectedToken.address,
          selectedToken.decimals
        );

        console.log('Transaction data generated successfully:', txData);

        if (!txData) {
          throw new Error('交易数据生成为空');
        }

        setTransactionData(txData);
        setTransferModalVisible(false);
        setTxModalVisible(true);

        // 清空输入
        setTransferAmount('');
        setRecipientAddress('');
        setSelectedToken(null);

      } catch (error) {
        console.error('生成交易数据失败:', error);
        Alert.alert('生成失败', `无法生成交易签名数据\n错误详情: ${error instanceof Error ? error.message : '未知错误'}\n\n请检查:\n• 网络连接是否正常\n• 输入信息是否正确\n• 代币合约是否有效`, [
          { text: '重试', style: 'default' }
        ]);
      } finally {
        setGeneratingTx(false);
      }
    }
  };

  // 获取代币人民币价值
  const fetchTokenCnyValues = useCallback(async (chainTokens: TokenInfo[]) => {
    const newCnyValues: Record<string, string> = {};
    for (const token of chainTokens) {
      try {
        // 根据当前链和代币数量计算人民币价值
        const amount = token.balance ? parseFloat(token.balance) : 0;
        const cnyValue = await calculateCnyValue(selectedChain, amount);
        // 格式化人民币价值，保留2位小数
        newCnyValues[token.symbol] = cnyValue.toFixed(2);
      } catch (error) {
        console.error(`获取${token.symbol}人民币价值失败:`, error);
        newCnyValues[token.symbol] = 'N/A';
      }
    }
    setTokenCnyValues(newCnyValues);
  }, []);

  // 加载余额函数
  const loadBalances = useCallback(async (isManual = false) => {
    if (!isWalletAvailable || !isMounted.current) {
      // 只有在手动调用或没有现有数据时才清空tokens
      if (isManual || Object.keys(tokens).length === 0) {
        setTokens({});
      }
      setLoadingBalances(false);
      setBalancesLoaded(false);
      setManualRefreshing(false);
      if (isManual) {
        isInitialLoad.current = true;
        resetContentAnimation();
      }
      return;
    }

    // 确保有有效的地址
    if (!currentAddress || currentAddress === '0x0000000000000000000000000000000000000000') {
      console.log('无效地址，跳过余额加载');
      setLoadingBalances(false);
      setBalancesLoaded(false);
      return;
    }

    // 只在手动刷新或首次连接时显示loading
    if (isManual || isInitialLoad.current) {
      setLoadingBalances(true);
      resetContentAnimation();
    }

    try {
      const updatedTokens: Record<string, TokenInfo[]> = {};

      // 遍历所有支持的链
      for (const chainKey of Object.keys(CHAINS)) {
        updatedTokens[chainKey] = [];
        // 直接在这里合并代币列表
        const defaultTokens = DEFAULT_TOKENS[chainKey] || [];
        const customTokensForChain = customTokens[chainKey] || [];
        const allTokensForChain = [...defaultTokens, ...customTokensForChain];

        for (const token of allTokensForChain) {
          let balance: string | undefined = undefined;

          try {
            if (token.address === '0x0000000000000000000000000000000000000000') {
              balance = await getNativeBalance(chainKey, currentAddress);
            } else {
              balance = await getTokenBalance(chainKey, token.address, currentAddress, token.decimals);
            }
          } catch (balanceError) {
            console.error(`获取 ${token.symbol} 余额失败:`, balanceError);
            // 如果获取失败，不设置默认值，保持为 undefined
            balance = undefined;
          }

          updatedTokens[chainKey].push({
            ...token,
            balance,
          });
        }
      }

      if (isMounted.current) {
        setTokens(updatedTokens);
        setLastUpdate(new Date());
        setBalancesLoaded(true); // 标记余额已加载
        // 获取当前链的代币并计算人民币价值
        fetchTokenCnyValues(updatedTokens[selectedChain] || []);
      }
    } catch (error) {
      console.error('获取余额失败:', error);
      // 发生错误时不清空现有余额
    } finally {
      if (isMounted.current) {
        setLoadingBalances(false);
        setManualRefreshing(false);
        // 只在有loading时才启动动画
        if (isManual || isInitialLoad.current) {
          const timeout1 = setTimeout(() => {
            if (isMounted.current) {
              animateContentIn();
              const timeout2 = setTimeout(() => {
                if (isMounted.current) {
                  animateTokenListIn();
                }
              }, 200);
              animationTimeoutsRef.current.push(timeout2);
            }
          }, 100);
          animationTimeoutsRef.current.push(timeout1);
        }
        isInitialLoad.current = false;
      }
    }
  }, [isWalletAvailable, customTokens, currentAddress, selectedChain, fetchTokenCnyValues, tokens]);

  // 处理从其他页面跳转过来的密码设置请求
  useEffect(() => {

    if (searchParams.openPasswordModal === 'true') {
      // 延迟一点打开，确保页面已完全加载
      setTimeout(() => {
        setPaymentPasswordSetupModalVisible(true);
        // 清除参数，避免重复触发
        routerNav.setParams({ openPasswordModal: undefined });
      }, 500);
    }
  }, [searchParams.openPasswordModal]);

  // useEffect(() => {
  //   if (!isWalletAvailable || showInvitation) return;
  //   console.log('启动邀请弹窗轮询检查');
  //   const timer = setInterval(async () => {
  //     // 使用基于地址的检查
  //     const shouldShow = await shouldShowInvitationForAddress(currentAddress);
  //     console.log('轮询检查邀请弹窗:', shouldShow);
  //     if (shouldShow) setShowInvitation(true);
  //   }, 5000);
  //   return () => clearInterval(timer);
  // }, [isWalletAvailable, showInvitation, currentAddress]);

  // 获取加密货币价格
  const fetchCryptoPrices = useCallback(async () => {
    try {
      const prices = await getCryptoPrices(['BNB', 'ETH', 'LIFE', 'LIF', 'USDT']);
      setCryptoPrices(prices);
    } catch (error) {
      console.error('获取加密货币价格失败:', error);
    }
  }, []);

  // 计算当前链的总资产（包括主币和所有代币）
  const calculateCurrentChainTotalCNY = useCallback(() => {
    let totalCNY = 0;
    const chainTokens = tokens[selectedChain] || [];

    // 遍历当前链的所有代币
    chainTokens.forEach(token => {
      if (token.balance && cryptoPrices[token.symbol]) {
        totalCNY += calculateTokenValueCNY(token.balance, cryptoPrices[token.symbol].priceCNY);
      }
    });

    return totalCNY;
  }, [tokens, selectedChain, cryptoPrices]);

  // 数字滚动动画
  useEffect(() => {
    const newTarget = calculateCurrentChainTotalCNY();
    setTargetValue(newTarget);

    // 清除之前的动画
    if (animationRef.current) {
      clearInterval(animationRef.current);
    }

    const startValue = displayValue;
    const difference = newTarget - startValue;
    const duration = 1000; // 1秒动画
    const steps = 30; // 30帧
    const stepDuration = duration / steps;
    const stepValue = difference / steps;

    let currentStep = 0;

    animationRef.current = setInterval(() => {
      currentStep++;
      if (currentStep >= steps) {
        setDisplayValue(newTarget);
        if (animationRef.current) {
          clearInterval(animationRef.current);
        }
      } else {
        // 使用缓动函数让动画更自然
        const progress = currentStep / steps;
        const easedProgress = 1 - Math.pow(1 - progress, 3); // easeOutCubic
        setDisplayValue(startValue + difference * easedProgress);
      }
    }, stepDuration);

    return () => {
      if (animationRef.current) {
        clearInterval(animationRef.current);
      }
    };
  }, [calculateCurrentChainTotalCNY, cryptoPrices, tokens, selectedChain]);

  // 计算全链资产总和（计算 LIFE + BNB + ETH + LIF + 所有链的USDT）
  const calculateTotalAssetsCNY = useCallback(() => {
    let totalCNY = 0;

    // 计算 LIFE
    const lifeTokens = tokens.life || [];
    const lifeToken = lifeTokens.find(t => t.symbol === 'LIFE');
    if (lifeToken && cryptoPrices.LIFE) {
      totalCNY += calculateTokenValueCNY(lifeToken.balance, cryptoPrices.LIFE.priceCNY);
    }

    // 计算 LIF（在各链中查找）
    Object.values(tokens).forEach(chainTokens => {
      const lifToken = chainTokens.find(t => t.symbol === 'LIF');
      if (lifToken && cryptoPrices.LIF) {
        totalCNY += calculateTokenValueCNY(lifToken.balance, cryptoPrices.LIF.priceCNY);
      }
    });

    // 计算 BNB
    const bscTokens = tokens.bsc || [];
    const bnbToken = bscTokens.find(t => t.symbol === 'BNB');
    if (bnbToken && cryptoPrices.BNB) {
      totalCNY += calculateTokenValueCNY(bnbToken.balance, cryptoPrices.BNB.priceCNY);
    }

    // 计算 ETH
    const ethTokens = tokens.ethereum || [];
    const ethToken = ethTokens.find(t => t.symbol === 'ETH');
    if (ethToken && cryptoPrices.ETH) {
      totalCNY += calculateTokenValueCNY(ethToken.balance, cryptoPrices.ETH.priceCNY);
    }

    // 计算所有链的USDT
    Object.values(tokens).forEach(chainTokens => {
      const usdtToken = chainTokens.find(t => t.symbol === 'USDT');
      if (usdtToken && cryptoPrices.USDT) {
        totalCNY += calculateTokenValueCNY(usdtToken.balance, cryptoPrices.USDT.priceCNY);
      }
    });

    return totalCNY;
  }, [tokens, cryptoPrices]);

  // 创建一个稳定的加载函数引用
  const loadBalancesRef = useRef(loadBalances);
  useEffect(() => {
    loadBalancesRef.current = loadBalances;
  }, [loadBalances]);

  useEffect(() => {
    // 设置组件已挂载
    isMounted.current = true;

    // 首次加载
    if (isWalletAvailable) {
      setLoadingBalances(true);
      setBalancesLoaded(false);
      loadBalancesRef.current(true);
      fetchCryptoPrices(); // 获取加密货币价格

      // 自动刷新（不显示loading）
      const intervalId = setInterval(() => {
        if (isMounted.current && isWalletAvailable) {
          console.log('自动刷新余额...');
          loadBalancesRef.current(false);
          fetchCryptoPrices(); // 同时刷新价格
        }
      }, 5000); // 改为10秒自动刷新

      refreshIntervalRef.current = intervalId;

      return () => {
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current);
          refreshIntervalRef.current = null;
        }
        // 清理所有动画定时器
        animationTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
        animationTimeoutsRef.current = [];
        isMounted.current = false;
      };
    }

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
      // 清理所有动画定时器
      animationTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
      animationTimeoutsRef.current = [];
      isMounted.current = false;
    };
  }, [isWalletAvailable]);

  // 钱包断开连接时的处理
  useEffect(() => {
    if (!isWalletAvailable) {
      setTokens({});
      setLoadingBalances(false);
      setBalancesLoaded(false);
    }
  }, [isWalletAvailable]);

  // 监听地址变化，自动刷新余额
  useEffect(() => {
    if (currentAddress && isWalletAvailable && !isInitialLoad.current) {
      console.log('地址已变更，刷新余额:', currentAddress);
      loadBalancesRef.current(true);
    }
  }, [currentAddress, isWalletAvailable]);

  // 添加一个专门的刷新成功提示函数
  const showRefreshSuccess = () => {
    ToastManager.refreshSuccess(CHAINS[selectedChain].name);
  };

  // 手动刷新函数
  const handleManualRefresh = async () => {
    if (!isWalletAvailable || manualRefreshing) return;

    setManualRefreshing(true);
    setLoadingBalances(true);
    resetContentAnimation();

    try {
      const updatedTokens: Record<string, TokenInfo[]> = {};

      // 遍历所有支持的链
      for (const chainKey of Object.keys(CHAINS)) {
        updatedTokens[chainKey] = [];
        const allTokensForChain = getAllTokensForChain(chainKey);

        for (const token of allTokensForChain) {
          let balance: string | undefined = undefined;

          if (token.address === '0x0000000000000000000000000000000000000000') {
            // 原生代币余额
            balance = await getNativeBalance(chainKey, currentAddress);
          } else {
            // ERC20代币余额
            balance = await getTokenBalance(chainKey, token.address, currentAddress, token.decimals);
          }

          updatedTokens[chainKey].push({
            ...token,
            balance,
          });
        }
      }

      setTokens(updatedTokens);
      setLastUpdate(new Date());

      // 显示刷新成功提示
      const timeout = setTimeout(() => {
        if (isMounted.current) {
          showRefreshSuccess();
        }
      }, 500);
      animationTimeoutsRef.current.push(timeout);

    } catch (error) {
      console.error('获取余额失败:', error);
      ToastManager.refreshError();
    } finally {
      setLoadingBalances(false);
      setManualRefreshing(false);

      // 启动动画
      const timeout1 = setTimeout(() => {
        if (isMounted.current) {
          animateContentIn();
          const timeout2 = setTimeout(() => {
            if (isMounted.current) {
              animateTokenListIn();
            }
          }, 200);
          animationTimeoutsRef.current.push(timeout2);
        }
      }, 100);
      animationTimeoutsRef.current.push(timeout1);
    }
  };

  // 下拉刷新函数
  const handlePullRefresh = async () => {
    if (!isWalletAvailable) return;

    setPullRefreshing(true);

    try {
      // 刷新余额
      await handleManualRefresh();

      // 如果当前在LIFE链，触发交易历史刷新
      if (selectedChain === 'life' && transactionHistoryRef.current) {
        transactionHistoryRef.current.refresh();
      }
    } finally {
      setPullRefreshing(false);
    }
  };

  // 标题动画控制
  const animateTitleIn = useCallback(() => {
    Animated.parallel([
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(titleTranslateX, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // 初始化加载自定义代币
  useEffect(() => {
    loadCustomTokens();
    // 启动标题动画
    const titleTimeout = setTimeout(() => {
      if (isMounted.current) {
        animateTitleIn();
      }
    }, 500);
    animationTimeoutsRef.current.push(titleTimeout);
  }, [loadCustomTokens]);

  // 监听弹窗状态变化并触发动画
  useEffect(() => {
    if (importModalVisible || transferModalVisible || txModalVisible) {
      showModalAnimation();
    }
  }, [importModalVisible, transferModalVisible, txModalVisible, showModalAnimation]);

  // 连接硬件钱包 - 与数据页面一致
  const connectWallet = () => {
    // 此函数已整合到 handleHardwareWalletConnect 中
    setWalletConnected(true);
  };

  // 硬件钱包连接动画
  const handleHardwareWalletConnect = () => {
    console.log('硬件钱包连接开始');
    setConnectingWallet('hardware');

    // 启动旋转动画
    rotateAnimationRef.current = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 800, // 缩短旋转周期
        useNativeDriver: true,
      })
    );
    rotateAnimationRef.current.start();

    // 脉冲动画
    Animated.sequence([
      Animated.timing(hardwareAnimValue, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(hardwareAnimValue, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      })
    ]).start();

    // 显示连接中提示
    ToastManager.info({
      title: '🔗 连接中...',
      message: '正在连接硬件钱包',
      duration: 1000,
    });

    // 1秒后连接成功
    const connectTimeout = setTimeout(() => {
      console.log('连接超时触发，准备关闭弹窗');
      console.log('isMounted.current:', isMounted.current);
      console.log('walletTypeModalVisible 当前值:', walletTypeModalVisible);

      if (isMounted.current) {
        console.log('开始执行关闭弹窗逻辑');

        // 立即停止动画和关闭弹窗
        if (rotateAnimationRef.current) {
          rotateAnimationRef.current.stop();
          rotateAnimationRef.current = null;
        }
        rotateAnim.setValue(0);
        setConnectingWallet(null);

        // 强制关闭弹窗
        setWalletTypeModalVisible(false);
        console.log('已调用 setWalletTypeModalVisible(false)');

        // 设置状态
        setWalletMode('hardware'); // 设置钱包模式为硬件
        setWalletConnected(true);

        // 显示成功提示
        ToastManager.success({
          title: '✅ 连接成功',
          message: '硬件钱包已连接',
          duration: 1500,
        });
      }
    }, 1000); // 缩短到1秒
    animationTimeoutsRef.current.push(connectTimeout);
  };

  // 内部钱包连接处理
  const handleInternalWalletConnect = () => {
    // 关闭弹窗
    hideModalAnimation(() => {
      setWalletTypeModalVisible(false);
      // 显示账户列表弹窗
      setAccountsModalVisible(true);
    });
  };

  // 硬件钱包连接处理
  const handleWalletConnect = () => {
    setHardwareWalletModalVisible(true);
  };

  // 进入测试钱包
  const handleEnterTestWallet = () => {
    setWalletMode('hardware'); // 设置钱包模式为硬件
    setWalletConnected(true);
    setHardwareWalletModalVisible(false);
    ToastManager.success({
      title: '🎉 连接成功',
      message: '已连接到测试钱包，开始体验功能',
      duration: 3000,
    });
  };

  // 跳转社交页面
  const handleTrySocial = () => {
    setHardwareWalletModalVisible(false);
    routerNav.push('/(tabs)/social');
  };

  const copyAddress = async () => {
    try {
      await Clipboard.setStringAsync(currentAddress);
      ToastManager.copySuccess(`${currentAddress.slice(0, 6)}...${currentAddress.slice(-4)} 已复制到剪贴板`);
    } catch (error) {
      console.log('Copy failed:', error);
      ToastManager.copyError();
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatUpdateTime = (date: Date) => {
    return date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };


  const chainList = Object.entries(CHAINS).map(([key, chain]) => ({
    key,
    ...chain
  }));

  const currentChain = CHAINS[selectedChain];
  const currentTokens = tokens[selectedChain] || [];

  // 新增：API基础URL常量
  const API_BASE_URL = 'https://life-mainnet.com/nft/v1';

  // 新增：用户推荐人信息状态
  const [userReferrerInfo, setUserReferrerInfo] = useState<{
    referral_code: string;
    referrer_wallet: string;
    referred_at: string;
  } | null>(null);

  // 新增：获取用户推荐人信息
  const fetchUserReferrerInfo = async () => {
    if (!currentAddress) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/referral/referrer/${currentAddress}`
      );

      const data = await response.json();
      if (data.success && data.data) {
        setUserReferrerInfo(data.data);
        console.log('获取到用户推荐人信息:', data.data);
      } else {
        setUserReferrerInfo(null);
      }
    } catch (error) {
      console.error('获取用户推荐人信息失败:', error);
      setUserReferrerInfo(null);
    }
  };

  // 监听地址变化，获取推荐人信息
  useEffect(() => {
    if (currentAddress && isWalletAvailable) {
      fetchUserReferrerInfo();
    }
  }, [currentAddress, isWalletAvailable]);

  return (
    <ThemedView style={styles.container}>
      <View style={styles.headerContainer}>
        <LinearGradient
          colors={isDark ? ['#2d1b69', '#5b21b6', '#7c3aed'] : ['#ffffff', '#ffffff', '#ffffff']}
          style={styles.header}
        />
      </View>


      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        scrollIndicatorInsets={{ right: 1 }}
        contentInset={{ top: 0, bottom: 80 }}
        contentContainerStyle={{
          paddingBottom: Platform.OS === 'android' ?
            ((selectedChain === 'ethereum' || selectedChain === 'bsc') ? 80 : 60) :
            ((selectedChain === 'ethereum' || selectedChain === 'bsc') ? 60 : 40)
        }}
        {...getScrollViewProps()}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        refreshControl={
          Platform.OS === 'android' ? (
            <RefreshControl
              refreshing={pullRefreshing}
              onRefresh={handlePullRefresh}
              colors={['#8b5cf6', '#9b6cf6', '#ab7cf6']}
              progressBackgroundColor="#f7f7f7"
              progressViewOffset={20}
            />
          ) : (
            <RefreshControl
              refreshing={pullRefreshing}
              onRefresh={handlePullRefresh}
              tintColor="#8b5cf6"
              title="下拉刷新..."
              titleColor="#8b5cf6"
            />
          )
        }
      >
        {/* 钱包信息卡片 */}
        <Animated.View
          style={{
            transform: [
              {
                scale: scrollY.interpolate({
                  inputRange: [-50, 0, 50],
                  outputRange: [1.02, 1, 0.98],
                  extrapolate: 'clamp',
                }),
              },
            ],
          }}
        >
          {/* Life Wallet 标题 - 在Card外面 */}
          <View style={styles.walletTitleSection}>
            <View style={styles.walletTitleContainer}>
              <View style={styles.titleLeftContainer}>
                <Ionicons name="wallet-outline" size={20} color="#8b5cf6" />
                <ThemedText style={[styles.sectionTitle, { color: isDark ? '#fff' : '#333' }]}>
                  Life Wallet
                </ThemedText>
              </View>
              <View style={styles.titleRightContainer}>
                <TouchableOpacity
                  onPress={() => setShareTypeModalVisible(true)}
                  onLongPress={openShareSettings}
                  style={styles.shareButton}
                >
                  <Ionicons name="share-social" size={20} color={isDark ? '#fff' : '#333'} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setMoreMenuVisible(true)}
                  style={styles.moreButton}
                >
                  <ThemedText style={[styles.moreButtonText, { color: isDark ? '#fff' : '#333' }]}>
                    账户管理
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* 活动横幅容器 */}
          <View style={styles.activityBannerContainer}>
            <ActivityBanner
              banners={ACTIVITY_BANNERS}
              autoPlayInterval={5000}
              currentWalletAddress={currentAddress}
              walletName={walletMode === 'internal' ? (getAccount(currentAddress)?.name || '内部钱包') : '硬件钱包'}
            />
          </View>

          {/* 链选择 */}
          <View style={[styles.chainCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            {/* 总资产估值 */}
            {loadingBalances ? (
              <View style={styles.totalAssetsSection}>
                <View style={styles.totalAssetsContent}>
                  <LoadingSpinner
                    size="small"
                    color="#8b5cf6"
                    variant="modern"
                    showText={false}
                  />
                  <ThemedText style={[styles.totalAssetsLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    账户多链资产总值计算中...
                  </ThemedText>
                </View>
              </View>
            ) : cryptoPrices.BNB && cryptoPrices.ETH && cryptoPrices.LIFE && (
              <View style={styles.totalAssetsSection}>
                <View style={styles.totalAssetsContent}>
                  <Ionicons name="wallet" size={20} color="#8b5cf6" />
                  <ThemedText style={[styles.totalAssetsLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    账户多链资产总值:
                  </ThemedText>
                  <ThemedText style={[styles.totalAssetsValue, { color: isDark ? '#fff' : '#333' }]}>
                    ≈ {formatCNYPrice(calculateTotalAssetsCNY())}
                  </ThemedText>
                </View>
              </View>
            )}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chainSelector}>
              {chainList.map((chain) => (
                <TouchableOpacity
                  key={chain.key}
                  style={[
                    styles.chainOption,
                    {
                      backgroundColor: selectedChain === chain.key
                        ? (Platform.OS === 'android' ? chain.color : (isDark ? chain.color + '40' : chain.color + '20'))
                        : (isDark ? '#4A5568' : '#F7FAFC'),
                      borderColor: selectedChain === chain.key ? chain.color : 'transparent',
                      borderWidth: selectedChain === chain.key ? 2 : 1,
                    }
                  ]}
                  onPress={() => setSelectedChain(chain.key)}
                >
                  <Image
                    source={getChainImage(chain.key)}
                    style={styles.chainOptionImage}
                    contentFit="contain"
                  />
                  <ThemedText style={[styles.chainOptionText, {
                    color: selectedChain === chain.key
                      ? (Platform.OS === 'android' ? '#FFFFFF' : chain.color)
                      : (isDark ? '#CBD5E0' : '#718096')
                  }]}>
                    {chain.symbol}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={[styles.walletCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            <View style={styles.walletInfo}>
              {/* 地址部分 */}
              {isWalletAvailable && (
                <>
                  {/* 硬件钱包已连接状态 */}

                  {/* 地址信息 */}
                  <View style={styles.addressSection}>
                    <View style={styles.addressHeader}>
                      <Ionicons name="hardware-chip" size={20} color={isDark ? '#CBD5E0' : '#718096'} />
                      <ThemedText style={[styles.addressLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                        {walletMode === 'hardware' ? '硬件钱包地址' : `内部钱包账户 - ${getAccount(currentAddress)?.name || '未命名'}`}
                      </ThemedText>
                    </View>

                    <View style={styles.addressContainer}>
                      <ThemedText style={[styles.addressText, { color: isDark ? '#fff' : '#333' }]}>
                        {formatAddress(currentAddress)}
                      </ThemedText>
                      <View style={styles.addressActions}>
                        <CustomButton
                          onPress={copyAddress}
                          variant="transparent"
                          size="small"
                          style={styles.copyButton}
                          icon={
                            <Ionicons
                              name="copy-outline"
                              size={16}
                              color={isDark ? '#fff' : '#4A5568'}
                            />
                          }
                        />
                        <CustomButton
                          onPress={() => setQrCodeModalVisible(true)}
                          variant="transparent"
                          size="small"
                          style={styles.qrButton}
                          icon={
                            <Ionicons
                              name="qr-code-outline"
                              size={16}
                              color={isDark ? '#fff' : '#4A5568'}
                            />
                          }
                        />
                      </View>
                    </View>

                    <ThemedText style={[styles.fullAddress, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                      {currentAddress}
                    </ThemedText>
                  </View>
                </>
              )}

              {!isWalletAvailable && (
                <View style={styles.disconnectedSection}>
                  <Ionicons name="wifi-outline" size={48} color={isDark ? '#718096' : '#A0AEC0'} />
                  <ThemedText style={[styles.disconnectedTitle, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                    钱包未连接
                  </ThemedText>
                  <ThemedText style={[styles.disconnectedText, { color: isDark ? '#4A5568' : '#CBD5E0' }]}>
                    请先连接钱包以查看地址和余额
                  </ThemedText>
                </View>
              )}

              {/* 余额部分 */}
              <View style={styles.balanceSection}>
                <View style={styles.balanceHeader}>
                  <Image
                    source={getChainImage(selectedChain)}
                    style={styles.balanceChainImage}
                    contentFit="contain"
                  />
                  <ThemedText style={[styles.balanceLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    {walletMode === 'hardware' ? `${currentChain.name} 资产总值` : `${getAccount(currentAddress)?.name || '未命名'} 资产总值`}
                  </ThemedText>
                </View>

                {loadingBalances && isWalletAvailable ? (
                  <View style={styles.balanceLoadingContainer}>
                    <LoadingSpinner
                      size="small"
                      color={currentChain.color}
                      variant="modern"
                      showText={true}
                      text="加载中..."
                    />
                  </View>
                ) : (
                  <Animated.View
                    style={{
                      opacity: balanceOpacity,
                      transform: [{ translateY: balanceTranslateY }],
                    }}
                  >
                    <View style={styles.walletBalanceContainer}>
                      <View style={styles.balanceAmountContainer}>
                        <ThemedText style={[styles.balanceAmount, { color: isWalletAvailable ? currentChain.color : '#718096' }]}>
                          {isWalletAvailable && balancesLoaded ? formatCNYPrice(displayValue) : '查询中...'}
                        </ThemedText>
                      </View>
                    </View>
                  </Animated.View>
                )}

                <ThemedText style={[styles.lastUpdate, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                  {isWalletAvailable ? `最后更新: ${formatUpdateTime(lastUpdate)}` : '钱包未连接'}
                </ThemedText>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* 分割线 */}
        <View style={[styles.divider, { backgroundColor: isDark ? '#4A5568' : '#E2E8F0' }]} />

        {/* 资产管理 */}
        <View style={styles.assetHeader}>
          <View style={styles.assetTitleContainer}>
            <Ionicons name="wallet-outline" size={20} color="#8b5cf6" />
            <ThemedText style={[styles.sectionTitle, { color: isDark ? '#fff' : '#333' }]}>
              币种
            </ThemedText>
          </View>
          <View style={styles.assetButtons}>
            <PrimaryButton
              title="导入代币"
              onPress={() => setImportModalVisible(true)}
              disabled={!isWalletAvailable}
              backgroundColor={isWalletAvailable ? currentChain.color : '#718096'}
              style={styles.importButton}
              size="medium"
              borderRadius={20}
              icon={<Ionicons name="add-circle" size={18} color="white" />}
            />


          </View>
        </View>

        {/* 代币列表 */}
        {isWalletAvailable ? (
          loadingBalances ? (
            <View style={[styles.tokenCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
              <LoadingSpinner
                size="medium"
                color={currentChain.color}
                variant="modern"
                showText={true}
                text="正在加载代币余额..."
              />
            </View>
          ) : !balancesLoaded ? (
            <View style={[styles.tokenCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
              <LoadingSpinner
                size="medium"
                color={currentChain.color}
                variant="modern"
                showText={true}
                text="准备加载余额..."
              />
            </View>
          ) : currentTokens.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
              <View style={styles.emptyContainer}>
                <Ionicons name="document-text-outline" size={48} color={isDark ? '#718096' : '#A0AEC0'} />
                <ThemedText style={[styles.emptyText, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                  暂无代币数据
                </ThemedText>
                <ThemedText style={[styles.emptySubtext, { color: isDark ? '#4A5568' : '#CBD5E0' }]}>
                  请检查网络连接或稍后重试
                </ThemedText>
              </View>
            </View>
          ) : (
            <Animated.View
              style={{
                opacity: tokenListOpacity,
                transform: [{ translateY: tokenListTranslateY }],
              }}
            >
              {currentTokens.map((token, index) => (
                <View key={index} style={[styles.tokenCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
                  <View style={styles.tokenRow}>
                    <View style={styles.tokenInfo}>
                      <View style={[styles.tokenIcon, {
                        backgroundColor: getTokenImageSmart(token) ? currentChain.color + '20' : (isDark ? '#2D3748' : '#F7FAFC')
                      }]}>
                        {getTokenImageSmart(token) ? (
                          <Image
                            source={getTokenImageSmart(token)}
                            style={styles.tokenImage}
                            contentFit="contain"
                          />
                        ) : (
                          <View style={[styles.tokenImage, { backgroundColor: isDark ? '#2D3748' : '#F7FAFC' }]} />
                        )}
                      </View>
                      <View>
                        <ThemedText style={[styles.tokenName, { color: isDark ? '#fff' : '#333' }]}>
                          {token.name}
                        </ThemedText>
                        <ThemedText style={[styles.tokenSymbol, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                          {token.symbol}
                        </ThemedText>
                      </View>
                    </View>
                    <View style={styles.tokenBalance}>
                      <View style={styles.balanceContainer}>
                        <ThemedText style={[styles.balanceText, { color: isDark ? '#fff' : '#333' }]}>
                          {balancesLoaded ? formatBalanceDisplay(token.balance) : '--'}
                        </ThemedText>
                        {/* 显示代币的CNY价值 */}
                        {balancesLoaded && token.balance && cryptoPrices[token.symbol] && (
                          <ThemedText style={[styles.tokenBalanceCny, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                            ≈ {formatCNYPrice(calculateTokenValueCNY(token.balance, cryptoPrices[token.symbol].priceCNY))}
                          </ThemedText>
                        )}
                      </View>
                      <TouchableOpacity
                        style={styles.transferTokenButton}
                        onPress={() => {
                          setSelectedToken(token);
                          setTransferModalVisible(true);
                        }}
                      >
                        <Ionicons name="send-outline" size={16} color={currentChain.color} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </Animated.View>
          )
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            <ThemedText style={[styles.emptyText, { color: isDark ? '#718096' : '#A0AEC0' }]}>
              请先连接钱包
            </ThemedText>
          </View>
        )}

        {/* 交易历史模块 - 仅在选择 LIFE 链且钱包已连接时显示 */}
        {selectedChain === 'life' && isWalletAvailable && (
          <View>
            <TransactionHistory
              ref={transactionHistoryRef}
              address={currentAddress}
              isVisible={true}
              isLoading={loadingBalances}
              onRefresh={handleManualRefresh}
            />
            <View style={styles.bottomSpacing} />
          </View>
        )}

        {/* 底部导航栏间距 - 已经在ScrollView的contentContainerStyle中处理 */}

      </ScrollView>

      {/* 导入代币模态框 */}
      <Modal
        visible={importModalVisible}
        transparent
        animationType="none"
        onRequestClose={() => {
          hideModalAnimation(() => {
            setImportModalVisible(false);
            setContractAddress('');
            setImportedTokenInfo(null);
          });
        }}
      >
        <Animated.View style={[styles.modalOverlay, { opacity: modalOpacity }]}>
          <Animated.View style={[
            styles.importModalContent,
            {
              backgroundColor: isDark ? '#2D3748' : '#fff',
              transform: [{ scale: modalScale }]
            }
          ]}>
            <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
              导入代币
            </ThemedText>

            {/* 合约地址输入 */}
            <View style={styles.inputContainer}>
              <ThemedText style={[styles.inputLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                合约地址
              </ThemedText>
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.addressInput, {
                    backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                    color: isDark ? '#fff' : '#333',
                    borderColor: isDark ? '#718096' : '#E2E8F0'
                  }]}
                  placeholder="0x..."
                  placeholderTextColor={isDark ? '#CBD5E0' : '#A0AEC0'}
                  value={contractAddress}
                  onChangeText={setContractAddress}
                  multiline={false}
                />
                <PrimaryButton
                  title={loadingTokenInfo ? "" : "获取"}
                  onPress={fetchTokenInfo}
                  disabled={!contractAddress || loadingTokenInfo}
                  loading={loadingTokenInfo}
                  backgroundColor={currentChain.color}
                  style={styles.fetchButton}
                  size="medium"
                />
              </View>
            </View>

            {/* 代币信息显示 */}
            <View style={styles.tokenInfoContainer}>
              <View style={styles.inputContainer}>
                <ThemedText style={[styles.inputLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  代币名称
                </ThemedText>
                <TextInput
                  style={[styles.infoInput, {
                    backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                    color: isDark ? '#fff' : '#333',
                    borderColor: isDark ? '#718096' : '#E2E8F0'
                  }]}
                  value={importedTokenInfo?.name || ''}
                  editable={false}
                  placeholder="未获取"
                  placeholderTextColor={isDark ? '#718096' : '#A0AEC0'}
                />
              </View>

              <View style={styles.inputContainer}>
                <ThemedText style={[styles.inputLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  代币符号
                </ThemedText>
                <TextInput
                  style={[styles.infoInput, {
                    backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                    color: isDark ? '#fff' : '#333',
                    borderColor: isDark ? '#718096' : '#E2E8F0'
                  }]}
                  value={importedTokenInfo?.symbol || ''}
                  editable={false}
                  placeholder="未获取"
                  placeholderTextColor={isDark ? '#718096' : '#A0AEC0'}
                />
              </View>

              <View style={styles.inputContainer}>
                <ThemedText style={[styles.inputLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  小数位数
                </ThemedText>
                <TextInput
                  style={[styles.infoInput, {
                    backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                    color: isDark ? '#fff' : '#333',
                    borderColor: isDark ? '#718096' : '#E2E8F0'
                  }]}
                  value={importedTokenInfo?.decimals?.toString() || ''}
                  editable={false}
                  placeholder="未获取"
                  placeholderTextColor={isDark ? '#718096' : '#A0AEC0'}
                />
              </View>
            </View>

            <View style={styles.modalButtons}>
              <SecondaryButton
                title="取消"
                onPress={() => {
                  hideModalAnimation(() => {
                    setImportModalVisible(false);
                    setContractAddress('');
                    setImportedTokenInfo(null);
                  });
                }}
                fullWidth={true}
                style={styles.modalButton}
              />
              <PrimaryButton
                title="确认导入"
                onPress={confirmImportToken}
                disabled={!importedTokenInfo || importing}
                loading={importing}
                backgroundColor={importedTokenInfo && !importing ? currentChain.color : '#718096'}
                fullWidth={true}
                style={styles.modalButton}
              />
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* 交易签名数据模态框 */}
      <Modal
        visible={txModalVisible}
        transparent
        animationType="none"
        onRequestClose={() => {
          hideModalAnimation(() => {
            setTxModalVisible(false);
            setTransactionData(null);
          });
        }}
      >
        <Animated.View style={[styles.modalOverlay, { opacity: modalOpacity }]}>
          <Animated.View style={[
            styles.txModalContent,
            {
              backgroundColor: isDark ? '#2D3748' : '#fff',
              transform: [{ scale: modalScale }]
            }
          ]}>
            <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
              交易签名数据
            </ThemedText>
            <ThemedText style={[styles.txDescription, { color: isDark ? '#CBD5E0' : '#718096' }]}>
              请在硬件钱包上确认以下交易数据：
            </ThemedText>
            <ScrollView style={styles.txDataScroll}>
              <ThemedText style={[styles.txDataText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                {transactionData ? JSON.stringify(transactionData, null, 2) : ''}
              </ThemedText>
            </ScrollView>
            <View style={styles.txModalButtons}>
              <PrimaryButton
                title="复制数据"
                onPress={() => {
                  if (transactionData) {
                    Clipboard.setStringAsync(JSON.stringify(transactionData, null, 2));
                    ToastManager.copySuccess('交易数据已复制，可以在硬件钱包上粘贴使用');
                  }
                }}
                backgroundColor={currentChain.color}
                fullWidth={true}
                style={styles.modalButton}
              />
              <SecondaryButton
                title="关闭"
                onPress={() => {
                  hideModalAnimation(() => {
                    setTxModalVisible(false);
                    setTransactionData(null);
                  });
                }}
                fullWidth={true}
                style={styles.modalButton}
              />
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* 转账模态框 */}
      <Modal
        visible={transferModalVisible}
        transparent
        animationType="none"
        onRequestClose={() => {
          hideModalAnimation(() => {
            setTransferModalVisible(false);
          });
        }}
      >
        <Animated.View style={[styles.modalOverlay, { opacity: modalOpacity }]}>
          <Animated.View style={[
            styles.modalContent,
            {
              backgroundColor: isDark ? '#2D3748' : '#fff',
              transform: [{ scale: modalScale }]
            }
          ]}>
            <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
              转账 {selectedToken?.symbol || currentChain.symbol}
            </ThemedText>
            {selectedToken && (
              <ThemedText style={[styles.tokenBalanceInfo, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                可用余额: {selectedToken.balance ? formatBalancePrecise(selectedToken.balance) : '--'} {selectedToken.symbol}
              </ThemedText>
            )}
            <View style={styles.addressInputContainer}>
              <TextInput
                style={[styles.addressInput, {
                  backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                  color: isDark ? '#fff' : '#333',
                  borderColor: isDark ? '#718096' : '#E2E8F0'
                }]}
                placeholder="接收地址"
                placeholderTextColor={isDark ? '#CBD5E0' : '#A0AEC0'}
                value={recipientAddress}
                onChangeText={setRecipientAddress}
              />
              <TouchableOpacity
                style={[styles.scanButton, { backgroundColor: '#8b5cf6' }]}
                onPress={async () => {
                  if (!permission?.granted) {
                    const result = await requestPermission();
                    if (!result.granted) {
                      Alert.alert('权限提示', '需要相机权限才能扫描二维码');
                      return;
                    }
                  }
                  // 先关闭转账弹窗，避免多个模态框冲突
                  hideModalAnimation(() => {
                    setTransferModalVisible(false);
                    // 延迟打开扫码弹窗，确保动画完成
                    setTimeout(() => {
                      setScannerModalVisible(true);
                    }, 1000);  // 增加延迟到1秒
                  });
                }}
              >
                <Ionicons name="scan" size={20} color="white" />
              </TouchableOpacity>
            </View>
            <View style={styles.amountInputContainer}>
              <TextInput
                style={[styles.amountInput, {
                  backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                  color: isDark ? '#fff' : '#333',
                  borderColor: isDark ? '#718096' : '#E2E8F0'
                }]}
                placeholder="转账数量"
                placeholderTextColor={isDark ? '#CBD5E0' : '#A0AEC0'}
                value={transferAmount}
                onChangeText={setTransferAmount}
                keyboardType="numeric"
              />
              <TouchableOpacity
                style={[styles.maxButton, { backgroundColor: '#8b5cf6' }]}
                onPress={handleMaxAmount}
              >
                <ThemedText style={styles.maxButtonText}>MAX</ThemedText>
              </TouchableOpacity>
            </View>
            <View style={styles.modalButtons}>
              <SecondaryButton
                title="取消"
                onPress={() => {
                  hideModalAnimation(() => {
                    setTransferModalVisible(false);
                    setSelectedToken(null);
                    setTransferAmount('');
                    setRecipientAddress('');
                  });
                }}
                fullWidth={true}
                style={styles.modalButton}
              />
              <PrimaryButton
                title={walletMode === 'internal' ? "确认" : "生成签名"}
                onPress={handleTransfer}
                backgroundColor="#8b5cf6"
                fullWidth={true}
                style={styles.modalButton}
              />
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* 钱包类型选择弹窗 */}
      <Modal
        visible={walletTypeModalVisible}
        transparent
        animationType="none"
        onRequestClose={() => {
          setWalletTypeModalVisible(false);
          setConnectingWallet(null);
          if (rotateAnimationRef.current) {
            rotateAnimationRef.current.stop();
            rotateAnimationRef.current = null;
          }
          rotateAnim.setValue(0);
        }}
      >
        <Animated.View style={styles.modalOverlay}>
          <Animated.View style={[styles.walletTypeModal, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            {/* 关闭按钮 */}
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => {
                setWalletTypeModalVisible(false);
                setConnectingWallet(null);
                if (rotateAnimationRef.current) {
                  rotateAnimationRef.current.stop();
                  rotateAnimationRef.current = null;
                }
                rotateAnim.setValue(0);
              }}
            >
              <Ionicons name="close" size={24} color={isDark ? '#CBD5E0' : '#718096'} />
            </TouchableOpacity>

            {/* 标题 */}
            <View style={styles.modalHeader}>
              <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
                选择钱包类型
              </ThemedText>
              <ThemedText style={[styles.modalSubtitle, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                请选择您要连接的钱包类型
              </ThemedText>
              <ThemedText style={[styles.walletTypeNote, { color: '#F6AD55', marginTop: 8 }]}>
                *硬件钱包正在开发中，将使用测试数据
              </ThemedText>
            </View>

            {/* 钱包选项 - 左右排列 */}
            <View style={styles.walletTypeOptions}>
              {/* 硬件钱包选项 */}
              <Animated.View
                style={[
                  styles.walletTypeOption,
                  {
                    borderColor: connectingWallet === 'hardware' ? '#8b5cf6' : (isDark ? '#4A5568' : '#E2E8F0'),
                    transform: [
                      {
                        scale: hardwareAnimValue.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1, 1.05]
                        })
                      }
                    ],
                    opacity: hardwareAnimValue.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 0.95]
                    })
                  }
                ]}
              >
                <TouchableOpacity
                  style={styles.walletTypeContent}
                  onPress={() => {
                    handleHardwareWalletConnect();
                  }}
                  disabled={connectingWallet !== null}
                >
                  <Animated.View style={[
                    styles.walletTypeIconContainer,
                    {
                      backgroundColor: 'rgba(139, 92, 246, 0.1)',
                      transform: [
                        {
                          rotate: rotateAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0deg', '360deg']
                          })
                        }
                      ]
                    }
                  ]}>
                    <Ionicons name="hardware-chip" size={32} color="#8b5cf6" />
                  </Animated.View>
                  <ThemedText style={[styles.walletTypeTitle, { color: isDark ? '#fff' : '#333' }]}>
                    硬件钱包
                  </ThemedText>
                  <ThemedText style={[styles.walletTypeDescription, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    使用Life硬件钱包安全连接
                  </ThemedText>
                </TouchableOpacity>
              </Animated.View>

              {/* 内部钱包选项 */}
              <Animated.View
                style={[
                  styles.walletTypeOption,
                  {
                    borderColor: connectingWallet === 'internal' ? '#4CAF50' : (isDark ? '#4A5568' : '#E2E8F0'),
                    transform: [
                      {
                        scale: internalAnimValue.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1, 1.05]
                        })
                      }
                    ],
                    opacity: internalAnimValue.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 0.95]
                    })
                  }
                ]}
              >
                <TouchableOpacity
                  style={styles.walletTypeContent}
                  onPress={() => {
                    handleInternalWalletConnect();
                  }}
                  disabled={connectingWallet !== null}
                >
                  <Animated.View style={[
                    styles.walletTypeIconContainer,
                    {
                      backgroundColor: 'rgba(76, 175, 80, 0.1)',
                      transform: [
                        {
                          scale: scaleAnim
                        }
                      ]
                    }
                  ]}>
                    <Ionicons name="wallet" size={32} color="#4CAF50" />
                  </Animated.View>
                  <ThemedText style={[styles.walletTypeTitle, { color: isDark ? '#fff' : '#333' }]}>
                    内部钱包
                  </ThemedText>
                  <ThemedText style={[styles.walletTypeDescription, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    使用应用内置钱包快速连接
                  </ThemedText>
                </TouchableOpacity>
              </Animated.View>
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* 硬件钱包连接弹窗 */}
      <Modal
        visible={hardwareWalletModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setHardwareWalletModalVisible(false)}
      >
        <Animated.View style={styles.modalOverlay}>
          <Animated.View style={[styles.hardwareWalletModal, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            {/* 关闭按钮 - 右上角 */}
            <TouchableOpacity
              style={styles.hardwareWalletCloseButton}
              onPress={() => setHardwareWalletModalVisible(false)}
            >
              <Ionicons name="close" size={24} color={isDark ? '#CBD5E0' : '#718096'} />
            </TouchableOpacity>

            {/* 标题 */}
            <View style={styles.modalHeader}>
              <View style={styles.hardwareWalletIcon}>
                <Ionicons name="hardware-chip" size={32} color="#8b5cf6" />
              </View>
              <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
                硬件钱包暂未发售
              </ThemedText>
              <ThemedText style={[styles.modalSubtitle, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                我们的硬件钱包正在紧张开发中{'\n'}请耐心等待产品上市
              </ThemedText>
            </View>

            {/* 按钮组 - 左右排列 */}
            <View style={styles.hardwareWalletButtonsRow}>
              <TouchableOpacity
                style={[styles.hardwareWalletButtonLeft, { backgroundColor: '#8b5cf6' }]}
                onPress={handleEnterTestWallet}
              >
                <ThemedText style={styles.hardwareWalletButtonText}>
                  进入测试钱包
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.hardwareWalletButtonRight, { backgroundColor: '#4ECDC4' }]}
                onPress={handleTrySocial}
              >
                <ThemedText style={styles.hardwareWalletButtonText}>
                  尝试社交
                </ThemedText>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* 账户列表弹窗 */}
      <AccountsModal
        visible={accountsModalVisible}
        onClose={() => setAccountsModalVisible(false)}
        onCreatePrivateKeyAccount={() => {
          setAccountsModalVisible(false);
          setCreateAccountModalVisible(true);
        }}
        onCreateMnemonicWallet={() => {
          setAccountsModalVisible(false);
          setCreateMnemonicModalVisible(true);
        }}
        onRequestPasswordVerify={(operation, data) => {
          // 保存操作类型和数据，用于密码验证成功后执行
          setPendingPasswordOperation({ operation, data });
          setAccountsModalVisible(false);
          // 显示密码验证弹窗
          setTimeout(() => {
            setPaymentPasswordVerifyModalVisible(true);
          }, 300);
        }}
      />

      {/* 创建账户弹窗 */}
      <CreateAccountModal
        visible={createAccountModalVisible}
        onClose={() => setCreateAccountModalVisible(false)}
        onSuccess={() => {
          // 创建成功后关闭所有弹窗
          setCreateAccountModalVisible(false);
          setAccountsModalVisible(false);

          // 强制刷新整个页面数据
          setTimeout(() => {
            // 清空所有状态
            setTokens({});
            setLoadingBalances(true);
            isInitialLoad.current = true;

            // 重新加载数据
            loadBalances(true);
          }, 500);
        }}
      />

      {/* 创建助记词钱包弹窗 */}
      <CreateMnemonicModal
        visible={createMnemonicModalVisible}
        onClose={() => setCreateMnemonicModalVisible(false)}
        onSuccess={() => {
          // 创建成功后关闭所有弹窗
          setCreateMnemonicModalVisible(false);
          setAccountsModalVisible(false);

          // 强制刷新整个页面数据
          setTimeout(() => {
            // 清空所有状态
            setTokens({});
            setLoadingBalances(true);
            isInitialLoad.current = true;

            // 重新加载数据
            loadBalances(true);
          }, 500);
        }}
      />

      {/* 扫码弹窗 */}
      <Modal
        visible={scannerModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setScannerModalVisible(false);
          // 延迟重新打开转账弹窗
          setTimeout(() => {
            setTransferModalVisible(true);
            showModalAnimation();
          }, 1000);  // 增加延迟到1秒
        }}
      >
        <View style={styles.scannerContainer}>
          <View style={styles.scannerHeader}>
            <TouchableOpacity
              style={styles.scannerCloseButton}
              onPress={() => {
                setScannerModalVisible(false);
                // 延迟重新打开转账弹窗
                setTimeout(() => {
                  setTransferModalVisible(true);
                  showModalAnimation();
                }, 1000);  // 增加延迟到1秒
              }}
            >
              <Ionicons name="close" size={30} color="white" />
            </TouchableOpacity>
            <ThemedText style={styles.scannerTitle}>扫描二维码</ThemedText>
          </View>

          {permission?.granted ? (
            <View style={{ flex: 1 }}>
              <CameraView
                style={styles.camera}
                barcodeScannerSettings={{
                  barcodeTypes: ['qr'],
                }}
                onBarcodeScanned={(result) => {
                  const scannedData = result.data;
                  if (scannedData && scannedData.startsWith('0x') && scannedData.length === 42) {
                    setRecipientAddress(scannedData);
                    // 延迟关闭扫码弹窗
                    setTimeout(() => {
                      setScannerModalVisible(false);
                      // 再延迟打开转账弹窗
                      setTimeout(() => {
                        setTransferModalVisible(true);
                        showModalAnimation();
                      }, 500);
                    }, 1000);  // 扫码成功后延迟1秒
                    ToastManager.success({
                      title: '扫码成功',
                      message: '已填入接收地址',
                    });
                  } else {
                    ToastManager.error({
                      title: '无效的二维码',
                      message: '请扫描有效的以太坊地址',
                    });
                  }
                }}
              />
              <View style={styles.scannerOverlay}>
                <View style={styles.scannerFrame} />
              </View>
            </View>
          ) : (
            <View style={styles.noPermissionContainer}>
              <Ionicons name="camera" size={60} color="#8b5cf6" />
              <ThemedText style={styles.noPermissionText}>无相机权限</ThemedText>
              <TouchableOpacity
                onPress={requestPermission}
                style={[styles.modalButton, { backgroundColor: '#8b5cf6', marginTop: 20, paddingHorizontal: 30 }]}
              >
                <ThemedText style={{ color: 'white', fontWeight: '600' }}>请求权限</ThemedText>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>

      {/* 二维码弹窗 */}
      <Modal
        visible={qrCodeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setQrCodeModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.qrModalOverlay}
          activeOpacity={1}
          onPress={() => setQrCodeModalVisible(false)}
        >
          <View style={[styles.qrModalContent, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            <View style={styles.qrModalHeader}>
              <View />
              <TouchableOpacity
                style={styles.qrModalCloseButton}
                onPress={() => setQrCodeModalVisible(false)}
              >
                <Ionicons name="close" size={24} color={isDark ? '#CBD5E0' : '#718096'} />
              </TouchableOpacity>
            </View>

            <View style={styles.qrCodeContainer}>
              <QRCode
                value={currentAddress}
                size={260}
                color={isDark ? '#fff' : '#000'}
                backgroundColor={isDark ? '#2D3748' : '#fff'}
              />
            </View>

            <ThemedText style={[styles.qrAddressText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
              {currentAddress}
            </ThemedText>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 支付密码设置弹窗 */}
      <PaymentPasswordModal
        visible={paymentPasswordSetupModalVisible}
        onClose={() => setPaymentPasswordSetupModalVisible(false)}
        mode={isPasswordSet ? "change" : "setup"}
        onSuccess={() => {
          setPaymentPasswordSetupModalVisible(false);
          ToastManager.success({
            title: isPasswordSet ? '密码修改成功' : '密码设置成功',
            message: isPasswordSet ? '您的支付密码已更新' : '现在可以进行转账操作了'
          });
        }}
      />

      {/* 支付密码验证弹窗 */}
      <PaymentPasswordVerifyModal
        visible={paymentPasswordVerifyModalVisible}
        onClose={() => {
          setPaymentPasswordVerifyModalVisible(false);
          setPendingPasswordOperation(null);
        }}
        onSuccess={handlePasswordVerified}
        title="验证支付密码"
        message={
          pendingPasswordOperation?.operation === 'exportPrivateKey' ? "请输入支付密码以导出私钥" :
            pendingPasswordOperation?.operation === 'exportMnemonic' ? "请输入支付密码以导出助记词" :
              pendingPasswordOperation?.operation === 'deleteAccount' ? "请输入支付密码以删除账户" :
                pendingPasswordOperation?.operation === 'deleteWallet' ? "请输入支付密码以删除钱包" :
                  "请输入您的支付密码以确认转账"
        }
      />

      {/* 更多菜单弹窗 */}
      <Modal
        visible={moreMenuVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setMoreMenuVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setMoreMenuVisible(false)}
        >
          <View style={[styles.moreMenuContainer, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            <View style={styles.moreMenuHeader}>
              <ThemedText style={[styles.moreMenuTitle, { color: isDark ? '#fff' : '#333' }]}>
                更多选项
              </ThemedText>
              <TouchableOpacity
                onPress={() => setMoreMenuVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={20} color={isDark ? '#fff' : '#333'} />
              </TouchableOpacity>
            </View>

            <View style={styles.moreMenuContent}>
              {/* 钱包管理 */}
              {walletMode === 'internal' && (
                <TouchableOpacity
                  onPress={() => {
                    setMoreMenuVisible(false);
                    setAccountsModalVisible(true);
                  }}
                  style={styles.moreMenuItem}
                >
                  <Ionicons name="wallet" size={20} color="#8b5cf6" />
                  <ThemedText style={[styles.moreMenuItemText, { color: isDark ? '#fff' : '#333' }]}>
                    钱包管理
                  </ThemedText>
                  <Ionicons name="chevron-forward" size={16} color={isDark ? '#CBD5E0' : '#718096'} />
                </TouchableOpacity>
              )}

              {/* 连接/断开钱包 */}
              <TouchableOpacity
                onPress={() => {
                  setMoreMenuVisible(false);
                  if (walletMode === 'internal') {
                    // 断开内部钱包
                    const showDisconnectAlert = () => {
                      Alert.alert(
                        '断开内部钱包',
                        '确定要断开内部钱包吗？',
                        [
                          { text: '取消', style: 'cancel' },
                          {
                            text: '确定',
                            onPress: async () => {
                              await setWalletMode('hardware');
                              ToastManager.info({
                                title: '已断开钱包',
                                message: '请连接钱包使用',
                                duration: 2000,
                              });
                            },
                          },
                        ]
                      );
                    };

                    if (Platform.OS === 'android') {
                      setTimeout(showDisconnectAlert, 50);
                    } else {
                      showDisconnectAlert();
                    }
                  } else {
                    // 硬件钱包
                    if (walletConnected) {
                      // 断开硬件钱包
                      setWalletConnected(false);
                      setWalletMode('hardware');
                    } else {
                      // 连接钱包
                      setWalletTypeModalVisible(true);
                    }
                  }
                }}
                style={styles.moreMenuItem}
              >
                <Ionicons
                  name={walletMode === 'internal' ? "log-out" : (walletConnected ? "bluetooth" : "bluetooth-outline")}
                  size={20}
                  color={walletMode === 'internal' || walletConnected ? "#F56565" : "#48BB78"}
                />
                <ThemedText style={[styles.moreMenuItemText, { color: isDark ? '#fff' : '#333' }]}>
                  {walletMode === 'internal' ? '断开钱包' : (walletConnected ? '断开硬件钱包' : '连接钱包')}
                </ThemedText>
                <Ionicons name="chevron-forward" size={16} color={isDark ? '#CBD5E0' : '#718096'} />
              </TouchableOpacity>

              {/* 分割线 */}
              <View style={[styles.moreMenuDivider, { backgroundColor: isDark ? '#4A5568' : '#E2E8F0' }]} />

              {/* 支付密码 */}
              <TouchableOpacity
                onPress={() => {
                  setMoreMenuVisible(false);
                  setPaymentPasswordSetupModalVisible(true);
                }}
                style={styles.moreMenuItem}
              >
                <Ionicons name={isPasswordSet ? "key" : "key-outline"} size={20} color="#6b21a8" />
                <ThemedText style={[styles.moreMenuItemText, { color: isDark ? '#fff' : '#333' }]}>
                  {isPasswordSet ? '修改密码' : '设置密码'}
                </ThemedText>
                <Ionicons name="chevron-forward" size={16} color={isDark ? '#CBD5E0' : '#718096'} />
              </TouchableOpacity>

              {/* 新增：邀请码 */}
              <TouchableOpacity
                onPress={() => {
                  setMoreMenuVisible(false);
                  setManualInvitationVisible(true);
                }}
                style={styles.moreMenuItem}
              >
                <Ionicons name="gift-outline" size={20} color="#059669" />
                <ThemedText style={[styles.moreMenuItemText, { color: isDark ? '#fff' : '#333' }]}>
                  邀请码
                </ThemedText>
                <Ionicons name="chevron-forward" size={16} color={isDark ? '#CBD5E0' : '#718096'} />
              </TouchableOpacity>

            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 邀请码弹框 */}
      <Invitation
        isVisible={showInvitation}
        onClose={() => setShowInvitation(false)}
      />

      {/* 新增：手动打开的邀请码弹框 */}
      <Invitation
        isVisible={manualInvitationVisible}
        onClose={() => setManualInvitationVisible(false)}
        forceShow={true}
      />

      {/* 分享设置弹窗 */}
      <Modal
        visible={shareSettingsVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShareSettingsVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.shareSettingsModal,
              { backgroundColor: isDark ? '#2D3748' : '#fff' }
            ]}
          >
            <View style={styles.shareSettingsHeader}>
              <ThemedText style={[styles.shareSettingsTitle, { color: isDark ? '#fff' : '#333' }]}>
                分享设置
              </ThemedText>
              <TouchableOpacity
                onPress={() => setShareSettingsVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={isDark ? '#fff' : '#333'} />
              </TouchableOpacity>
            </View>

            <View style={styles.shareSettingsContent}>
              {/* 分享标题 */}
              <View style={styles.shareInputGroup}>
                <ThemedText style={[styles.shareInputLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  分享标题
                </ThemedText>
                <TextInput
                  style={[
                    styles.shareTextInput,
                    {
                      backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                      color: isDark ? '#fff' : '#333',
                      borderColor: isDark ? '#4A5568' : '#E2E8F0'
                    }
                  ]}
                  value={shareTitle}
                  onChangeText={setShareTitle}
                  placeholder="输入分享标题"
                  placeholderTextColor={isDark ? '#A0AEC0' : '#718096'}
                />
              </View>

              {/* 分享消息 */}
              <View style={styles.shareInputGroup}>
                <ThemedText style={[styles.shareInputLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  分享消息
                </ThemedText>
                <TextInput
                  style={[
                    styles.shareTextArea,
                    {
                      backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                      color: isDark ? '#fff' : '#333',
                      borderColor: isDark ? '#4A5568' : '#E2E8F0'
                    }
                  ]}
                  value={shareMessage}
                  onChangeText={setShareMessage}
                  placeholder="输入分享消息内容"
                  placeholderTextColor={isDark ? '#A0AEC0' : '#718096'}
                  multiline={true}
                  numberOfLines={3}
                />
              </View>

              {/* 分享链接 */}
              <View style={styles.shareInputGroup}>
                <ThemedText style={[styles.shareInputLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  分享链接
                </ThemedText>
                <TextInput
                  style={[
                    styles.shareTextInput,
                    {
                      backgroundColor: isDark ? '#4A5568' : '#F7FAFC',
                      color: isDark ? '#fff' : '#333',
                      borderColor: isDark ? '#4A5568' : '#E2E8F0'
                    }
                  ]}
                  value={shareUrl}
                  onChangeText={setShareUrl}
                  placeholder="输入要分享的链接"
                  placeholderTextColor={isDark ? '#A0AEC0' : '#718096'}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            <View style={styles.shareSettingsFooter}>
              <TouchableOpacity
                onPress={() => setShareSettingsVisible(false)}
                style={[styles.shareCancelButton, { backgroundColor: isDark ? '#4A5568' : '#E2E8F0' }]}
              >
                <ThemedText style={[styles.shareCancelButtonText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  取消
                </ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={saveShareSettings}
                style={[styles.shareSaveButton, { backgroundColor: '#8b5cf6' }]}
              >
                <ThemedText style={styles.shareSaveButtonText}>
                  保存设置
                </ThemedText>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* 分享类型选择弹窗 */}
      <Modal
        visible={shareTypeModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShareTypeModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.shareTypeModal,
              { backgroundColor: isDark ? '#2D3748' : '#fff' }
            ]}
          >
            <View style={styles.shareTypeHeader}>
              <ThemedText style={[styles.shareTypeTitle, { color: isDark ? '#fff' : '#333' }]}>
                选择下载分享方式
              </ThemedText>
              <TouchableOpacity
                onPress={() => setShareTypeModalVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={isDark ? '#fff' : '#333'} />
              </TouchableOpacity>
            </View>

            <View style={styles.shareTypeContent}>
              {/* 链接分享 */}
              <TouchableOpacity
                onPress={() => {
                  setShareTypeModalVisible(false);
                  handleShare();
                }}
                style={[styles.shareTypeOption, { backgroundColor: isDark ? '#4A5568' : '#F7FAFC' }]}
              >
                <View style={styles.shareTypeIconContainer}>
                  <Ionicons name="link-outline" size={32} color="#8b5cf6" />
                </View>
                <View style={styles.shareTypeTextContainer}>
                  <ThemedText style={[styles.shareTypeOptionTitle, { color: isDark ? '#fff' : '#333' }]}>
                    链接分享
                  </ThemedText>
                  <ThemedText style={[styles.shareTypeOptionDesc, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    分享下载链接到微信、QQ等应用
                  </ThemedText>
                </View>
                <Ionicons name="chevron-forward" size={20} color={isDark ? '#CBD5E0' : '#718096'} />
              </TouchableOpacity>

              {/* 海报分享 */}
              <TouchableOpacity
                onPress={() => {
                  setShareTypeModalVisible(false);
                  handlePosterShare();
                }}
                style={[styles.shareTypeOption, { backgroundColor: isDark ? '#4A5568' : '#F7FAFC' }]}
              >
                <View style={styles.shareTypeIconContainer}>
                  <Ionicons name="image-outline" size={32} color="#059669" />
                </View>
                <View style={styles.shareTypeTextContainer}>
                  <ThemedText style={[styles.shareTypeOptionTitle, { color: isDark ? '#fff' : '#333' }]}>
                    海报分享
                  </ThemedText>
                  <ThemedText style={[styles.shareTypeOptionDesc, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    分享精美海报图片到社交平台
                  </ThemedText>
                </View>
                <Ionicons name="chevron-forward" size={20} color={isDark ? '#CBD5E0' : '#718096'} />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  header: {
    ...TITLE_HEIGHT_CONFIG,
  },
  walletIcon: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 35,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  walletSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
  },
  content: {
    flex: 1,
    paddingTop: 60,
  },
  walletCard: {
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginHorizontal: 20,
    marginBottom: 12,
    marginTop: 0,
    minHeight: 220,
    paddingVertical: 15,
    paddingHorizontal: 15,
  },
  walletInfo: {
    minHeight: 190,
  },
  addressSection: {
    marginBottom: 20,
    minHeight: 100,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  addressLabel: {
    fontSize: 14,
    marginLeft: 8,
    fontWeight: '600',
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  addressText: {
    fontSize: Platform.select({
      ios: 18,
      android: 16,
    }),
    fontWeight: Platform.select({
      ios: 'bold',
      android: '600',
    }),
    fontFamily: getMonospaceFont(),
  },
  copyButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  qrButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addressActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  fullAddress: {
    fontSize: Platform.select({
      ios: 11,
      android: 10,
    }),
    fontFamily: getMonospaceFont(),
    opacity: 0.6,
    letterSpacing: -0.5,
  },
  balanceSection: {
    flex: 1,
    minHeight: 110,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  balanceChainImage: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  balanceLabel: {
    fontSize: 14,
    marginLeft: 8,
    fontWeight: '600',
    flex: 1,
  },
  refreshButton: {
    backgroundColor: 'transparent',
    padding: 5,
  },
  walletBalanceContainer: {
    flexDirection: 'column',
    paddingLeft: 10,
  },
  balanceAmountContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 15,
  },
  balanceAmount: {
    fontSize: 28, // 从32减小到28
    fontWeight: 'bold',
    fontFamily: 'monospace',
    lineHeight: 36, // 相应调整行高
  },
  balanceAmountSymbol: {
    fontSize: 18, // 从20减小到18
    fontWeight: 'bold',
    fontFamily: 'monospace',
    lineHeight: 36, // 与balanceAmount保持一致
  },
  balanceAmountRmb: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginTop: 4,
  },
  chainAssetsLabel: {
    fontSize: 14,
    fontWeight: '400',
    marginTop: 8,
  },
  balanceUnitHint: {
    fontSize: 10,
    fontWeight: '400',
    fontFamily: 'monospace',
    marginLeft: 5,
    opacity: 0.7,
  },
  balanceLoadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  lastUpdate: {
    fontSize: 12,
    textAlign: 'right',
    marginRight: 10,
    marginTop: 15,
  },
  statusCard: {
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginHorizontal: 20,
    marginBottom: 12,
    paddingVertical: 15,
    paddingHorizontal: 15,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Platform.OS === 'android' ? 7 : 10,
    paddingVertical: Platform.OS === 'android' ? 4 : 5,
    borderRadius: 12,
    gap: 4,
  },
  connectButtonText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '600',
  },
  internalWalletButtons: {
    flexDirection: 'row',
    gap: 6,
  },
  totalAssetsSection: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    marginBottom: 12,
  },
  totalAssetsContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  totalAssetsLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  totalAssetsValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  chainCard: {
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginHorizontal: 20,
    marginBottom: 12,
    paddingVertical: 15,
    paddingHorizontal: 15,
  },
  chainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  chainTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  chainSelector: {
    paddingVertical: 5,
  },
  chainOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  chainOptionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  chainOptionImage: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  // 硬件钱包Modal样式
  hardwareWalletModal: {
    borderRadius: 20,
    padding: 24,
    marginHorizontal: 32,
    alignItems: 'center',
    minHeight: 300,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
    position: 'relative',
  },
  hardwareWalletCloseButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  hardwareWalletIcon: {
    width: 60,
    height: 60,
    borderRadius: 40,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    marginLeft: -35,
  },
  hardwareWalletButtonsRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 30,
    gap: 12,
  },
  hardwareWalletButtonLeft: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hardwareWalletButtonRight: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hardwareWalletButtonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '600',
  },
  walletTypeModal: {
    borderRadius: 20,
    padding: 24,
    paddingBottom: 32,
    marginHorizontal: 20,
    maxWidth: 600,
    width: '90%',
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  modalCloseButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 30,
  },
  modalSubtitle: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  walletTypeOptions: {
    flexDirection: 'row',
    gap: 16,
  },
  walletTypeOption: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 2,
    minHeight: 260,
    overflow: 'hidden',
  },
  walletTypeContent: {
    padding: 20,
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  walletTypeIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  walletTypeTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  walletTypeDescription: {
    fontSize: 14,
    textAlign: 'center',
  },
  walletTypeNote: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  assetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 15,
  },
  assetButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  devButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  assetTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletTitleSection: {
    marginTop: Platform.OS === 'ios' ? 15 : 5,  // 安卓再向上移动10像素
    marginBottom: 15,
    marginHorizontal: 20,
  },
  walletTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleLeftContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleRightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shareButton: {
    padding: 8,
    borderRadius: 20,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 36,
    minHeight: 36,
  },
  moreButton: {
    padding: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: -8,
  },
  moreButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  activityBannerContainer: {
    marginHorizontal: 20, // 容器边距
    marginBottom: 15,
    overflow: 'hidden', // 防止内容溢出
  },
  connectionStatusSection: {
    marginBottom: 15,
  },
  connectionStatusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  connectionStatusText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  divider: {
    height: 1,
    marginHorizontal: 20,
    marginVertical: 20,
  },
  passwordButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  importButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  testButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  testButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  clearPasswordButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  clearPasswordButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  importButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  tokenCard: {
    borderRadius: 16,
    marginHorizontal: 20,
    marginBottom: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  tokenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tokenInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tokenIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginRight: 12,
  },
  tokenImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  tokenName: {
    fontSize: 16,
    fontWeight: '600',
  },
  tokenSymbol: {
    fontSize: 12,
    marginTop: 2,
  },
  tokenBalance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  balanceContainer: {
    alignItems: 'flex-end',
  },
  balanceText: {
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  tokenBalanceCny: {
    fontSize: 11,
    fontWeight: '400',
    marginTop: 2,
    fontFamily: 'monospace',
  },
  balanceCnyText: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  transferTokenButton: {
    padding: 6,
  },
  txDataCard: {
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginHorizontal: 20,
    marginBottom: 20,
    paddingVertical: 15,
  },
  txDataScroll: {
    maxHeight: 200,
    marginVertical: 10,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 8,
    padding: 10,
  },
  txDataText: {
    fontSize: 12,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
  clearButton: {
    marginTop: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  // modalOverlay: {
  //   flex: 1,
  //   backgroundColor: 'rgba(0, 0, 0, 0.6)',
  //   justifyContent: 'center',
  //   alignItems: 'center',
  // },
  modalContent: {
    width: '85%',
    borderRadius: 15,
    padding: 20,
  },
  importModalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 15,
    padding: 20,
  },
  txModalContent: {
    width: '90%',
    maxHeight: '75%',
    borderRadius: 15,
    padding: 20,
  },
  inputContainer: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  addressInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: 'monospace',
  },
  infoInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  fetchButton: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 8,
  },
  fetchButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  tokenInfoContainer: {
    marginVertical: 10,
  },
  txDescription: {
    fontSize: 14,
    marginBottom: 15,
    textAlign: 'center',
    lineHeight: 20,
  },
  txModalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 15,
  },
  emptyCard: {
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginHorizontal: 20,
    marginBottom: 20,
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 6,
    textAlign: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 15,
  },
  addressInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 10,
  },
  scanButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 10,
  },
  amountInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  maxButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  maxButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  tokenBalanceInfo: {
    fontSize: 14,
    marginBottom: 15,
    textAlign: 'center',
  },
  toastContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginHorizontal: 20,
    minHeight: 60,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 6,
  },
  toastText1: {
    color: 'white',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  toastText2: {
    color: 'white',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 2,
    opacity: 0.9,
  },
  disconnectedSection: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
    marginBottom: 20,
  },
  disconnectedTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 5,
    marginBottom: 5,
  },
  disconnectedText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  bottomSpacing: {
    height: Platform.OS === 'android' ? 25 : 25,  // 安卓增加30像素
  },
  qrModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrModalContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  qrModalHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 10,
  },
  qrModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  qrModalCloseButton: {
    padding: 4,
  },
  qrCodeContainer: {
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 20,
  },
  qrAddressText: {
    fontSize: 12,
    fontFamily: 'monospace',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 10,
  },
  qrCopyButton: {
    borderRadius: 8,
  },
  scannerContainer: {
    flex: 1,
    backgroundColor: 'black',
  },
  scannerHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    zIndex: 1,
  },
  scannerCloseButton: {
    position: 'absolute',
    left: 20,
    top: 50,
    padding: 10,
  },
  scannerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  camera: {
    flex: 1,
  },
  scannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#8b5cf6',
    borderRadius: 10,
    backgroundColor: 'transparent',
  },
  noPermissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noPermissionText: {
    color: 'white',
    fontSize: 16,
    marginTop: 20,
  },
  // 更多菜单样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  moreMenuContainer: {
    width: '80%',
    maxWidth: 300,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  moreMenuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  moreMenuTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  closeButton: {
    padding: 4,
  },
  moreMenuContent: {
    paddingVertical: 10,
  },
  moreMenuDivider: {
    height: 1,
    marginVertical: 12,
    marginHorizontal: 15,
  },
  moreMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    gap: 12,
  },
  moreMenuItemText: {
    fontSize: 16,
    flex: 1,
  },
  // 分享设置弹窗样式
  shareSettingsModal: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  shareSettingsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  shareSettingsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  shareSettingsContent: {
    marginBottom: 20,
  },
  shareInputGroup: {
    marginBottom: 16,
  },
  shareInputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  shareTextInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  shareTextArea: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  shareSettingsFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  shareCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  shareCancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  shareSaveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  shareSaveButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  // 分享类型选择弹窗样式
  shareTypeModal: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  shareTypeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  shareTypeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  shareTypeContent: {
    marginBottom: 20,
  },
  shareTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  shareTypeIconContainer: {
    marginRight: 16,
  },
  shareTypeTextContainer: {
    flex: 1,
  },
  shareTypeOptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  shareTypeOptionDesc: {
    fontSize: 14,
  },
  shareTypeFooter: {
    alignItems: 'center',
  },
});