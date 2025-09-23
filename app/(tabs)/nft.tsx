import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Modal,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Platform,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  TextStyle,
} from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useWallet } from '@/contexts/WalletContext';
import { usePaymentPassword } from '@/contexts/PaymentPasswordContext';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useGlobalSearchParams, useLocalSearchParams } from 'expo-router';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { LinearGradient } from 'expo-linear-gradient';
import { CustomButton } from '@/components/CustomButton';
import { ToastManager } from '@/utils/toast';
import { ethers } from 'ethers';
import * as Clipboard from 'expo-clipboard';
import { formatAddress } from '@/utils/format';
import { getCardStyle, getTextStyle, getInputStyle, getScrollViewProps } from '@/utils/platformStyles';
import { CHAINS } from '@/constants/rpc';
import PaymentPasswordVerifyModal from '@/components/PaymentPasswordVerifyModal';

const { width: screenWidth } = Dimensions.get('window');
const CARD_WIDTH = (screenWidth - 48) / 2;

// NFT集合接口
interface NFTCollection {
  id: string;
  name: string;
  symbol: string;
  description: string;
  image_url: string;
  total_supply: number;
  minted_supply: number;
  available_supply: number;
  sold_out: boolean;
  price: string;
  price_usdt: string;
  price_display: string;
  contract_address: string;
  start_time: string;
  end_time: string;
  status: number;
  status_text: string;
  sale_info: {
    is_started: boolean;
    is_ended: boolean;
    is_active: boolean;
    has_supply: boolean;
    has_contract: boolean;
  };
}

// 用户NFT接口
interface UserNFT {
  sequence_id: number;
  collection_id: string;
  collection_name: string;
  collection_description: string;
  image_url: string;
}

// 推荐码信息接口
interface ReferralInfo {
  code: string;
  wallet_address: string;
  commission_rate: number;
  total_referrals: number;
  total_commission: number;
  status: string;
  created_at: string;
}

// 订单接口
interface Order {
  id: number;
  order_no: string;
  collection: {
    id: number;
    name: string;
    symbol: string;
    image_url: string;
  };
  quantity: number;
  unit_price: string;
  total_amount: string;
  status: number;
  status_text: string;
  created_at: string;
  payment_tx_hash?: string;
}

// Tab类型
type TabType = 'marketplace' | 'mynfts' | 'referral' | 'history';

// API基础URL
const API_BASE_URL = 'https://life-mainnet.com/nft/v1';

export default function NFTScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const router = useRouter();
  const searchParams = useGlobalSearchParams();
  const localParams = useLocalSearchParams();
  const { walletMode, currentAddress, getAccount } = useWallet();
  const { isPasswordSet, isPasswordVerified, resetPasswordVerification } = usePaymentPassword();
  const [paymentPasswordVerifyModalVisible, setPaymentPasswordVerifyModalVisible] = useState(false);

  // Tab状态 - 根据URL参数设置初始标签页
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    const tabParam = searchParams.tab as string;
    if (tabParam && ['marketplace', 'mynfts', 'referral', 'history'].includes(tabParam)) {
      return tabParam as TabType;
    }
    return 'marketplace';
  });

  // NFT商城状态
  const [collections, setCollections] = useState<NFTCollection[]>([]);
  const [loadingCollections, setLoadingCollections] = useState(false);
  const [refreshingCollections, setRefreshingCollections] = useState(false);

  // 我的NFT状态
  const [userNFTs, setUserNFTs] = useState<UserNFT[]>([]);
  const [loadingNFTs, setLoadingNFTs] = useState(false);
  const [refreshingNFTs, setRefreshingNFTs] = useState(false);

  // 推荐码状态
  const [referralInfo, setReferralInfo] = useState<ReferralInfo | null>(null);
  const [newReferralCode, setNewReferralCode] = useState('');
  const [creatingReferral, setCreatingReferral] = useState(false);
  const [referralStats, setReferralStats] = useState<any>(null);

  // 仅首次依据路由参数自动打开购买弹窗的保护
  const hasOpenedFromParamsRef = useRef(false);

  // 交易记录状态
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [refreshingOrders, setRefreshingOrders] = useState(false);

  // 购买相关状态
  const [selectedCollection, setSelectedCollection] = useState<NFTCollection | null>(null);
  const [purchaseModalVisible, setPurchaseModalVisible] = useState(false);
  const [purchaseQuantity, setPurchaseQuantity] = useState(1); // 改为状态变量
  const [referralCode, setReferralCode] = useState('');
  const [purchasing, setPurchasing] = useState(false);
  const [pendingPurchase, setPendingPurchase] = useState(false); // 标记是否有待处理的购买

  // 详情模态框
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedNFT, setSelectedNFT] = useState<UserNFT | null>(null);

  // 新增：用户推荐人信息状态
  const [userReferrerInfo, setUserReferrerInfo] = useState<{
    referral_code: string;
    referrer_wallet: string;
    referred_at: string;
  } | null>(null);

  // 检查钱包连接
  const isWalletConnected = walletMode === 'internal' && currentAddress;

  // 获取NFT集合列表
  const fetchCollections = async (refresh = false) => {
    if (refresh) {
      setRefreshingCollections(true);
    } else {
      setLoadingCollections(true);
    }

    try {
      // 修改API调用，获取所有NFT集合，不限制状态
      const response = await fetch(
        `${API_BASE_URL}/wallet/collections/active`,
        {
          headers: {
            'X-Wallet-Address': currentAddress || '',
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        setCollections(data.data.collections);
      }
    } catch (error) {
      console.error('获取NFT集合失败:', error);
      ToastManager.show('获取NFT集合失败', 'error');
    } finally {
      setLoadingCollections(false);
      setRefreshingCollections(false);
    }
  };

  // 处理从NFT详情页面返回的购买请求
  useEffect(() => {
    if (hasOpenedFromParamsRef.current) return;
    if (localParams.action === 'purchase' && localParams.nftId) {
      // 找到对应的NFT集合
      const targetCollection = collections.find(col => col.id === localParams.nftId);
      if (targetCollection) {
        setSelectedCollection(targetCollection);
        // 设置推荐码
        if (localParams.referralCode) {
          setReferralCode(localParams.referralCode as string);
        }
        // 打开购买弹窗（仅首次）
        setPurchaseModalVisible(true);
        hasOpenedFromParamsRef.current = true;
        // 重置密码验证状态
        resetPasswordVerification();
      }
    }
  }, [localParams, collections]);

  // 获取用户NFT
  const fetchUserNFTs = async (refresh = false) => {
    if (!currentAddress) return;

    if (refresh) {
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

      const data = await response.json();
      if (data.success) {
        setUserNFTs(data.data.nfts);
      }
    } catch (error) {
      console.error('获取用户NFT失败:', error);
      ToastManager.show('获取NFT失败', 'error');
    } finally {
      setLoadingNFTs(false);
      setRefreshingNFTs(false);
    }
  };

  // 获取推荐码信息
  const fetchReferralInfo = async () => {
    if (!currentAddress) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/referral/codes/${currentAddress}`
      );

      const data = await response.json();
      if (data.success && data.data) {
        setReferralInfo(data.data);

        // 获取推荐统计
        const statsResponse = await fetch(
          `${API_BASE_URL}/referral/stats/${currentAddress}`
        );
        const statsData = await statsResponse.json();
        if (statsData.success) {
          setReferralStats(statsData.data);
        }
      }
    } catch (error) {
      console.error('获取推荐码信息失败:', error);
    }
  };

  // 创建推荐码
  const createReferralCode = async () => {
    if (!currentAddress) return;

    setCreatingReferral(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/referral/create`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            wallet_address: currentAddress,
            commission_rate: 0.3,
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        setReferralInfo(data.data);
        ToastManager.show('推荐码创建成功！', 'success');
        fetchReferralInfo(); // 重新获取完整信息
      } else {
        ToastManager.show(data.message || '创建失败', 'error');
      }
    } catch (error) {
      console.error('创建推荐码失败:', error);
      ToastManager.show('创建失败，请稍后重试', 'error');
    } finally {
      setCreatingReferral(false);
    }
  };

  // 获取订单记录
  const fetchOrders = async (refresh = false) => {
    if (!currentAddress) return;

    if (refresh) {
      setRefreshingOrders(true);
    } else {
      setLoadingOrders(true);
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/wallet/orders/my?page=1&limit=20`,
        {
          headers: {
            'X-Wallet-Address': currentAddress,
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        setOrders(data.data.orders);
      }
    } catch (error) {
      console.error('获取订单记录失败:', error);
      ToastManager.show('获取订单记录失败', 'error');
    } finally {
      setLoadingOrders(false);
      setRefreshingOrders(false);
    }
  };

  // 获取用户推荐人信息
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
      }
    } catch (error) {
      console.error('获取用户推荐人信息失败:', error);
    }
  };

  // 购买NFT - 入口函数，包含密码验证
  const handlePurchase = async () => {
    console.log('[NFT购买] 开始购买流程');
    console.log('[NFT购买] 密码设置状态:', isPasswordSet);
    console.log('[NFT购买] 密码验证状态:', isPasswordVerified);

    // 检查NFT是否可购买
    if (!selectedCollection) {
      ToastManager.error({
        title: '购买失败',
        message: '请选择要购买的NFT'
      });
      return;
    }

    // 如果NFT不可购买，显示预购信息
    if (!selectedCollection.sale_info.is_active || !selectedCollection.sale_info.has_supply) {
      ToastManager.info({
        title: '预购提醒',
        message: selectedCollection.sale_info.is_active ?
          '该NFT即将发售，请关注最新动态' :
          '该NFT暂未开始发售，敬请期待'
      });
      return;
    }

    // 首先检查是否已经拥有该NFT
    setPurchasing(true);
    try {
      console.log('[NFT购买] 检查是否已拥有NFT...');
      const response = await fetch(
        `${API_BASE_URL}/wallet/users/${currentAddress}/nfts`,
        {
          headers: {
            'X-Wallet-Address': currentAddress,
          },
        }
      );

      const data = await response.json();
      console.log('[NFT购买] 用户NFT列表:', data);

      if (data.success && data.data.nfts && data.data.nfts.length > 0) {
        // 打印详细信息用于调试
        console.log('[NFT购买] 当前选中的collection.id:', selectedCollection.id);
        console.log('[NFT购买] 用户拥有的NFTs:', data.data.nfts);

        // 检查是否已拥有该系列的NFT
        const hasNFT = data.data.nfts.some((nft: any) => {
          console.log(`[NFT购买] 比较: NFT的collection_id=${nft.collection_id}, 选中的id=${selectedCollection.id}`);
          // 转换为字符串进行比较，避免类型不匹配
          return String(nft.collection_id) === String(selectedCollection.id) ||
            String(nft.collectionId) === String(selectedCollection.id) ||
            String(nft.collection?.id) === String(selectedCollection.id);
        });

        if (hasNFT) {
          setPurchasing(false);
          ToastManager.error({
            title: '购买失败',
            message: '您已经拥有该系列的NFT，每人限购一个'
          });
          return;
        }
      }
    } catch (error) {
      console.error('检查NFT失败:', error);
      setPurchasing(false);
      // 检查失败时提示用户
      ToastManager.error({
        title: '检查失败',
        message: '无法验证NFT持有状态，请稍后重试'
      });
      return; // 检查失败也要返回，避免继续购买
    }

    // 检查通过，重置purchasing状态
    setPurchasing(false);

    // 检查支付密码是否已设置
    if (!isPasswordSet) {
      console.log('[NFT购买] 密码未设置，弹出设置提示');
      Alert.alert(
        '请先设置支付密码',
        '为了保障您的资金安全，请先设置支付密码',
        [
          { text: '取消', style: 'cancel' },
          {
            text: '设置密码',
            style: 'default',
            onPress: () => {
              console.log('NFT页面：设置密码按钮被点击，跳转到首页');
              router.push('/(tabs)/?openPasswordModal=true');
            }
          }
        ]
      );
      return;
    }

    // 检查支付密码是否已验证
    if (!isPasswordVerified) {
      console.log('[NFT购买] 密码未验证，显示验证弹窗');
      // 标记有待处理的购买
      setPendingPurchase(true);
      // 先关闭购买弹窗，再显示密码验证弹窗
      setPurchaseModalVisible(false);
      setTimeout(() => {
        setPaymentPasswordVerifyModalVisible(true);
      }, 300);
      return;
    }

    // 密码验证通过，执行购买
    console.log('[NFT购买] 密码已验证，开始执行购买');
    executePurchase();
  };

  // 购买NFT - 添加密码验证后的实际购买函数
  const executePurchase = async () => {
    console.log('[executePurchase] 开始执行购买函数');
    if (!selectedCollection || !currentAddress) return;

    setPurchasing(true);

    try {
      // 1. 创建订单
      console.log('开始创建订单...');
      console.log('API地址:', `${API_BASE_URL}/wallet/orders/create`);

      // 自动填入用户推荐码（如果有的话）
      const finalReferralCode = referralCode || userReferrerInfo?.referral_code || undefined;

      console.log('请求参数:', {
        collection_id: parseInt(selectedCollection.id),
        quantity: purchaseQuantity,
        buyer_address: currentAddress,
        referral_code: finalReferralCode,
      });

      const orderResponse = await fetch(
        `${API_BASE_URL}/wallet/orders/create`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Wallet-Address': currentAddress,
          },
          body: JSON.stringify({
            collection_id: parseInt(selectedCollection.id),
            quantity: purchaseQuantity,
            buyer_address: currentAddress,
            referral_code: finalReferralCode,
          }),
        }
      );

      const orderData = await orderResponse.json();
      console.log('订单创建响应:', orderData);

      if (!orderData.success) {
        throw new Error(orderData.message || '创建订单失败');
      }

      const { order_id, payment_info } = orderData.data;
      console.log('支付信息:', payment_info);
      console.log('订单ID:', order_id);

      // 显示推荐码使用提示
      if (finalReferralCode) {
        ToastManager.success({
          title: '订单创建成功',
          message: `已使用推荐码: ${finalReferralCode}`,
        });
      } else {
        ToastManager.show('订单创建成功，准备支付...', 'success');
      }

      // 2. 获取当前账户私钥
      const account = getAccount(currentAddress);
      if (!account || !account.privateKey) {
        throw new Error('无法获取账户私钥');
      }

      // 3. 创建provider和wallet
      // 根据chain_id选择RPC
      let rpcUrl: string = CHAINS.bsc.rpcUrl; // 设置默认值
      let chainConfig = null;

      // 查找匹配的链配置
      for (const [key, config] of Object.entries(CHAINS)) {
        if (config.id === payment_info.chain_id) {
          chainConfig = config;
          rpcUrl = config.rpcUrl;
          break;
        }
      }

      // 如果没找到配置，使用默认RPC
      if (!chainConfig) {
        console.warn(`未找到chain_id ${payment_info.chain_id} 的配置，使用默认BSC RPC`);
        rpcUrl = CHAINS.bsc.rpcUrl;
      }

      console.log('创建provider，使用RPC:', rpcUrl);
      console.log('Chain ID:', payment_info.chain_id);
      console.log('Chain名称:', payment_info.chain);
      console.log('链配置:', chainConfig);

      const provider = new ethers.JsonRpcProvider(rpcUrl);

      const wallet = new ethers.Wallet(account.privateKey, provider);

      // 4. 检查网络
      try {
        console.log('开始检查网络...');
        const network = await provider.getNetwork();
        console.log('当前网络信息:', network);
        console.log('当前chainId:', Number(network.chainId));
        console.log('期望chainId:', payment_info.chain_id);

        if (Number(network.chainId) !== payment_info.chain_id) {
          throw new Error(`请切换到${payment_info.chain}网络`);
        }
      } catch (networkError: any) {
        console.error('网络检查失败:', networkError);
        console.error('错误详情:', networkError.message);
        throw new Error(`无法连接到${payment_info.chain}网络: ${networkError.message}`);
      }

      // 5. USDT合约实例
      const usdtContract = new ethers.Contract(
        payment_info.usdt_contract,
        [
          'function balanceOf(address owner) view returns (uint256)',
          'function decimals() view returns (uint8)',
          'function approve(address spender, uint256 amount) returns (bool)',
          'function allowance(address owner, address spender) view returns (uint256)',
        ],
        wallet
      );

      // 6. 检查余额
      const balance = await usdtContract.balanceOf(currentAddress);
      const requiredAmount = BigInt(payment_info.amount);

      if (BigInt(balance) < requiredAmount) {
        throw new Error(`USDT余额不足，需要 ${payment_info.amount_display}`);
      }

      // 7. 检查并授权
      const allowance = await usdtContract.allowance(currentAddress, payment_info.payment_contract);

      if (BigInt(allowance) < requiredAmount) {
        ToastManager.show('授权USDT中...', 'info');
        const approveTx = await usdtContract.approve(payment_info.payment_contract, requiredAmount.toString());
        await approveTx.wait();
        ToastManager.show('USDT授权成功', 'success');
      }

      // 8. 调用支付合约
      const paymentContract = new ethers.Contract(
        payment_info.payment_contract,
        [
          'function purchaseNFT(uint256 amount, bytes32 orderId, string calldata nftMetadata)',
        ],
        wallet
      );

      ToastManager.show('正在支付...', 'info');
      const purchaseTx = await paymentContract.purchaseNFT(
        requiredAmount,
        payment_info.order_hash,
        payment_info.transaction_data.params[2],
        {
          gasLimit: 300000,
        }
      );

      await purchaseTx.wait();
      ToastManager.show('支付成功！NFT正在铸造中...', 'success');

      // 9. 关闭购买弹窗并刷新数据
      setPurchaseModalVisible(false);
      setPurchaseQuantity(1);
      setReferralCode('');
      resetPasswordVerification();

      // 刷新相关数据
      fetchOrders();
      setTimeout(() => {
        fetchUserNFTs();
      }, 5000); // 5秒后刷新NFT列表

      // 跳转到新增收货地址页面
      setTimeout(() => {
        router.push({
          pathname: '/add-shipping-address',
          params: {
            nftId: selectedCollection.id,
            nftName: selectedCollection.name,
            purchaseId: order_id,
          }
        });
      }, 2000);

    } catch (error: any) {
      console.error('购买失败:', error);
      ToastManager.show(error.message || '购买失败', 'error');
    } finally {
      setPurchasing(false);
    }
  };

  // 监听URL参数变化，更新标签页
  useEffect(() => {
    const tabParam = searchParams.tab as string;
    if (tabParam && ['marketplace', 'mynfts', 'referral', 'history'].includes(tabParam)) {
      setActiveTab(tabParam as TabType);
    }
  }, [searchParams.tab]);

  // Tab切换时加载数据
  useEffect(() => {
    if (!isWalletConnected) return;

    // Android平台延迟加载，避免同时发起多个请求
    const loadData = () => {
      switch (activeTab) {
        case 'marketplace':
          if (collections.length === 0) fetchCollections();
          break;
        case 'mynfts':
          if (userNFTs.length === 0) fetchUserNFTs();
          break;
        case 'referral':
          if (!referralInfo) fetchReferralInfo();
          break;
        case 'history':
          if (orders.length === 0) fetchOrders();
          break;
      }
    };

    if (Platform.OS === 'android') {
      // Android延迟100ms加载
      const timer = setTimeout(loadData, 100);
      return () => clearTimeout(timer);
    } else {
      loadData();
    }
  }, [activeTab, isWalletConnected, currentAddress]);

  // 切换钱包时清理数据
  useEffect(() => {
    // 清理所有用户相关数据
    setUserNFTs([]);
    setReferralInfo(null);
    setReferralStats(null);
    setOrders([]);
    setSelectedCollection(null);
    setSelectedNFT(null);
    setUserReferrerInfo(null); // 清理推荐人信息

    // 重新加载当前tab的数据
    if (!isWalletConnected) return;

    // Android平台延迟加载
    const reloadData = () => {
      // 首先获取用户推荐人信息（用于购买时自动填入）
      fetchUserReferrerInfo();

      switch (activeTab) {
        case 'marketplace':
          fetchCollections();
          break;
        case 'mynfts':
          fetchUserNFTs();
          break;
        case 'referral':
          fetchReferralInfo();
          break;
        case 'history':
          fetchOrders();
          break;
      }
    };

    if (Platform.OS === 'android') {
      const timer = setTimeout(reloadData, 200);
      return () => clearTimeout(timer);
    } else {
      reloadData();
    }
  }, [currentAddress]);

  // 渲染Tab按钮
  const TabButton: React.FC<{
    tab: TabType;
    icon: string;
    label: string;
  }> = ({ tab, icon, label }) => (
    <TouchableOpacity
      style={[
        styles.tabButton,
        activeTab === tab && styles.activeTabButton,
      ]}
      onPress={() => setActiveTab(tab)}
    >
      <Ionicons
        name={icon as any}
        size={20}
        color={activeTab === tab ? '#8b5cf6' : isDark ? '#9CA3AF' : '#6B7280'}
      />
      <ThemedText
        style={[
          styles.tabLabel,
          activeTab === tab && styles.activeTabLabel,
          { color: activeTab === tab ? '#8b5cf6' : isDark ? '#9CA3AF' : '#6B7280' },
        ]}
      >
        {label}
      </ThemedText>
    </TouchableOpacity>
  );

  // 渲染NFT集合卡片
  const renderCollectionCard = ({ item }: { item: NFTCollection }) => (
    <TouchableOpacity
      style={[
        styles.collectionCard,
        getCardStyle(isDark),
      ]}
      onPress={() => {
        // 修改逻辑：所有NFT都可以点击查看详情，不限制购买状态
        console.log('点击NFT集合:', item.name, '图片URL:', item.image_url);
        setSelectedCollection(item);

        // 自动填入用户推荐码（如果有的话）
        if (userReferrerInfo?.referral_code) {
          setReferralCode(userReferrerInfo.referral_code);
          console.log('自动填入推荐码:', userReferrerInfo.referral_code);
        } else {
          setReferralCode(''); // 清空推荐码
        }

        // 跳转到NFT详情页面
        router.push({
          pathname: '/nft-detail',
          params: {
            nftId: item.id,
            nftName: item.name,
            nftPrice: item.price,
            nftImageUrl: item.image_url,
            isActive: item.sale_info.is_active.toString(),
            hasSupply: item.sale_info.has_supply.toString(),
          }
        });
      }}
    >
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: item.image_url || 'https://via.placeholder.com/300' }}
          style={styles.collectionImage}
          resizeMode="cover"
        />
      </View>
      <View style={styles.collectionInfo}>
        <ThemedText style={[styles.collectionName, getTextStyle(isDark, 14)]} numberOfLines={1}>
          {item.name}
        </ThemedText>
        <ThemedText style={[styles.collectionPrice, { color: '#8b5cf6' }]}>
          {item.price && parseFloat(item.price).toFixed(3)} USDT
        </ThemedText>
        <View style={styles.collectionStats}>
          <ThemedText style={[styles.collectionStat, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
            剩余: {item.available_supply}/{item.total_supply}
          </ThemedText>
          <ThemedText style={[
            styles.statusText,
            {
              color: item.sold_out ? '#EF4444' :
                !item.sale_info.is_active ? '#F59E0B' :
                  !item.sale_info.has_supply ? '#6B7280' : '#10B981'
            }
          ]}>
            {item.sold_out ? '已售罄' :
              !item.sale_info.is_active ? '预购中' :
                !item.sale_info.has_supply ? '即将发售' : item.status_text}
          </ThemedText>
        </View>
      </View>
    </TouchableOpacity>
  );

  // 渲染用户NFT卡片
  const renderUserNFTCard = ({ item }: { item: UserNFT }) => (
    <TouchableOpacity
      style={[
        styles.nftCard,
        getCardStyle(isDark),
      ]}
      onPress={() => {
        setSelectedNFT(item);
        setDetailModalVisible(true);
      }}
    >
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: item.image_url || 'https://via.placeholder.com/300' }}
          style={styles.nftImage}
          resizeMode="cover"
        />
      </View>
      <View style={styles.nftInfo}>
        <ThemedText style={[styles.nftName, getTextStyle(isDark, 14)]} numberOfLines={1}>
          {item.collection_name} #{item.sequence_id}
        </ThemedText>
        <ThemedText style={[styles.nftDesc, { color: isDark ? '#9CA3AF' : '#6B7280' }]} numberOfLines={2}>
          {item.collection_description}
        </ThemedText>
      </View>
    </TouchableOpacity>
  );

  // 渲染订单记录
  const renderOrderItem = ({ item }: { item: Order }) => (
    <View style={[styles.orderCard, getCardStyle(isDark)]}>
      <View style={styles.orderHeader}>
        <ThemedText style={[styles.orderDate, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
          {new Date(item.created_at).toLocaleDateString()}
        </ThemedText>
        <View
          style={[
            styles.orderStatusBadge,
            { backgroundColor: item.status === 3 ? '#10B981' : '#F59E0B' },
          ]}
        >
          <ThemedText style={styles.orderStatusText}>{item.status_text}</ThemedText>
        </View>
      </View>
      <View style={styles.orderContent}>
        <Image
          source={{ uri: item.collection.image_url || 'https://via.placeholder.com/300' }}
          style={styles.orderImage}
          resizeMode="cover"
        />
        <View style={styles.orderInfo}>
          <ThemedText style={[styles.orderName, getTextStyle(isDark, 14)]}>
            {item.collection.name}
          </ThemedText>
          <ThemedText style={[styles.orderDetail, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
            数量: {item.quantity} | 金额: {item.total_amount} USDT
          </ThemedText>
          {item.payment_tx_hash && (
            <TouchableOpacity
              onPress={async () => {
                try {
                  await Clipboard.setStringAsync(item.payment_tx_hash!);
                  ToastManager.show('交易哈希已复制', 'success');
                } catch (error) {
                  console.error('复制失败:', error);
                  ToastManager.show('复制失败，请重试', 'error');
                }
              }}
            >
              <ThemedText style={styles.orderTxHash}>
                交易: {formatAddress(item.payment_tx_hash)}
              </ThemedText>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );

  // 渲染内容
  const renderContent = () => {
    if (!isWalletConnected) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="wallet-outline" size={64} color="#8b5cf6" />
          <ThemedText style={[styles.emptyTitle, { color: isDark ? '#fff' : '#1A202C' }]}>
            请先连接钱包
          </ThemedText>
          <ThemedText style={[styles.emptySubtitle, { color: isDark ? '#CBD5E0' : '#718096' }]}>
            连接Life钱包以使用NFT功能
          </ThemedText>
        </View>
      );
    }

    switch (activeTab) {
      case 'marketplace':
        return (
          <FlatList
            key="marketplace-list"
            data={collections}
            renderItem={renderCollectionCard}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.row}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshingCollections}
                onRefresh={() => fetchCollections(true)}
                tintColor="#8b5cf6"
              />
            }
            ListEmptyComponent={
              loadingCollections ? (
                <LoadingSpinner size="large" color="#8b5cf6" />
              ) : (
                <View style={styles.emptyContainer}>
                  <Ionicons name="cube-outline" size={64} color="#8b5cf6" />
                  <ThemedText style={[styles.emptyTitle, { color: isDark ? '#fff' : '#1A202C' }]}>
                    暂无NFT集合
                  </ThemedText>
                  <ThemedText style={[styles.emptySubtitle, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    当前没有可用的NFT集合，请稍后再来查看
                  </ThemedText>
                </View>
              )
            }
          />
        );

      case 'mynfts':
        return (
          <FlatList
            key="mynfts-list"
            data={userNFTs}
            renderItem={renderUserNFTCard}
            keyExtractor={(item) => `${item.collection_id}-${item.sequence_id}`}
            numColumns={2}
            columnWrapperStyle={styles.row}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshingNFTs}
                onRefresh={() => fetchUserNFTs(true)}
                tintColor="#8b5cf6"
              />
            }
            ListEmptyComponent={
              loadingNFTs ? (
                <LoadingSpinner size="large" color="#8b5cf6" />
              ) : (
                <View style={styles.emptyContainer}>
                  <Ionicons name="image-outline" size={64} color="#8b5cf6" />
                  <ThemedText style={[styles.emptyTitle, { color: isDark ? '#fff' : '#1A202C' }]}>
                    暂无NFT
                  </ThemedText>
                  <ThemedText style={[styles.emptySubtitle, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    前往NFT商城购买您的第一个NFT
                  </ThemedText>
                </View>
              )
            }
          />
        );

      case 'referral':
        return (
          <ScrollView
            contentContainerStyle={styles.referralContainer}
            refreshControl={
              <RefreshControl
                refreshing={false}
                onRefresh={fetchReferralInfo}
                tintColor="#8b5cf6"
              />
            }
            {...getScrollViewProps()}
          >
            {referralInfo ? (
              <>
                {/* 推荐码卡片 - 优化安卓显示 */}
                <View
                  style={[
                    styles.referralGradientCard,
                    Platform.OS === 'android' && styles.androidShadow,
                    { backgroundColor: isDark ? '#2D3748' : '#fff' }
                  ]}
                >
                  <View style={styles.referralHeaderIcon}>
                    <Ionicons name="gift" size={32} color="#8b5cf6" />
                  </View>
                  <ThemedText style={[styles.referralGradientTitle, { color: isDark ? '#fff' : '#1A202C' }]}>
                    我的专属推荐码
                  </ThemedText>
                  <View style={styles.referralCodeBox}>
                    <ThemedText style={styles.referralCodeText}>
                      {referralInfo.code}
                    </ThemedText>
                    <TouchableOpacity
                      style={styles.copyCodeButton}
                      onPress={async () => {
                        try {
                          await Clipboard.setStringAsync(referralInfo.code);
                          ToastManager.show('推荐码已复制', 'success');
                        } catch (error) {
                          console.error('复制失败:', error);
                          ToastManager.show('复制失败，请重试', 'error');
                        }
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="copy" size={20} color="#8b5cf6" />
                      <ThemedText style={styles.copyButtonText}>复制</ThemedText>
                    </TouchableOpacity>
                  </View>
                  <ThemedText style={[styles.referralSubtext, { color: isDark ? '#A0AEC0' : '#718096' }]}>
                    分享推荐码，每笔订单获得30%佣金
                  </ThemedText>
                </View>

                {/* 统计数据卡片组 - 优化安卓布局 */}
                <View style={styles.statsContainer}>
                  <View style={[styles.statCard, getCardStyle(isDark), Platform.OS === 'android' && styles.androidStatCard]}>
                    <View style={[styles.statIconContainer, { backgroundColor: 'rgba(139, 92, 246, 0.1)' }]}>
                      <Ionicons name="people" size={24} color="#8b5cf6" />
                    </View>
                    <ThemedText style={[styles.statCardValue, getTextStyle(isDark, 24)]}>
                      {referralStats?.total_referrals || 0}
                    </ThemedText>
                    <ThemedText style={[styles.statCardLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                      推荐人数
                    </ThemedText>
                  </View>

                  <View style={[styles.statCard, getCardStyle(isDark), Platform.OS === 'android' && styles.androidStatCard]}>
                    <View style={[styles.statIconContainer, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
                      <Ionicons name="cash" size={24} color="#10B981" />
                    </View>
                    <ThemedText style={[styles.statCardValue, getTextStyle(isDark, 24)]}>
                      {parseFloat(referralStats?.total_commission || '0').toFixed(2)}
                    </ThemedText>
                    <ThemedText style={[styles.statCardLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                      累计佣金(USDT)
                    </ThemedText>
                  </View>

                  <View style={[styles.statCard, getCardStyle(isDark), Platform.OS === 'android' && styles.androidStatCard]}>
                    <View style={[styles.statIconContainer, { backgroundColor: 'rgba(245, 158, 11, 0.1)' }]}>
                      <Ionicons name="time" size={24} color="#F59E0B" />
                    </View>
                    <ThemedText style={[styles.statCardValue, getTextStyle(isDark, 24)]}>
                      {referralStats?.pending_commissions || 0}
                    </ThemedText>
                    <ThemedText style={[styles.statCardLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                      待发放
                    </ThemedText>
                  </View>
                </View>

              </>
            ) : (
              <View style={[styles.createReferralCard, getCardStyle(isDark)]}>
                <LinearGradient
                  colors={['rgba(139, 92, 246, 0.1)', 'rgba(107, 33, 168, 0.05)']}
                  style={styles.createReferralGradient}
                >
                  <Ionicons name="gift-outline" size={80} color="#8b5cf6" />
                  <ThemedText style={[styles.createReferralTitle, getTextStyle(isDark, 24)]}>
                    成为推荐大使
                  </ThemedText>
                  <ThemedText style={[styles.createReferralDesc, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                    创建您的专属推荐码，邀请好友购买NFT{'\n'}即可获得30%的推荐佣金！
                  </ThemedText>
                  <CustomButton
                    title={creatingReferral ? '创建中...' : '立即创建推荐码'}
                    onPress={createReferralCode}
                    disabled={creatingReferral}
                    style={styles.createReferralButton}
                  />
                </LinearGradient>
              </View>
            )}
          </ScrollView>
        );

      case 'history':
        return (
          <FlatList
            key="history-list"
            data={orders}
            renderItem={renderOrderItem}
            keyExtractor={(item) => item.order_no}
            numColumns={1}
            contentContainerStyle={styles.ordersListContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshingOrders}
                onRefresh={() => fetchOrders(true)}
                tintColor="#8b5cf6"
              />
            }
            ListEmptyComponent={
              loadingOrders ? (
                <LoadingSpinner size="large" color="#8b5cf6" />
              ) : (
                <View style={styles.emptyContainer}>
                  <Ionicons name="receipt-outline" size={64} color="#8b5cf6" />
                  <ThemedText style={[styles.emptyTitle, { color: isDark ? '#fff' : '#1A202C' }]}>
                    暂无交易记录
                  </ThemedText>
                </View>
              )
            }
          />
        );

      default:
        return null;
    }
  };

  return (
    <ThemedView style={styles.container}>
      {/* Header - 简化版 */}
      <LinearGradient
        colors={isDark ? ['#2d1b69', '#5b21b6'] : ['#f3f4f6', '#ffffff']}
        style={styles.header}
      />

      {/* 页面标题 - 参考会议页面设计 */}
      <View style={styles.titleSection}>
        <Ionicons name="cube" size={40} color="#8b5cf6" />
        <ThemedText style={[styles.pageTitle, { color: isDark ? '#fff' : '#1A202C' }]}>
          LIFE NFT
        </ThemedText>
      </View>

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: isDark ? '#1A202C' : '#fff' }]}>
        <TabButton tab="marketplace" icon="storefront-outline" label="NFT商城" />
        <TabButton tab="mynfts" icon="images-outline" label="我的NFT" />
        <TabButton tab="referral" icon="gift-outline" label="推荐收益" />
        <TabButton tab="history" icon="receipt-outline" label="交易记录" />
      </View>

      {/* Content */}
      {renderContent()}

      {/* Purchase Modal */}
      <Modal
        visible={purchaseModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setPurchaseModalVisible(false);
          setSelectedCollection(null);
          hasOpenedFromParamsRef.current = false;
          // 清理URL参数，避免再次自动触发
          try {
            router.setParams({ action: undefined, nftId: undefined, referralCode: undefined } as any);
          } catch { }
          resetPasswordVerification();
        }}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.modalContent, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.modalHeader}>
                <ThemedText style={[styles.modalTitle, getTextStyle(isDark, 18)]}>
                  {selectedCollection?.sale_info.is_active && selectedCollection?.sale_info.has_supply ?
                    `购买 ${selectedCollection?.name}` :
                    `预购 ${selectedCollection?.name}`}
                </ThemedText>
                <TouchableOpacity onPress={() => {
                  setPurchaseModalVisible(false);
                  setSelectedCollection(null);
                  hasOpenedFromParamsRef.current = false;
                  try {
                    router.setParams({ action: undefined, nftId: undefined, referralCode: undefined } as any);
                  } catch { }
                  resetPasswordVerification();
                }}>
                  <Ionicons name="close" size={24} color={isDark ? '#fff' : '#1A202C'} />
                </TouchableOpacity>
              </View>

              {selectedCollection && (
                <>
                  <View style={styles.modalImageContainer}>
                    <Image
                      source={{ uri: selectedCollection.image_url || 'https://via.placeholder.com/300' }}
                      style={styles.modalImage}
                      resizeMode="cover"
                    />
                  </View>

                  <ThemedText style={[styles.modalPrice, { color: '#8b5cf6' }]}>
                    单价: {parseFloat(selectedCollection.price).toFixed(3)} USDT
                  </ThemedText>

                  {/* 显示NFT状态信息 */}
                  {!selectedCollection.sale_info.is_active && (
                    <View style={styles.statusInfoContainer}>
                      <Ionicons name="time-outline" size={20} color="#F59E0B" />
                      <ThemedText style={[styles.statusInfoText, { color: '#F59E0B' }]}>
                        该NFT暂未开始发售，敬请期待
                      </ThemedText>
                    </View>
                  )}

                  {!selectedCollection.sale_info.has_supply && (
                    <View style={styles.statusInfoContainer}>
                      <Ionicons name="alert-circle-outline" size={20} color="#6B7280" />
                      <ThemedText style={[styles.statusInfoText, { color: '#6B7280' }]}>
                        该NFT即将发售，请关注最新动态
                      </ThemedText>
                    </View>
                  )}

                  <View style={styles.quantityContainer}>
                    <ThemedText style={[styles.inputLabel, getTextStyle(isDark, 14)]}>
                      购买数量: 1个 (每人限购)
                    </ThemedText>
                  </View>

                  <View style={styles.referralInputContainer}>
                    <ThemedText style={[styles.inputLabel, getTextStyle(isDark, 14)]}>
                      推荐码 (选填):
                    </ThemedText>
                    <TextInput
                      style={[
                        styles.referralInput,
                        getInputStyle(isDark),
                      ]}
                      value={referralCode}
                      onChangeText={setReferralCode}
                      placeholder={
                        userReferrerInfo?.referral_code
                          ? `已自动填入: ${userReferrerInfo.referral_code}`
                          : "输入推荐码"
                      }
                      placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                    />
                    {/* 显示推荐码来源提示 */}
                    {userReferrerInfo?.referral_code && (
                      <ThemedText style={[styles.referralHint, { color: '#8b5cf6', fontSize: 12, marginTop: 4 }]}>
                        💡 已自动填入您注册时使用的推荐码
                      </ThemedText>
                    )}
                  </View>

                  <View style={styles.totalContainer}>
                    <ThemedText style={[styles.totalLabel, getTextStyle(isDark, 16)]}>
                      总价:
                    </ThemedText>
                    <ThemedText style={[styles.totalPrice, { color: '#8b5cf6' }]}>
                      {parseFloat(selectedCollection.price).toFixed(3)} USDT
                    </ThemedText>
                  </View>

                  {selectedCollection.sale_info.is_active && selectedCollection.sale_info.has_supply ? (
                    <CustomButton
                      title={purchasing ? '处理中...' : '确认购买'}
                      onPress={handlePurchase}
                      disabled={purchasing}
                      style={{ marginTop: 20 }}
                    />
                  ) : (
                    <View style={styles.preorderStatusContainer}>
                      <ThemedText style={[styles.preorderStatusText, {
                        color: !selectedCollection.sale_info.is_active ? '#F59E0B' : '#6B7280'
                      }]}>
                        {!selectedCollection.sale_info.is_active ? '预购中' : '即将发售'}
                      </ThemedText>
                    </View>
                  )}
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* NFT Detail Modal */}
      <Modal
        visible={detailModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.detailModalContent, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setDetailModalVisible(false)}
            >
              <Ionicons name="close" size={24} color={isDark ? '#fff' : '#1A202C'} />
            </TouchableOpacity>

            {selectedNFT && (
              <>
                <View style={styles.detailImageContainer}>
                  <Image
                    source={{ uri: selectedNFT.image_url || 'https://via.placeholder.com/300' }}
                    style={styles.detailImage}
                    resizeMode="cover"
                  />
                </View>
                <ThemedText style={[styles.detailName, getTextStyle(isDark, 20)]}>
                  {selectedNFT.collection_name} #{selectedNFT.sequence_id}
                </ThemedText>
                <ThemedText style={[styles.detailDesc, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                  {selectedNFT.collection_description}
                </ThemedText>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* 支付密码验证弹窗 */}
      <PaymentPasswordVerifyModal
        visible={paymentPasswordVerifyModalVisible}
        onClose={() => {
          setPaymentPasswordVerifyModalVisible(false);
          setPendingPurchase(false);
        }}
        onSuccess={() => {
          setPaymentPasswordVerifyModalVisible(false);
          // 验证成功后，检查是否有待处理的购买
          if (pendingPurchase) {
            setPendingPurchase(false);
            // 执行购买
            executePurchase();
          }
        }}
        title="验证支付密码"
        message="请输入您的支付密码以确认NFT购买"
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    height: Platform.OS === 'ios' ? 50 : 30,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: 32,
    paddingTop: 20,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '600',
    marginTop: 12,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
  },
  activeTabButton: {
    borderBottomWidth: 2,
    borderBottomColor: '#8b5cf6',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  activeTabLabel: {
    color: '#8b5cf6',
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    paddingTop: 20,
  },
  row: {
    justifyContent: 'space-between',
  },
  collectionCard: {
    width: CARD_WIDTH,
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  imageContainer: {
    width: CARD_WIDTH,
    height: CARD_WIDTH,
    backgroundColor: '#f0f0f0',
    overflow: 'hidden',
  },
  collectionImage: {
    width: '100%',
    height: '100%',
  },
  collectionInfo: {
    padding: 12,
  },
  collectionName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  collectionPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  collectionStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  collectionStat: {
    fontSize: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  nftCard: {
    width: CARD_WIDTH,
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  nftImage: {
    width: '100%',
    height: '100%',
  },
  nftInfo: {
    padding: 12,
  },
  nftName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  nftDesc: {
    fontSize: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  referralContainer: {
    padding: 20,
    paddingTop: 24,
  },
  referralCard: {
    borderRadius: 12,
    marginBottom: 16,
  },
  referralTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  referralCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  referralCode: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#8b5cf6',
  },
  copyButton: {
    padding: 8,
  },
  statsCard: {
    borderRadius: 12,
    marginBottom: 16,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#8b5cf6',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  referralNote: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 20,
  },
  createReferralCard: {
    borderRadius: 12,
    padding: 30,
    alignItems: 'center',
  },
  createReferralTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  createReferralDesc: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  // 新增推荐收益页面优化样式
  referralGradientCard: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      android: {
        elevation: 8,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      },
    }),
  },
  androidShadow: {
    elevation: 8,
  },
  referralHeaderIcon: {
    marginBottom: 12,
  },
  referralGradientTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
  },
  referralCodeBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: Platform.OS === 'ios' ? 20 : 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 16,
    minHeight: Platform.OS === 'ios' ? 68 : 60,
  },
  referralCodeText: {
    fontSize: Platform.OS === 'ios' ? 26 : 28,
    fontWeight: 'bold',
    color: '#8b5cf6',
    letterSpacing: 2,
    lineHeight: Platform.OS === 'ios' ? 32 : 34,
    includeFontPadding: false,
  },
  copyCodeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  copyButtonText: {
    fontSize: 14,
    color: '#8b5cf6',
    fontWeight: '600',
  },
  referralSubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    minWidth: '30%',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  androidStatCard: {
    elevation: 4,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statCardValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statCardLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  referralInfoCard: {
    borderRadius: 12,
    padding: 20,
  },
  referralInfoTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  referralSteps: {
    gap: 16,
  },
  referralStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#8b5cf6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  createReferralGradient: {
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
  },
  createReferralButton: {
    marginTop: 24,
    paddingHorizontal: 32,
  },
  ordersListContent: {
    padding: 16,
    paddingTop: 20,
  },
  orderCard: {
    borderRadius: 12,
    marginBottom: 16,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderDate: {
    fontSize: 12,
  },
  orderStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  orderStatusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  orderContent: {
    flexDirection: 'row',
    gap: 12,
  },
  orderImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  orderInfo: {
    flex: 1,
  },
  orderName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  orderDetail: {
    fontSize: 12,
    marginBottom: 4,
  },
  orderTxHash: {
    fontSize: 11,
    color: '#8b5cf6',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
    borderRadius: 16,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalImageContainer: {
    width: 200,
    height: 200,
    alignSelf: 'center',
    marginBottom: 20,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    overflow: 'hidden',
  },
  modalImage: {
    width: '100%',
    height: '100%',
  },
  modalPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  quantityContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityInput: {
    width: 60,
    height: 36,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
  referralInputContainer: {
    marginBottom: 16,
  },
  referralInput: {
    height: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  totalPrice: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  statusInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    marginBottom: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  statusInfoText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
    textAlign: 'center',
  },
  detailModalContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 20,
  },
  closeButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    zIndex: 1,
  },
  detailImageContainer: {
    width: 250,
    height: 250,
    alignSelf: 'center',
    marginBottom: 20,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    overflow: 'hidden',
  },
  detailImage: {
    width: '100%',
    height: '100%',
  },
  detailName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  detailDesc: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  preorderStatusContainer: {
    alignItems: 'center',
    marginTop: 20,
    paddingVertical: 12,
  },
  preorderStatusText: {
    fontSize: 16,
    fontWeight: '600',
  },
  referralHint: {
    textAlign: 'center',
    marginTop: 8,
  },
});