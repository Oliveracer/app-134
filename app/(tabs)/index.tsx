import { StyleSheet, ScrollView, View, Alert, Modal, TextInput, TouchableOpacity, Animated, Platform, RefreshControl, Share, FlatList, Linking } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ToastManager } from '../../utils/toast';
import { getAppVersion } from '../../utils/versionUtils';
import { versionManager, UpdateInfo } from '../../utils/versionManager';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as IntentLauncher from 'expo-intent-launcher';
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
import { getCryptoPrices, formatCNYPrice, calculateTokenValueCNY, type CryptoPrice } from '@/utils/cryptoPrice';
import { Invitation, shouldShowInvitation, shouldShowInvitationForAddress } from '@/components/Invitation';
import { Asset } from 'expo-asset';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { ActivityBanner } from '@/components/ActivityBanner';
import { ACTIVITY_BANNERS } from '@/constants/banners';
import { ShareIcon } from '@/components/TabIcons';
import ChainSelectionModal from '@/components/ChainSelectionModal';
// 使用全局钱包地址，不再硬编码
const STORAGE_KEY = 'imported_tokens';

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { walletConnected, setWalletConnected, walletMode, setWalletMode, currentAddress, getAccount, removeAccount, removeMnemonicWallet } = useWallet();
  const { isPasswordSet, isPasswordVerified, resetPasswordVerification } = usePaymentPassword();
  const routerNav = useRouter();
  const searchParams = useGlobalSearchParams();
  // 钱包是否可用（硬件钱包已连接 或 使用内部钱包）
  const isWalletAvailable = walletConnected || walletMode === 'internal';
  const [showInvitation, setShowInvitation] = useState(false);
  const [manualInvitationVisible, setManualInvitationVisible] = useState(false);
  const [hasUpdateNotification, setHasUpdateNotification] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDownloadProgress, setShowDownloadProgress] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  // 版本检测和更新通知
  useEffect(() => {
    const checkVersionOnStart = async () => {
      try {
        // 检查是否有更新通知
        const hasNotification = await versionManager.hasUpdateNotification();
        setHasUpdateNotification(hasNotification);

        // 检查是否需要检查更新（每次打开应用都检测）
        const shouldCheck = await versionManager.shouldCheckForUpdate(0);
        if (shouldCheck) {
          const result = await versionManager.silentCheckForUpdate();
          if (result.hasUpdate && result.updateInfo) {
            setHasUpdateNotification(true);
            setUpdateInfo(result.updateInfo);
          }
        }
      } catch (error) {
        console.error('版本检测失败:', error);
      }
    };

    checkVersionOnStart();
  }, []);
  const [selectedChain, setSelectedChain] = useState('life');
  const [tokens, setTokens] = useState<Record<string, TokenInfo[]>>({});
  const [tokenCnyValues, setTokenCnyValues] = useState<Record<string, string>>({});
  const [cryptoPrices, setCryptoPrices] = useState<Record<string, CryptoPrice>>({});
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [tokenSelectModalVisible, setTokenSelectModalVisible] = useState(false);
  const [contractAddress, setContractAddress] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [selectedToken, setSelectedToken] = useState<TokenInfo | null>(null);
  const [selectedTokenType, setSelectedTokenType] = useState<'native' | 'usdt'>('native');
  const [transactionData, setTransactionData] = useState<any>(null);
  const [txModalVisible, setTxModalVisible] = useState(false);
  const [importedTokenInfo, setImportedTokenInfo] = useState<TokenInfo | null>(null);
  const [loadingTokenInfo, setLoadingTokenInfo] = useState(false);
  const [customTokens, setCustomTokens] = useState<Record<string, TokenInfo[]>>({});
  const [hardwareWalletModalVisible, setHardwareWalletModalVisible] = useState(false);
  const [walletTypeModalVisible, setWalletTypeModalVisible] = useState(false);
  const [accountsModalVisible, setAccountsModalVisible] = useState(false);
  const [fromBackupButton, setFromBackupButton] = useState(false);
  const [createAccountModalVisible, setCreateAccountModalVisible] = useState(false);
  const [createMnemonicModalVisible, setCreateMnemonicModalVisible] = useState(false);
  const [qrCodeModalVisible, setQrCodeModalVisible] = useState(false);
  const [scannerModalVisible, setScannerModalVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  // 支付密码相关弹窗
  const [paymentPasswordSetupModalVisible, setPaymentPasswordSetupModalVisible] = useState(false);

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

  // NFT相关状态
  const [activeNFTTab, setActiveNFTTab] = useState<'assets' | 'nft'>('assets');
  const [collections, setCollections] = useState<any[]>([]);
  const [userNFTs, setUserNFTs] = useState<any[]>([]);
  const [loadingCollections, setLoadingCollections] = useState(false);
  const [loadingNFTs, setLoadingNFTs] = useState(false);
  const [refreshingCollections, setRefreshingCollections] = useState(false);
  const [refreshingNFTs, setRefreshingNFTs] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState<any>(null);
  const [selectedNFT, setSelectedNFT] = useState<any>(null);
  const [purchaseModalVisible, setPurchaseModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [referralCode, setReferralCode] = useState('');

  // 更多菜单弹窗
  const [moreMenuVisible, setMoreMenuVisible] = useState(false);
  const [chainDropdownVisible, setChainDropdownVisible] = useState(false);
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [transactionHistoryModalVisible, setTransactionHistoryModalVisible] = useState(false);
  const [transactionTotal, setTransactionTotal] = useState(0);

  // 监听密码设置弹窗状态变化
  useEffect(() => {
  }, [paymentPasswordSetupModalVisible]);

  // 监听交易历史总数变化
  useEffect(() => {
    if (transactionHistoryRef.current) {
      const total = transactionHistoryRef.current.getTotalTransactions?.() || 0;
      setTransactionTotal(total);
    }
  }, [transactionHistoryModalVisible]);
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
  const scrollViewRef = useRef<ScrollView>(null);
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
        token.address && importedTokenInfo.address &&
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
      if (importedTokenInfo.address) {
        const updatedCustomTokens = { ...customTokens };
        if (!updatedCustomTokens[selectedChain]) {
          updatedCustomTokens[selectedChain] = [];
        }
        updatedCustomTokens[selectedChain].push(importedTokenInfo);

        // 保存到本地存储
        await saveCustomTokens(updatedCustomTokens);
        setCustomTokens(updatedCustomTokens);
      }

      // 获取余额并更新代币列表
      if (importedTokenInfo.address) {
        const balance = await getTokenBalance(selectedChain, importedTokenInfo.address, currentAddress, importedTokenInfo.decimals);

        setTokens(prev => ({
          ...prev,
          [selectedChain]: [
            ...prev[selectedChain],
            { ...importedTokenInfo, balance }
          ]
        }));
      }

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
                  setSelectedTokenType('native');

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
                  setSelectedTokenType('native');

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


  // 检查更新函数
  const handleCheckUpdate = async () => {
    try {
      // 显示检查更新提示
      ToastManager.show('正在检查更新...', 'info');

      // 调用版本管理器检查更新
      const result = await versionManager.checkForUpdate();

      if (result.hasUpdate && result.updateInfo) {
        // 有新版本，显示更新详情弹窗
        setUpdateInfo(result.updateInfo);
        setShowUpdateModal(true);
        setHasUpdateNotification(true);
      } else if (result.error) {
        // 网络错误，显示错误提示
        ToastManager.show(result.error, 'error');
      } else {
        // 已是最新版本
        ToastManager.show('已是最新版本', 'success');
        setHasUpdateNotification(false);
        await versionManager.clearUpdateNotification();
      }
    } catch (error) {
      console.error('检查更新失败:', error);

      // 如果API调用失败，提供备用方案
      Alert.alert(
        '检查更新失败',
        '无法连接到更新服务器，您可以手动检查更新',
        [
          { text: '取消', style: 'cancel' },
          {
            text: '手动检查',
            onPress: () => {
              if (Platform.OS === 'android') {
                Linking.openURL('https://life-mainnet.com/download');
              } else {
                Linking.openURL('https://apps.apple.com/app/lifechain');
              }
            }
          }
        ]
      );
    }
  };

  // 处理更新逻辑 - 直接下载并安装APK
  const handleUpdate = async (updateInfo: UpdateInfo) => {
    try {
      if (Platform.OS === 'android' && updateInfo.downloadUrl) {
        await downloadAndInstallAPK(updateInfo.downloadUrl);
      } else if (updateInfo.appStoreUrl) {
        ToastManager.show('正在跳转到应用商店...', 'info');
        await Linking.openURL(updateInfo.appStoreUrl);
      } else {
        ToastManager.show('暂无下载链接', 'error');
      }
    } catch (error) {
      console.error('更新失败:', error);
      ToastManager.show('更新失败，请稍后重试', 'error');
    }
  };

  // 下载并安装APK（带进度条）
  const downloadAndInstallAPK = async (downloadUrl: string) => {
    try {
      // 显示下载进度弹窗
      setShowDownloadProgress(true);
      setDownloadProgress(0);

      // 生成文件名和路径
      const fileName = `life-update-${Date.now()}.apk`;
      const cacheDir = (FileSystem as any).cacheDirectory;
      const fileUri = cacheDir + fileName;

      console.log('开始下载APK:', downloadUrl);
      console.log('保存路径:', fileUri);

      // 使用带进度回调的下载
      const downloadResult = await FileSystem.downloadAsync(
        downloadUrl,
        fileUri,
        {
          progressCallback: (progress: any) => {
            const progressPercent = Math.round((progress.totalBytesWritten / progress.totalBytesExpectedToWrite) * 100);
            setDownloadProgress(progressPercent);
            console.log(`下载进度: ${progressPercent}%`);
          }
        } as any
      );

      console.log('下载结果:', downloadResult);

      if (downloadResult.status === 200) {
        setDownloadProgress(100);
        ToastManager.show('下载完成，准备安装...', 'success');

        // 等待一下让用户看到100%进度
        setTimeout(async () => {
          setShowDownloadProgress(false);

          try {
            // Android: 使用 Intent 直接调起系统安装器
            if (Platform.OS === 'android') {
              // 方法1: 尝试使用 getContentUriAsync
              try {
                const contentUri = await (FileSystem as any).getContentUriAsync(fileUri);
                console.log('Content URI:', contentUri);

                await (IntentLauncher as any).startActivityAsync((IntentLauncher as any).ActivityAction.VIEW, {
                  data: contentUri,
                  type: 'application/vnd.android.package-archive',
                  flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
                });

                ToastManager.show('已调用系统安装器', 'info');
              } catch (contentUriError) {
                console.log('Content URI方法失败，尝试直接文件路径:', contentUriError);

                // 方法2: 使用直接文件路径
                await (IntentLauncher as any).startActivityAsync((IntentLauncher as any).ActivityAction.VIEW, {
                  data: `file://${fileUri}`,
                  type: 'application/vnd.android.package-archive',
                  flags: 1,
                });

                ToastManager.show('已调用系统安装器', 'info');
              }
            } else {
              // iOS 或其它平台兜底（理论上不会走到）
              await Sharing.shareAsync(fileUri, {
                mimeType: 'application/vnd.android.package-archive',
                dialogTitle: '安装应用更新'
              });
            }
          } catch (installError) {
            console.error('安装失败:', installError);
            ToastManager.show('安装失败，请手动安装APK文件', 'error');

            // 不再回退到浏览器，而是提示用户手动安装
            Alert.alert(
              '安装失败',
              '自动安装失败，请手动安装下载的APK文件。\n\n文件位置：' + fileUri,
              [
                { text: '确定', style: 'default' }
              ]
            );
          }
        }, 1000);
      } else {
        throw new Error(`下载失败，状态码: ${downloadResult.status}`);
      }
    } catch (error) {
      console.error('下载安装APK失败:', error);
      setShowDownloadProgress(false);
      ToastManager.show('下载失败，请检查网络连接', 'error');

      // 不再回退到浏览器，而是提示用户手动下载
      Alert.alert(
        '下载失败',
        'APK下载失败，请检查网络连接后重试，或手动下载APK文件。\n\n下载链接：' + downloadUrl,
        [
          { text: '确定', style: 'default' }
        ]
      );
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

  // 获取链图标
  const getChainIcon = (chainKey: string) => {
    switch (chainKey.toLowerCase()) {
      case 'life':
        return require('@/assets/pic/life.png');
      case 'eth':
      case 'ethereum':
        return require('@/assets/pic/eth.png');
      case 'bnb':
      case 'bsc':
        return require('@/assets/pic/bnb.png');
      default:
        return require('@/assets/pic/life.png'); // 默认使用LIF图标
    }
  };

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

  // NFT相关函数
  const fetchCollections = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshingCollections(true);
    } else {
      setLoadingCollections(true);
    }

    try {
      const response = await fetch('https://life-mainnet.com/nft/v1/wallet/collections/active', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Wallet-Address': currentAddress || '',
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('首页NFT API响应:', data);
        if (data.success) {
          console.log('首页NFT集合数据:', data.data.collections);
          setCollections(data.data.collections || []);
        } else {
          console.log('首页NFT API返回失败:', data.message);
        }
      } else {
        console.log('首页NFT API请求失败:', response.status);
      }
    } catch (error) {
      console.error('获取NFT集合失败:', error);
    } finally {
      setLoadingCollections(false);
      setRefreshingCollections(false);
    }
  };

  const fetchUserNFTs = async (isRefresh = false) => {
    if (!currentAddress) return;

    if (isRefresh) {
      setRefreshingNFTs(true);
    } else {
      setLoadingNFTs(true);
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/wallet/users/${currentAddress}/nfts`,
        {
          headers: {
            'X-Wallet-Address': currentAddress,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setUserNFTs(data.data.nfts || []);
        }
      }
    } catch (error) {
      console.error('获取用户NFT失败:', error);
    } finally {
      setLoadingNFTs(false);
      setRefreshingNFTs(false);
    }
  };

  // NFT渲染组件
  const renderCollectionCard = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.nftCollectionCard}
      onPress={() => {
        setSelectedCollection(item);
        setPurchaseModalVisible(true);
      }}
    >
      <View style={styles.nftImageContainer}>
        <Image
          source={{ uri: item.image_url || 'https://via.placeholder.com/300' }}
          style={styles.nftCollectionImage}
          resizeMode="cover"
        />
      </View>
      <View style={styles.nftCollectionInfo}>
        <ThemedText style={styles.nftListTitle} numberOfLines={1}>
          {item.name}
        </ThemedText>
        <ThemedText style={styles.nftCollectionPrice}>
          {item.price && parseFloat(item.price).toFixed(3)} USDT
        </ThemedText>
        <View style={styles.nftCollectionStats}>
          <ThemedText style={styles.nftCollectionStat}>
            剩余: {item.available_supply}/{item.total_supply}
          </ThemedText>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderUserNFTCard = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.nftCard}
      onPress={() => {
        setSelectedNFT(item);
        setDetailModalVisible(true);
      }}
    >
      <View style={styles.nftImageContainer}>
        <Image
          source={{ uri: item.image_url || 'https://via.placeholder.com/300' }}
          style={styles.nftImage}
          resizeMode="cover"
        />
      </View>
      <View style={styles.nftInfo}>
        <ThemedText style={styles.nftName} numberOfLines={1}>
          {item.collection_name} #{item.sequence_id}
        </ThemedText>
        <ThemedText style={styles.nftDesc} numberOfLines={2}>
          {item.collection_description}
        </ThemedText>
      </View>
    </TouchableOpacity>
  );

  // 监听地址变化，获取推荐人信息
  useEffect(() => {
    if (currentAddress && isWalletAvailable) {
      fetchUserReferrerInfo();
      // 获取NFT数据
      fetchCollections();
      fetchUserNFTs();
    }
  }, [currentAddress, isWalletAvailable]);

  // 监听页面焦点变化，刷新NFT数据
  useEffect(() => {
    const handleFocus = () => {
      if (currentAddress && isWalletAvailable) {
        fetchUserNFTs();
        fetchCollections();
      }
    };

    // 当组件挂载时刷新一次
    handleFocus();

    // 设置定时器定期刷新NFT数据
    const interval = setInterval(handleFocus, 30000); // 30秒刷新一次

    return () => clearInterval(interval);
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
        ref={scrollViewRef}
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
          {/* 用户头像区域 */}
          <View style={styles.userAvatarSection}>
            <View style={styles.userAvatarContainer}>
              <View style={styles.leftSection}>
                <TouchableOpacity
                  onPress={() => {
                    console.log('More button clicked');
                    setMoreMenuVisible(true);
                  }}
                  style={styles.userAvatar}
                >
                  <View style={styles.customGridIcon}>
                    <View style={styles.gridRow}>
                      <View style={styles.gridSquare} />
                      <View style={styles.gridSquare} />
                    </View>
                    <View style={styles.gridRow}>
                      <View style={styles.gridSquare} />
                      <View style={styles.gridSquare} />
                    </View>
                  </View>
                </TouchableOpacity>
                <View style={styles.searchContainer}>
                  <Ionicons name="search" size={11} color="#788180" style={styles.searchIcon} />
                  <ThemedText style={styles.searchPlaceholder}>ETH/USDT</ThemedText>
                </View>
                <TouchableOpacity
                  style={styles.copyIconContainer}
                  onPress={() => setScannerModalVisible(true)}
                  activeOpacity={0.8}
                >
                  <View style={styles.scanIconWrapper}>
                    <Ionicons name="scan" size={14} color="#0A130F" weight="bold" />
                  </View>
                </TouchableOpacity>
              </View>
              <View style={styles.userAvatarActions}>
                <TouchableOpacity
                  onPress={() => setShareTypeModalVisible(true)}
                  onLongPress={openShareSettings}
                  style={styles.shareButtonWrapper}
                >
                  <View style={styles.shareIconWrapper}>
                    <ShareIcon size={16} />
                  </View>
                </TouchableOpacity>

                {/* 链切换按钮 */}
                <View style={styles.chainButtonContainer}>
                  <TouchableOpacity
                    style={styles.chainButtonWrapper}
                    onPress={() => setChainDropdownVisible(true)}
                  >
                    <View style={styles.chainIconWrapper}>
                      <Image
                        source={getChainImage(selectedChain)}
                        style={styles.chainIconImage}
                        contentFit="contain"
                      />
                    </View>
                  </TouchableOpacity>

                </View>
              </View>
            </View>
          </View>

          {/* 新的钱包余额显示区域 */}
          <View style={styles.newWalletBalanceSection}>
            <View style={styles.walletBalanceHeader}>
              <ThemedText style={styles.walletBalanceTitle}>
                我的钱包
              </ThemedText>
              <Ionicons name="chevron-down" size={16} color="#000" />
            </View>

            <View style={styles.walletBalanceContent}>
              <View style={styles.balanceDisplayContainer}>
                <ThemedText style={styles.newBalanceAmount}>
                  {balanceVisible ? formatCNYPrice(displayValue) : '****'}
                </ThemedText>
                <TouchableOpacity
                  style={styles.eyeIconContainer}
                  onPress={() => setBalanceVisible(!balanceVisible)}
                >
                  <Ionicons
                    name={balanceVisible ? "eye" : "eye-off"}
                    size={20}
                    color="#999"
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.rechargeButton}
                onPress={() => routerNav.push('/new-page')}
              >
                <ThemedText style={styles.rechargeButtonText}>
                  去充值
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>

          {/* 功能按钮区域 */}
          <View style={styles.functionButtonsSection}>
            <View style={styles.functionButtonsContainer}>
              {/* 转账按钮 */}
              <TouchableOpacity
                style={styles.functionButton}
                onPress={() => {
                  // 直接打开转账弹框，默认使用当前主币
                  const defaultToken = {
                    symbol: currentChain.symbol,
                    name: currentChain.name,
                    address: '0x0000000000000000000000000000000000000000',
                    decimals: 18,
                    balance: currentTokens.find(t => t.symbol === currentChain.symbol)?.balance || '0',
                    logo: currentChain.logo || currentChain.icon
                  };
                  setSelectedToken(defaultToken);
                  setSelectedTokenType('native');
                  setTransferModalVisible(true);
                }}
              >
                <View style={styles.functionButtonIcon}>
                  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M7 6L4 9.27273H20M17 18L20 14.7273H4"
                      stroke="#0A130F"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <Path
                      d="M17 17.9998L20 14.7271H4"
                      stroke="#21C161"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </View>
                <ThemedText style={styles.functionButtonText}>转账</ThemedText>
              </TouchableOpacity>

              {/* 收款按钮 */}
              <TouchableOpacity
                style={styles.functionButton}
                onPress={() => setQrCodeModalVisible(true)}
              >
                <View style={styles.functionButtonIcon}>
                  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M8.48 12.9599L4 12.9601L12.32 20L20 12.9601H16.16V4.00024L8.48 4V12.9599Z"
                      stroke="#0A130F"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                    <Path
                      d="M4 12.9602L12.32 20.0001L20 12.9602"
                      stroke="#21C161"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </View>
                <ThemedText style={styles.functionButtonText}>收款</ThemedText>
              </TouchableOpacity>

              {/* 交易历史按钮 */}
              <TouchableOpacity
                style={styles.functionButton}
                onPress={() => {
                  // 打开交易历史弹框
                  setTransactionHistoryModalVisible(true);
                }}
              >
                <View style={styles.functionButtonIcon}>
                  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M21.0047 12C21.0047 16.9706 16.9742 21 12.0023 21C7.03048 21 3 16.9706 3 12C3 7.02944 7.03048 3 12.0023 3C15.3345 3 18.2438 4.80989 19.8003 7.5M18.5351 12.9877L20.7857 10.7377L23.0363 12.9877"
                      stroke="#0A130F"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <Path
                      d="M14.875 14.3291L11.5 13.2041V8.5"
                      stroke="#21C161"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </View>
                <ThemedText style={styles.functionButtonText}>交易历史</ThemedText>
              </TouchableOpacity>


              {/* 更多按钮 */}
              <TouchableOpacity
                style={styles.functionButton}
                onPress={() => setMoreMenuVisible(true)}
              >
                <View style={styles.functionButtonIcon}>
                  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <Rect
                      x="4.00007"
                      y="5.24292"
                      width="6"
                      height="6"
                      rx="1"
                      stroke="#0A130F"
                      strokeWidth="1.6"
                    />
                    <Rect
                      x="17.0001"
                      y="4.00024"
                      width="6"
                      height="6"
                      rx="1"
                      transform="rotate(45 17.0001 4.00024)"
                      stroke="#0A130F"
                      strokeWidth="1.6"
                    />
                    <Rect
                      x="14.0001"
                      y="14.2429"
                      width="6"
                      height="6"
                      rx="1"
                      stroke="#0A130F"
                      strokeWidth="1.6"
                    />
                    <Path
                      d="M4.00007 17.0002C4.00007 15.3434 5.34321 14.0002 7.00007 14.0002V14.0002C8.65692 14.0002 10.0001 15.3434 10.0001 17.0002V17.0002C10.0001 18.6571 8.65692 20.0002 7.00007 20.0002V20.0002C5.34321 20.0002 4.00007 18.6571 4.00007 17.0002V17.0002Z"
                      stroke="#21C161"
                      strokeWidth="1.6"
                    />
                  </Svg>
                  {/* 更新通知红点 */}
                  {hasUpdateNotification && (
                    <View style={styles.updateNotificationDot} />
                  )}
                </View>
                <ThemedText style={styles.functionButtonText}>更多</ThemedText>
              </TouchableOpacity>
            </View>
          </View>

          {/* 轮播图容器 */}
          <ActivityBanner
            banners={ACTIVITY_BANNERS}
            autoPlayInterval={5000}
            currentWalletAddress={currentAddress || ''}
            walletName="我的钱包"
            onOpenAccountsModal={() => {
              setFromBackupButton(true);
              setAccountsModalVisible(true);
            }}
          />

          {/* 资产模块 */}
          <View style={styles.assetsModule}>
            {/* 标签页切换 */}
            <View style={styles.assetsTabs}>
              <View style={styles.assetsTabsLeft}>
                <TouchableOpacity
                  style={[styles.assetsTab, activeNFTTab === 'assets' ? styles.assetsTabActive : null]}
                  onPress={() => setActiveNFTTab('assets')}
                >
                  <ThemedText style={activeNFTTab === 'assets' ? styles.assetsTabTextActive : styles.assetsTabText}>资产</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.assetsTab, activeNFTTab === 'nft' ? styles.assetsTabActive : null]}
                  onPress={() => setActiveNFTTab('nft')}
                >
                  <ThemedText style={activeNFTTab === 'nft' ? styles.assetsTabTextActive : styles.assetsTabText}>NFT</ThemedText>
                </TouchableOpacity>
              </View>
              <View style={styles.assetsTabsRight}>
                <TouchableOpacity style={styles.searchIcon}>
                  <Ionicons name="search-outline" size={20} color="#000" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.addIcon}
                  onPress={() => setImportModalVisible(true)}
                >
                  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <Circle cx="15.5" cy="12.5" r="7.7" fill="white" stroke="#0A130F" strokeWidth="1.6" />
                    <Path d="M11.7222 12.5L19.2778 12.5" stroke="#0A130F" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    <Path d="M15.5 8.72223L15.5 16.2778" stroke="#0A130F" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </TouchableOpacity>
              </View>
            </View>

            {/* 分割线 */}
            <View style={styles.assetsDivider} />

            {/* 内容区域 */}
            {activeNFTTab === 'assets' ? (
              // 资产列表
              currentTokens.length === 0 ? (
                <View style={styles.emptyAssetsContainer}>
                  <Svg width="125" height="125" viewBox="0 0 125 125" fill="none">
                    <Path d="M74.3846 43.159C69.4815 43.0816 65.5475 39.0844 65.5475 34.1812C65.5475 29.277 69.4815 25.2809 74.3846 25.2035C75.5131 25.2023 76.6311 25.4191 77.6776 25.8422C77.6612 25.6312 77.653 25.418 77.653 25.2035C77.6155 22.3418 79.1213 19.6816 81.5928 18.2402C84.0643 16.7988 87.1206 16.7988 89.5932 18.2402C92.0647 19.6816 93.5694 22.3418 93.5331 25.2035C93.5342 26.2441 93.335 27.2742 92.946 28.2398C94.1776 27.4887 95.5932 27.0914 97.0358 27.0938C101.439 27.1395 104.983 30.723 104.983 35.127C104.983 39.5297 101.439 43.1133 97.0358 43.159H74.3846Z" fill="#2DADAD" />
                    <Path d="M10.7834 94.2981C10.7834 94.2981 6.42406 75.4895 10.378 72.2715C14.3307 69.0536 18.3069 76.0673 18.3069 76.0673C18.3069 76.0673 13.3041 59.0153 19.1881 57.3606C25.0721 55.7059 29.0834 72.8809 29.0834 72.8809C29.0834 72.8809 27.567 61.7915 33.1663 60.7262C38.7655 59.6622 44.9471 81.0548 44.9471 81.0548L10.7834 94.2981Z" fill="#F8F8F8" />
                    <Path d="M120.422 97.8047C120.422 102 114.373 106.024 103.603 108.991C92.8348 111.959 78.2297 113.625 63 113.625C47.7703 113.625 33.1652 111.959 22.3969 108.991C11.6273 106.024 5.57812 102 5.57812 97.8047C5.57812 93.6094 11.6273 89.5852 22.3969 86.618C33.1652 83.6508 47.7703 81.9844 63 81.9844C78.2297 81.9844 92.8348 83.6508 103.603 86.618C114.373 89.5852 120.422 93.6094 120.422 97.8047Z" fill="#2DADAD" />
                    <Path d="M26.4398 79.0135C26.4398 79.0135 29.5734 87.1486 35.414 82.9885C39.7663 80.7678 41.0331 83.0588 41.0331 83.0588C41.0331 83.0588 39.6069 80.5194 35.7151 82.1635C32.2253 75.758 26.4398 79.0135 26.4398 79.0135Z" fill="#2DADAD" />
                    <Path d="M13.3675 57.332C13.3675 57.332 14.7093 61.9925 18.1476 59.971C20.6683 58.9515 21.2589 60.2828 21.2589 60.2828C21.2589 60.2828 20.591 58.8062 18.355 59.5281C16.732 55.8085 13.3675 57.332 13.3675 57.332Z" fill="#2DADAD" />
                    <Path d="M38.0766 40.2316C40.3957 40.2316 42.2766 42.1125 42.2766 44.4316V53.8641H33.8754V44.4316C33.8754 42.1125 35.7563 40.2316 38.0766 40.2316Z" fill="#D7DBE1" />
                    <Path d="M38.284 40.2386C38.284 40.2386 40.998 40.4894 41.0765 45.873C41.1539 51.2566 41.6203 79.7249 41.6203 79.7249C41.6203 79.7249 41.509 86.0437 46.4625 85.6675C51.416 85.2913 77.2535 84.0034 77.2535 84.0034L75.9855 50.9238C75.9855 50.9238 76.4203 40.6464 68.6191 40.2773C65.2957 40.207 38.284 40.2386 38.284 40.2386Z" fill="#EAEEF2" />
                    <Path d="M48.4722 85.4765C48.4722 85.4765 50.925 85.5117 54.2648 80.3988C57.6035 75.2847 61.8293 79.3687 61.8293 79.3687L64.35 84.6949L48.4722 85.4765Z" fill="#D7DBE1" />
                    <Path d="M59.1012 77.9496C59.1012 77.9496 63.7547 78.6152 63.3996 87.7418C72.9527 87.5988 97.2187 87.7418 97.2187 87.7418C97.2187 87.7418 96.9328 78.2308 90.9902 77.9496C85.0465 77.6683 59.1012 77.9496 59.1012 77.9496Z" fill="#EAEEF2" />
                    <Path d="M95.9402 73.5003L94.6171 74.4613C94.1296 74.8152 93.4488 74.7074 93.0937 74.2199L91.091 71.4624C90.798 71.0605 90.8144 70.5109 91.132 70.1277L89.1492 67.3995C85.5328 69.3624 81.014 68.1941 78.8039 64.723C76.5925 61.2519 77.4433 56.6628 80.7515 54.2148C84.0597 51.7679 88.698 52.2964 91.3699 55.4253C94.0417 58.5554 93.8378 63.2183 90.9035 66.1023L92.8968 68.8456C93.3585 68.6628 93.8859 68.8163 94.1789 69.2195L96.1816 71.9769C96.5355 72.4644 96.4277 73.1453 95.9402 73.5003ZM83.605 58.0292C82.2351 59.0253 81.9304 60.9425 82.9265 62.3136C83.9226 63.6835 85.841 63.9882 87.2109 62.9921C88.582 61.996 88.8855 60.0788 87.8894 58.7078C86.8933 57.339 84.9761 57.0355 83.605 58.0292Z" fill="#59DDAF" />
                    <Path d="M24.5766 36.6046C22.6125 36.6046 21.0199 34.9804 21.0199 32.9765C21.0199 30.9726 22.6125 29.3484 24.5766 29.3484C25.0289 29.3484 25.4777 29.4363 25.8973 29.6074C25.8902 29.5218 25.8867 29.4363 25.8867 29.3484C25.8645 28.1976 26.4656 27.123 27.4606 26.5406C28.4543 25.9582 29.6848 25.9582 30.6785 26.5406C31.6723 27.123 32.2734 28.1976 32.2512 29.3484C32.2523 29.7691 32.1727 30.1851 32.0168 30.5753C32.509 30.273 33.0773 30.1125 33.6551 30.1125C35.4223 30.1488 36.8367 31.5914 36.8367 33.3585C36.8367 35.1257 35.4223 36.5683 33.6551 36.6046H24.5766Z" fill="#2DADAD" />
                    <Path d="M48.109 53.8417H69.0715C70.3653 53.8417 71.4153 54.8906 71.4153 56.1855C71.4153 57.4792 70.3653 58.5292 69.0715 58.5292H48.109C46.8153 58.5292 45.7653 57.4792 45.7653 56.1855C45.7653 54.8906 46.8153 53.8417 48.109 53.8417Z" fill="white" />
                    <Path d="M48.109 63.2918H58.6559C59.9508 63.2918 60.9996 64.3406 60.9996 65.6356C60.9996 66.9293 59.9508 67.9793 58.6559 67.9793H48.109C46.8153 67.9793 45.7653 66.9293 45.7653 65.6356C45.7653 64.3406 46.8153 63.2918 48.109 63.2918Z" fill="white" />
                  </Svg>
                  <ThemedText style={styles.emptyAssetsText}>暂无内容~</ThemedText>
                </View>
              ) : (
                <View style={styles.assetsList}>
                  {currentTokens.map((token, index) => (
                    <View key={index} style={styles.assetItem}>
                      <View style={styles.assetIcon}>
                        {getTokenImageSmart(token) ? (
                          <Image
                            source={getTokenImageSmart(token)}
                            style={styles.assetIconImage}
                            contentFit="contain"
                          />
                        ) : (
                          <View style={styles.assetIconPlaceholder}>
                            <ThemedText style={styles.assetIconText}>
                              {token.symbol.charAt(0)}
                            </ThemedText>
                          </View>
                        )}
                      </View>
                      <View style={styles.assetInfo}>
                        <ThemedText style={styles.assetName}>{token.symbol}</ThemedText>
                        <ThemedText style={styles.assetPrice}>
                          ${cryptoPrices[token.symbol]?.priceUSD || '0.0000'}
                        </ThemedText>
                      </View>
                      <View style={styles.assetBalance}>
                        <ThemedText style={styles.assetAmount}>
                          {balancesLoaded ? formatBalanceDisplay(token.balance) : '0.00'}
                        </ThemedText>
                        <ThemedText style={styles.assetValue}>
                          {balancesLoaded && token.balance && cryptoPrices[token.symbol]
                            ? formatCNYPrice(calculateTokenValueCNY(token.balance, cryptoPrices[token.symbol].priceCNY))
                            : '¥0.00'
                          }
                        </ThemedText>
                      </View>
                    </View>
                  ))}
                </View>
              )
            ) : (
              // NFT内容
              <View style={styles.nftContent}>
                {!(walletMode === 'internal' && currentAddress) ? (
                  <View style={styles.nftEmptyContainer}>
                    <Ionicons name="wallet-outline" size={64} color="#8b5cf6" />
                    <ThemedText style={styles.nftEmptyTitle}>请先连接钱包</ThemedText>
                    <ThemedText style={styles.nftEmptySubtitle}>连接Life钱包以使用NFT功能</ThemedText>
                  </View>
                ) : (
                  <View style={styles.nftList}>
                    {/* NFT收藏列表 - 左对齐列表形式 */}
                    {userNFTs.length > 0 ? (
                      <>
                        {/* 显示LIF创世NFT - 列表形式 */}
                        <TouchableOpacity
                          style={styles.nftListItem}
                          onPress={() => routerNav.push('/(tabs)/nft?tab=mynfts')}
                          activeOpacity={0.7}
                        >
                          <Image
                            source={require('@/assets/pic/life.png')}
                            style={styles.nftListIcon}
                            resizeMode="contain"
                          />
                          <ThemedText style={styles.nftListTitle}>Lif 创世 NFT</ThemedText>
                          <ThemedText style={styles.nftListCount}>{userNFTs.length}</ThemedText>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <View style={styles.nftEmptyState}>
                        <Svg width="125" height="125" viewBox="0 0 125 125" fill="none">
                          <Path d="M74.3846 43.159C69.4815 43.0816 65.5475 39.0844 65.5475 34.1812C65.5475 29.277 69.4815 25.2809 74.3846 25.2035C75.5131 25.2023 76.6311 25.4191 77.6776 25.8422C77.6612 25.6312 77.653 25.418 77.653 25.2035C77.6155 22.3418 79.1213 19.6816 81.5928 18.2402C84.0643 16.7988 87.1206 16.7988 89.5932 18.2402C92.0647 19.6816 93.5694 22.3418 93.5331 25.2035C93.5342 26.2441 93.335 27.2742 92.946 28.2398C94.1776 27.4887 95.5932 27.0914 97.0358 27.0938C101.439 27.1395 104.983 30.723 104.983 35.127C104.983 39.5297 101.439 43.1133 97.0358 43.159H74.3846Z" fill="#2DADAD" />
                          <Path d="M10.7834 94.2981C10.7834 94.2981 6.42406 75.4895 10.378 72.2715C14.3307 69.0536 18.3069 76.0673 18.3069 76.0673C18.3069 76.0673 13.3041 59.0153 19.1881 57.3606C25.0721 55.7059 29.0834 72.8809 29.0834 72.8809C29.0834 72.8809 27.567 61.7915 33.1663 60.7262C38.7655 59.6622 44.9471 81.0548 44.9471 81.0548L10.7834 94.2981Z" fill="#F8F8F8" />
                          <Path d="M120.422 97.8047C120.422 102 114.373 106.024 103.603 108.991C92.8348 111.959 78.2297 113.625 63 113.625C47.7703 113.625 33.1652 111.959 22.3969 108.991C11.6273 106.024 5.57812 102 5.57812 97.8047C5.57812 93.6094 11.6273 89.5852 22.3969 86.618C33.1652 83.6508 47.7703 81.9844 63 81.9844C78.2297 81.9844 92.8348 83.6508 103.603 86.618C114.373 89.5852 120.422 93.6094 120.422 97.8047Z" fill="#2DADAD" />
                          <Path d="M26.4398 79.0135C26.4398 79.0135 29.5734 87.1486 35.414 82.9885C39.7663 80.7678 41.0331 83.0588 41.0331 83.0588C41.0331 83.0588 39.6069 80.5194 35.7151 82.1635C32.2253 75.758 26.4398 79.0135 26.4398 79.0135Z" fill="#2DADAD" />
                          <Path d="M13.3675 57.332C13.3675 57.332 14.7093 61.9925 18.1476 59.971C20.6683 58.9515 21.2589 60.2828 21.2589 60.2828C21.2589 60.2828 20.591 58.8062 18.355 59.5281C16.732 55.8085 13.3675 57.332 13.3675 57.332Z" fill="#2DADAD" />
                          <Path d="M38.0766 40.2316C40.3957 40.2316 42.2766 42.1125 42.2766 44.4316V53.8641H33.8754V44.4316C33.8754 42.1125 35.7563 40.2316 38.0766 40.2316Z" fill="#D7DBE1" />
                          <Path d="M38.284 40.2386C38.284 40.2386 40.998 40.4894 41.0765 45.873C41.1539 51.2566 41.6203 79.7249 41.6203 79.7249C41.6203 79.7249 41.509 86.0437 46.4625 85.6675C51.416 85.2913 77.2535 84.0034 77.2535 84.0034L75.9855 50.9238C75.9855 50.9238 76.4203 40.6464 68.6191 40.2773C65.2957 40.207 38.284 40.2386 38.284 40.2386Z" fill="#EAEEF2" />
                          <Path d="M48.4722 85.4765C48.4722 85.4765 50.925 85.5117 54.2648 80.3988C57.6035 75.2847 61.8293 79.3687 61.8293 79.3687L64.35 84.6949L48.4722 85.4765Z" fill="#D7DBE1" />
                          <Path d="M59.1012 77.9496C59.1012 77.9496 63.7547 78.6152 63.3996 87.7418C72.9527 87.5988 97.2187 87.7418 97.2187 87.7418C97.2187 87.7418 96.9328 78.2308 90.9902 77.9496C85.0465 77.6683 59.1012 77.9496 59.1012 77.9496Z" fill="#EAEEF2" />
                          <Path d="M95.9402 73.5003L94.6171 74.4613C94.1296 74.8152 93.4488 74.7074 93.0937 74.2199L91.091 71.4624C90.798 71.0605 90.8144 70.5109 91.132 70.1277L89.1492 67.3995C85.5328 69.3624 81.014 68.1941 78.8039 64.723C76.5925 61.2519 77.4433 56.6628 80.7515 54.2148C84.0597 51.7679 88.698 52.2964 91.3699 55.4253C94.0417 58.5554 93.8378 63.2183 90.9035 66.1023L92.8968 68.8456C93.3585 68.6628 93.8859 68.8163 94.1789 69.2195L96.1816 71.9769C96.5355 72.4644 96.4277 73.1453 95.9402 73.5003ZM83.605 58.0292C82.2351 59.0253 81.9304 60.9425 82.9265 62.3136C83.9226 63.6835 85.841 63.9882 87.2109 62.9921C88.582 61.996 88.8855 60.0788 87.8894 58.7078C86.8933 57.339 84.9761 57.0355 83.605 58.0292Z" fill="#59DDAF" />
                          <Path d="M24.5766 36.6046C22.6125 36.6046 21.0199 34.9804 21.0199 32.9765C21.0199 30.9726 22.6125 29.3484 24.5766 29.3484C25.0289 29.3484 25.4777 29.4363 25.8973 29.6074C25.8902 29.5218 25.8867 29.4363 25.8867 29.3484C25.8645 28.1976 26.4656 27.123 27.4606 26.5406C28.4543 25.9582 29.6848 25.9582 30.6785 26.5406C31.6723 27.123 32.2734 28.1976 32.2512 29.3484C32.2523 29.7691 32.1727 30.1851 32.0168 30.5753C32.509 30.273 33.0773 30.1125 33.6551 30.1125C35.4223 30.1488 36.8367 31.5914 36.8367 33.3585C36.8367 35.1257 35.4223 36.5683 33.6551 36.6046H24.5766Z" fill="#2DADAD" />
                          <Path d="M48.109 53.8417H69.0715C70.3653 53.8417 71.4153 54.8906 71.4153 56.1855C71.4153 57.4792 70.3653 58.5292 69.0715 58.5292H48.109C46.8153 58.5292 45.7653 57.4792 45.7653 56.1855C45.7653 54.8906 46.8153 53.8417 48.109 53.8417Z" fill="white" />
                          <Path d="M48.109 63.2918H58.6559C59.9508 63.2918 60.9996 64.3406 60.9996 65.6356C60.9996 66.9293 59.9508 67.9793 58.6559 67.9793H48.109C46.8153 67.9793 45.7653 66.9293 45.7653 65.6356C45.7653 64.3406 46.8153 63.2918 48.109 63.2918Z" fill="white" />
                        </Svg>
                        <ThemedText style={styles.nftEmptyText}>暂无NFT</ThemedText>
                      </View>
                    )}
                  </View>
                )}
              </View>
            )}
          </View>

          {/* 注释掉资产模块后面的所有内容 - 链选择、钱包信息等模块 */}
        </Animated.View>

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
              转账 {selectedTokenType === 'native' ? currentChain.symbol : 'USDT'}
            </ThemedText>

            {/* 代币选择区域 */}
            <View style={styles.tokenSelectionContainer}>
              {/* 主币选择 */}
              <TouchableOpacity
                style={[
                  styles.tokenSelectionItem,
                  selectedTokenType === 'native' && styles.tokenSelectionItemSelected,
                  { borderColor: isDark ? '#718096' : '#E2E8F0' }
                ]}
                onPress={() => {
                  setSelectedTokenType('native');
                  // 设置主币代币信息
                  const nativeToken = {
                    address: '0x0000000000000000000000000000000000000000',
                    symbol: currentChain.symbol,
                    decimals: CHAINS[selectedChain].decimals,
                    name: CHAINS[selectedChain].name,
                    balance: currentTokens.find(t => t.symbol === currentChain.symbol)?.balance || '0'
                  };
                  setSelectedToken(nativeToken);
                }}
              >
                <View style={styles.tokenSelectionContent}>
                  <Image
                    source={getChainIcon(selectedChain)}
                    style={styles.tokenSelectionIcon}
                  />
                  <View style={styles.tokenSelectionInfo}>
                    <ThemedText style={[styles.tokenSelectionSymbol, { color: isDark ? '#fff' : '#333' }]}>
                      {currentChain.symbol}
                    </ThemedText>
                    <ThemedText style={[styles.tokenSelectionBalance, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                      余额: {formatBalancePrecise(currentTokens.find(t => t.symbol === currentChain.symbol)?.balance || '0')}
                    </ThemedText>
                  </View>
                </View>
                <View style={[
                  styles.tokenSelectionRadio,
                  selectedTokenType === 'native' && styles.tokenSelectionRadioSelected
                ]}>
                  {selectedTokenType === 'native' && (
                    <View style={styles.tokenSelectionRadioInner} />
                  )}
                </View>
              </TouchableOpacity>

              {/* USDT选择 */}
              <TouchableOpacity
                style={[
                  styles.tokenSelectionItem,
                  selectedTokenType === 'usdt' && styles.tokenSelectionItemSelected,
                  { borderColor: isDark ? '#718096' : '#E2E8F0' }
                ]}
                onPress={() => {
                  setSelectedTokenType('usdt');
                  // 设置USDT代币信息
                  const usdtToken = currentTokens.find(t => t.symbol === 'USDT');
                  if (usdtToken) {
                    setSelectedToken(usdtToken);
                  } else {
                    // 如果找不到USDT，创建一个默认的USDT代币信息
                    const defaultUsdtToken = {
                      address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', // USDT合约地址
                      symbol: 'USDT',
                      decimals: 6,
                      name: 'Tether USD',
                      balance: '0'
                    };
                    setSelectedToken(defaultUsdtToken);
                  }
                }}
              >
                <View style={styles.tokenSelectionContent}>
                  <Image
                    source={require('@/assets/pic/usdt.png')}
                    style={styles.tokenSelectionIcon}
                  />
                  <View style={styles.tokenSelectionInfo}>
                    <ThemedText style={[styles.tokenSelectionSymbol, { color: isDark ? '#fff' : '#333' }]}>
                      USDT
                    </ThemedText>
                    <ThemedText style={[styles.tokenSelectionBalance, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                      余额: {formatBalancePrecise(currentTokens.find(t => t.symbol === 'USDT')?.balance || '0')}
                    </ThemedText>
                  </View>
                </View>
                <View style={[
                  styles.tokenSelectionRadio,
                  selectedTokenType === 'usdt' && styles.tokenSelectionRadioSelected
                ]}>
                  {selectedTokenType === 'usdt' && (
                    <View style={styles.tokenSelectionRadioInner} />
                  )}
                </View>
              </TouchableOpacity>
            </View>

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
                style={[styles.scanButton, { backgroundColor: '#f5f5f5' }]}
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
                <Ionicons name="scan" size={20} color="#333333" />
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
                style={[styles.maxButton, { backgroundColor: '#f5f5f5' }]}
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
                    setSelectedTokenType('native');
                    setSelectedTokenType('native');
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
                backgroundColor="#f5f5f5"
                textColor="#333333"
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

            {/* 按钮组 - 只保留社交按钮 */}
            <View style={styles.hardwareWalletButtonsRow}>
              <TouchableOpacity
                style={[styles.hardwareWalletButtonFull, { backgroundColor: '#4ECDC4' }]}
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
        onClose={() => {
          setAccountsModalVisible(false);
          setFromBackupButton(false);
        }}
        fromBackupButton={fromBackupButton}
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
                // 不再重新打开转账弹窗，避免抖动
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
                    // 扫码后自动弹出转账弹框并填入地址
                    setRecipientAddress(scannedData);
                    setScannerModalVisible(false);

                    // 设置默认主币
                    const defaultToken = {
                      symbol: currentChain.symbol,
                      name: currentChain.name,
                      address: '0x0000000000000000000000000000000000000000',
                      decimals: 18,
                      balance: currentTokens.find(t => t.symbol === currentChain.symbol)?.balance || '0',
                      logo: currentChain.logo || currentChain.icon
                    };
                    setSelectedToken(defaultToken);
                    setSelectedTokenType('native');

                    // 打开转账弹框
                    setTimeout(() => {
                      setTransferModalVisible(true);
                    }, 300);

                    ToastManager.success({
                      title: '扫码成功',
                      message: '已填入接收地址，请选择转账金额',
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

            <TouchableOpacity
              style={styles.qrCodeContainer}
              onPress={async () => {
                try {
                  await Clipboard.setStringAsync(currentAddress);
                  ToastManager.show('钱包地址已复制到剪切板', 'success');
                  setQrCodeModalVisible(false);
                } catch (error) {
                  console.error('复制失败:', error);
                  ToastManager.show('复制失败，请重试', 'error');
                }
              }}
              activeOpacity={0.8}
            >
              <QRCode
                value={currentAddress}
                size={260}
                color={isDark ? '#fff' : '#000'}
                backgroundColor={isDark ? '#2D3748' : '#fff'}
              />
            </TouchableOpacity>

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
              {/* 钱包信息区域 */}
              {isWalletAvailable && (
                <View style={styles.walletInfoSection}>
                  <View style={styles.walletInfoHeader}>
                    <Ionicons name="person-circle" size={24} color="#8b5cf6" />
                    <View style={styles.walletInfoText}>
                      <ThemedText style={[styles.walletNameText, { color: isDark ? '#fff' : '#333' }]}>
                        {walletMode === 'internal' ? (getAccount(currentAddress)?.name || '未命名钱包') : '硬件钱包'}
                      </ThemedText>
                      <View style={styles.walletAddressRow}>
                        <ThemedText style={[styles.walletAddressText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                          {formatAddress(currentAddress)}
                        </ThemedText>
                        <TouchableOpacity
                          onPress={copyAddress}
                          style={styles.walletAddressCopyButton}
                        >
                          <Ionicons name="copy-outline" size={14} color="#8b5cf6" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>

                  <View style={styles.walletInfoActions}>
                    <TouchableOpacity
                      onPress={copyAddress}
                      style={styles.walletInfoActionButton}
                    >
                      <Ionicons name="copy-outline" size={18} color="#8b5cf6" />
                      <ThemedText style={[styles.walletInfoActionText, { color: isDark ? '#fff' : '#333' }]}>
                        复制地址
                      </ThemedText>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        setMoreMenuVisible(false);
                        setQrCodeModalVisible(true);
                      }}
                      style={styles.walletInfoActionButton}
                    >
                      <Ionicons name="qr-code-outline" size={18} color="#8b5cf6" />
                      <ThemedText style={[styles.walletInfoActionText, { color: isDark ? '#fff' : '#333' }]}>
                        二维码
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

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

              {/* 创建钱包 */}
              <TouchableOpacity
                onPress={() => {
                  setMoreMenuVisible(false);
                  routerNav.push('/create-wallet');
                }}
                style={styles.moreMenuItem}
              >
                <Ionicons name="add-circle" size={20} color="#4CAF50" />
                <ThemedText style={[styles.moreMenuItemText, { color: isDark ? '#fff' : '#333' }]}>
                  创建钱包
                </ThemedText>
                <Ionicons name="chevron-forward" size={16} color={isDark ? '#CBD5E0' : '#718096'} />
              </TouchableOpacity>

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

              {/* 检查更新 */}
              <TouchableOpacity
                onPress={() => {
                  setMoreMenuVisible(false);
                  handleCheckUpdate();
                }}
                style={styles.moreMenuItem}
              >
                <View style={styles.moreMenuItemIconContainer}>
                  <Ionicons name="refresh-outline" size={20} color="#3B82F6" />
                  {/* 更新通知红点 */}
                  {hasUpdateNotification && (
                    <View style={styles.updateNotificationDotSmall} />
                  )}
                </View>
                <ThemedText style={[styles.moreMenuItemText, { color: isDark ? '#fff' : '#333' }]}>
                  检查更新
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

      {/* 更新详情弹窗 */}
      <Modal
        visible={showUpdateModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowUpdateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.updateModalContainer, { backgroundColor: isDark ? '#1a1a1a' : '#fff' }]}>
            <View style={styles.updateModalHeader}>
              <ThemedText style={[styles.updateModalTitle, { color: isDark ? '#fff' : '#333' }]}>
                发现新版本
              </ThemedText>
              <TouchableOpacity
                onPress={() => setShowUpdateModal(false)}
                style={styles.updateModalCloseButton}
              >
                <Ionicons name="close" size={24} color={isDark ? '#fff' : '#333'} />
              </TouchableOpacity>
            </View>

            {updateInfo && (
              <>
                <View style={styles.updateModalContent}>
                  <View style={styles.updateVersionInfo}>
                    <ThemedText style={[styles.updateVersionText, { color: isDark ? '#fff' : '#333' }]}>
                      新版本 {updateInfo.newVersion}
                    </ThemedText>
                    <ThemedText style={[styles.updateSizeText, { color: isDark ? '#999' : '#666' }]}>
                      {updateInfo.fileSize ? `文件大小: ${(updateInfo.fileSize / 1024 / 1024).toFixed(1)}MB` : ''}
                    </ThemedText>
                  </View>

                  <View style={styles.updateReleaseNotes}>
                    <ThemedText style={[styles.updateReleaseNotesTitle, { color: isDark ? '#fff' : '#333' }]}>
                      更新内容：
                    </ThemedText>
                    <ThemedText style={[styles.updateReleaseNotesText, { color: isDark ? '#ccc' : '#666' }]}>
                      {updateInfo.releaseNotes || '修复了一些问题，提升了用户体验'}
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.updateModalActions}>
                  {!updateInfo.forceUpdate && (
                    <TouchableOpacity
                      onPress={() => {
                        setShowUpdateModal(false);
                        setHasUpdateNotification(false);
                        versionManager.clearUpdateNotification();
                      }}
                      style={[styles.updateButton, styles.updateButtonSecondary]}
                    >
                      <ThemedText style={styles.updateButtonSecondaryText}>稍后</ThemedText>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    onPress={async () => {
                      setShowUpdateModal(false);
                      setHasUpdateNotification(false);
                      await versionManager.clearUpdateNotification();
                      await handleUpdate(updateInfo);
                    }}
                    style={[styles.updateButton, styles.updateButtonPrimary]}
                  >
                    <ThemedText style={styles.updateButtonPrimaryText}>立即更新</ThemedText>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* 下载进度弹窗 */}
      <Modal
        visible={showDownloadProgress}
        transparent={true}
        animationType="fade"
        onRequestClose={() => { }} // 下载过程中不允许关闭
      >
        <View style={styles.downloadProgressOverlay}>
          <View style={styles.downloadProgressContainer}>
            <View style={styles.downloadProgressHeader}>
              <ThemedText style={styles.downloadProgressTitle}>正在下载更新</ThemedText>
            </View>

            <View style={styles.downloadProgressContent}>
              <View style={styles.downloadProgressBarContainer}>
                <View style={styles.downloadProgressBar}>
                  <View
                    style={[
                      styles.downloadProgressBarFill,
                      { width: `${downloadProgress}%` }
                    ]}
                  />
                </View>
                <ThemedText style={styles.downloadProgressText}>
                  {downloadProgress}%
                </ThemedText>
              </View>

              <ThemedText style={styles.downloadProgressSubtitle}>
                请稍候，正在下载更新包...
              </ThemedText>
            </View>
          </View>
        </View>
      </Modal>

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

      {/* 交易历史弹框 */}
      <Modal
        visible={transactionHistoryModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setTransactionHistoryModalVisible(false)}
      >
        <View style={styles.transactionHistoryModalOverlay}>
          <View style={[styles.transactionHistoryModalContainer, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            <View style={styles.transactionHistoryModalHeader}>
              <ThemedText style={[styles.transactionHistoryModalTitle, { color: isDark ? '#fff' : '#333' }]}>
                交易历史{transactionTotal > 0 ? ` (${transactionTotal})` : ''}
              </ThemedText>
              <TouchableOpacity
                onPress={() => setTransactionHistoryModalVisible(false)}
                style={styles.transactionHistoryModalCloseButton}
              >
                <Ionicons name="close" size={24} color={isDark ? '#fff' : '#333'} />
              </TouchableOpacity>
            </View>

            <View style={styles.transactionHistoryModalContent}>
              {selectedChain === 'life' && isWalletAvailable ? (
                <TransactionHistory
                  ref={transactionHistoryRef}
                  address={currentAddress}
                  isVisible={true}
                  isLoading={loadingBalances}
                  onRefresh={handleManualRefresh}
                />
              ) : (
                <View style={styles.transactionHistoryEmptyState}>
                  <Ionicons name="time-outline" size={48} color={isDark ? '#718096' : '#A0AEC0'} />
                  <ThemedText style={[styles.transactionHistoryEmptyText, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                    {!isWalletAvailable ? '请先连接钱包' : '请切换到LIFE链查看交易历史'}
                  </ThemedText>
                </View>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* 链选择全屏组件 */}
      <ChainSelectionModal
        visible={chainDropdownVisible}
        onClose={() => setChainDropdownVisible(false)}
        selectedChain={selectedChain}
        onSelectChain={(chainKey) => {
          setSelectedChain(chainKey);
        }}
      />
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
    minHeight: 30,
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
    marginHorizontal: 12,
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
    marginHorizontal: 12,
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
  chainCard: {
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginHorizontal: 12,
    marginBottom: 12,
    paddingVertical: 15,
    paddingHorizontal: 15,
  },
  chainSelector: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chainScrollContent: {
    paddingHorizontal: 0,
  },
  chainOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  chainOptionSelected: {
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
  },
  chainImage: {
    width: 20,
    height: 20,
    marginRight: 6,
  },
  chainText: {
    fontSize: 14,
    fontWeight: '500',
  },
  chainTextSelected: {
    fontWeight: '600',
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
  },
  hardwareWalletButtonFull: {
    width: '100%',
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
    marginHorizontal: 12,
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
    marginHorizontal: 12,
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
  userAvatarSection: {
    marginTop: Platform.OS === 'ios' ? -17 : -23,
    marginBottom: 8,
    marginHorizontal: 12,
    alignItems: 'center',
  },
  userAvatarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: '100%',
  },
  userAvatar: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 5,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginLeft: 8,
    flex: 1,
    maxWidth: 150,
    minHeight: 24,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchPlaceholder: {
    color: '#788180',
    fontSize: 10,
    flex: 1,
  },
  copyIconContainer: {
    marginLeft: 8,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(224, 224, 224, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userAvatarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
  },
  customGridIcon: {
    width: 16,
    height: 16,
    justifyContent: 'space-between',
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  gridSquare: {
    width: 6.7,
    height: 6.7,
    borderRadius: 1.3,
    borderWidth: 1.5,
    borderColor: '#0A130F',
    backgroundColor: 'transparent',
  },
  titleRightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shareButtonWrapper: {
    marginLeft: 8,
    marginRight: 8,
  },
  shareIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(224, 224, 224, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chainButtonContainer: {
    marginLeft: 8,
    position: 'relative',
  },
  chainButtonWrapper: {
    marginLeft: 8,
    marginRight: 8,
  },
  chainIconWrapper: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(224, 224, 224, 0.5)',
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chainIconImage: {
    width: 28,
    height: 28,
  },
  newWalletBalanceSection: {
    marginHorizontal: 12,
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 12,
  },
  walletBalanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  walletBalanceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginRight: 8,
  },
  walletBalanceContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceDisplayContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  newBalanceAmount: {
    fontSize: 32,
    fontWeight: '400',
    color: '#000',
    marginRight: 12,
  },
  eyeIconContainer: {
    padding: 4,
  },
  rechargeButton: {
    backgroundColor: '#000',
    paddingHorizontal: 20,
    paddingVertical: 3,
    borderRadius: 20,
  },
  rechargeButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  functionButtonsSection: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 15,
    marginBottom: 10,
  },
  carouselContainer: {
    marginHorizontal: 12,
    marginBottom: 20,
  },
  carouselCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 60,
  },
  carouselContent: {
    flex: 1,
    paddingRight: 15,
  },
  carouselTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 12,
    lineHeight: 16,
  },
  backupButton: {
    backgroundColor: '#1a1a1a',
    borderRadius: 28,
    paddingHorizontal: 6,
    paddingVertical: 5,
    flexDirection: 'row',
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
    width: 80,
  },
  backupButtonText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '600',
    marginRight: 3,
  },
  carouselImageContainer: {
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  carouselImage: {
    width: '100%',
    height: '100%',
  },
  carouselIndicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#d1d5db',
    marginHorizontal: 3,
  },
  indicatorActive: {
    backgroundColor: '#1a1a1a',
    width: 20,
  },
  assetsModule: {
    marginHorizontal: 22,
    marginBottom: 80,
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingTop: 0,
    paddingHorizontal: 0,
    paddingBottom: 0,
  },
  assetsTabs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 0,
  },
  assetsTabsLeft: {
    flexDirection: 'row',
  },
  assetsTabsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  addIcon: {
    padding: 4,
  },
  assetsDivider: {
    height: 1,
    backgroundColor: '#e5e7eb',
    marginBottom: 20,
  },
  assetsTab: {
    paddingHorizontal: 0,
    paddingVertical: 8,
    marginRight: 24,
  },
  assetsTabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#1a1a1a',
  },
  assetsTabText: {
    fontSize: 16,
    color: '#9ca3af',
    fontWeight: '500',
  },
  assetsTabTextActive: {
    fontSize: 16,
    color: '#1a1a1a',
    fontWeight: 'bold',
  },
  emptyAssetsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  emptyAssetsText: {
    fontSize: 16,
    color: '#9ca3af',
    marginTop: 16,
  },
  nftContent: {
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    minHeight: 200,
  },
  nftEmptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    width: '100%',
  },
  nftEmptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    color: '#1A202C',
  },
  nftEmptySubtitle: {
    fontSize: 14,
    color: '#718096',
    marginTop: 8,
    textAlign: 'center',
  },
  nftList: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  nftListInfo: {
    flex: 1,
  },
  nftListArrow: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 24,
    height: 24,
  },
  nftLoadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  nftLoadingText: {
    fontSize: 16,
    color: '#8b5cf6',
  },
  nftOwnedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  nftOwnedIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  nftOwnedIconInner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#18AD53',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nftOwnedIconText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  nftOwnedName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  nftOwnedQuantity: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
  },

  // NFT列表样式 - 横向撑满的长条条
  nftListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    height: 40,
  },
  nftListIcon: {
    width: 32,
    height: 32,
    marginRight: 12,
  },
  nftListTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#000000',
  },
  nftListCount: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000000',
  },
  nftEmptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    paddingLeft: 100,
    width: '100%',
    height: 200,
  },
  nftEmptyText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  nftRow: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  nftCollectionCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  nftCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  nftImageContainer: {
    width: '100%',
    height: 120,
  },
  nftCollectionImage: {
    width: '100%',
    height: '100%',
  },
  nftImage: {
    width: '100%',
    height: '100%',
  },
  nftCollectionInfo: {
    padding: 12,
  },
  nftCollectionPrice: {
    fontSize: 12,
    color: '#8b5cf6',
    fontWeight: '600',
    marginBottom: 4,
  },
  nftCollectionStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  nftCollectionStat: {
    fontSize: 10,
    color: '#6B7280',
  },
  nftInfo: {
    padding: 12,
  },
  nftName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A202C',
    marginBottom: 4,
  },
  nftDesc: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  assetsList: {
    gap: 16,
    marginLeft: -10,
  },
  assetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  assetIcon: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  assetIconImage: {
    width: 32,
    height: 32,
  },
  assetIconPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  assetIconText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#6b7280',
  },
  assetInfo: {
    flex: 1,
  },
  assetName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  assetPrice: {
    fontSize: 14,
    color: '#6b7280',
  },
  assetBalance: {
    alignItems: 'flex-end',
  },
  assetAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  assetValue: {
    fontSize: 14,
    color: '#6b7280',
  },
  functionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  functionButton: {
    alignItems: 'center',
    flex: 1,
  },
  functionButtonIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    position: 'relative',
  },

  // 更新通知红点样式
  updateNotificationDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3B30',
  },
  updateNotificationDotSmall: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF3B30',
  },
  moreMenuItemIconContainer: {
    position: 'relative',
  },

  // 更新弹窗样式
  updateModalContainer: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 0,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  updateModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  updateModalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  updateModalCloseButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  updateModalContent: {
    padding: 20,
  },
  updateVersionInfo: {
    marginBottom: 16,
  },
  updateVersionText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  updateSizeText: {
    fontSize: 14,
  },
  updateReleaseNotes: {
    marginBottom: 8,
  },
  updateReleaseNotesTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  updateReleaseNotesText: {
    fontSize: 14,
    lineHeight: 20,
  },
  updateModalActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 12,
  },
  updateButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  updateButtonPrimary: {
    backgroundColor: '#007AFF',
  },
  updateButtonSecondary: {
    backgroundColor: '#F2F2F7',
    borderWidth: 1,
    borderColor: '#C7C7CC',
  },
  updateButtonPrimaryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  updateButtonSecondaryText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },

  // 下载进度弹窗样式
  downloadProgressOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  downloadProgressContainer: {
    width: '80%',
    maxWidth: 320,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 0,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  downloadProgressHeader: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  downloadProgressTitle: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    color: '#1C1C1E',
  },
  downloadProgressContent: {
    padding: 20,
  },
  downloadProgressBarContainer: {
    marginBottom: 16,
  },
  downloadProgressBar: {
    height: 8,
    backgroundColor: '#E5E5E5',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  downloadProgressBarFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  downloadProgressText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    color: '#007AFF',
  },
  downloadProgressSubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 20,
  },
  functionButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
  },
  // 转账图标样式
  transferIconContainer: {
    position: 'relative',
    width: 18,
    height: 18,
  },
  transferIconTop: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  transferIconBottom: {
    position: 'absolute',
    bottom: 0,
    right: 0,
  },
  // 收款图标样式
  receiveIconContainer: {
    position: 'relative',
    width: 24,
    height: 24,
    alignItems: 'center',
  },
  receiveIconArrow: {
    position: 'absolute',
    top: 0,
  },
  receiveIconLine: {
    position: 'absolute',
    top: 8,
    width: 2,
    height: 8,
    backgroundColor: '#000',
  },
  receiveIconHead: {
    position: 'absolute',
    bottom: 0,
  },
  // 交易历史图标样式
  historyIconContainer: {
    position: 'relative',
    width: 24,
    height: 24,
  },
  historyIconCircle: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000',
    borderTopWidth: 0,
    borderRightWidth: 0,
  },
  historyIconClock: {
    position: 'absolute',
    width: 16,
    height: 16,
    top: 4,
    left: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyIconHourHand: {
    position: 'absolute',
    width: 2,
    height: 6,
    backgroundColor: '#21C161',
    borderRadius: 1,
    transform: [{ rotate: '-45deg' }],
  },
  historyIconMinuteHand: {
    position: 'absolute',
    width: 2,
    height: 8,
    backgroundColor: '#21C161',
    borderRadius: 1,
    transform: [{ rotate: '0deg' }],
  },
  // 更多图标样式
  moreIconContainer: {
    width: 24,
    height: 24,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  moreIconSquare: {
    width: 10,
    height: 10,
    backgroundColor: '#000',
    borderRadius: 2,
    margin: 1,
  },
  moreIconSquareTopLeft: {
    borderTopLeftRadius: 2,
  },
  moreIconSquareTopRight: {
    borderTopRightRadius: 2,
  },
  moreIconSquareBottomLeft: {
    borderBottomLeftRadius: 2,
  },
  moreIconSquareBottomRight: {
    borderBottomRightRadius: 2,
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
    marginHorizontal: 12,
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
    marginHorizontal: 12,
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
    flex: 1,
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
    marginHorizontal: 12,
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
    marginHorizontal: 12,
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
    color: '#333333',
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
    marginHorizontal: 12,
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
  walletInfoSection: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(224, 224, 224, 0.3)',
    marginBottom: 10,
  },
  walletInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  walletInfoText: {
    marginLeft: 12,
    flex: 1,
  },
  walletNameText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  walletAddressText: {
    fontSize: 12,
    fontFamily: 'monospace',
    opacity: 0.8,
    flex: 1,
  },
  walletAddressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletAddressCopyButton: {
    padding: 4,
    marginLeft: 6,
  },
  walletInfoActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  walletInfoActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    flex: 1,
    marginHorizontal: 4,
    justifyContent: 'center',
  },
  walletInfoActionText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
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
  transactionHistoryModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  transactionHistoryModalContainer: {
    height: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
  },
  transactionHistoryModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(224, 224, 224, 0.3)',
  },
  transactionHistoryModalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  transactionHistoryModalCloseButton: {
    padding: 4,
  },
  transactionHistoryModalContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    minHeight: 400,
  },
  transactionHistoryEmptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionHistoryEmptyText: {
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },

  // 代币选择样式
  tokenSelectionContainer: {
    marginBottom: 20,
    paddingHorizontal: 16,
  },
  tokenSelectionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  tokenSelectionItemSelected: {
    borderColor: '#4CAF50',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
  },
  tokenSelectionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  tokenSelectionIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 12,
  },
  tokenSelectionInfo: {
    flex: 1,
  },
  tokenSelectionSymbol: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  tokenSelectionBalance: {
    fontSize: 12,
    fontWeight: 'normal',
  },
  tokenSelectionRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBD5E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tokenSelectionRadioSelected: {
    borderColor: '#4CAF50',
  },
  tokenSelectionRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4CAF50',
  },

  // 代币选择弹窗样式
  tokenSelectModal: {
    margin: 20,
    borderRadius: 16,
    maxHeight: '80%',
    minHeight: 400,
  },
  tokenSelectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tokenSelectTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  tokenList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  tokenItem: {
    borderWidth: 1,
    borderRadius: 12,
    marginVertical: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tokenItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tokenItemLogo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 12,
  },
  tokenItemDetails: {
    flex: 1,
  },
  tokenItemSymbol: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  tokenItemName: {
    fontSize: 12,
  },
  tokenItemBalance: {
    fontSize: 14,
    fontWeight: '500',
  },
});