import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView, StatusBar, Dimensions, Modal, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Svg, { Path, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useWallet } from '@/contexts/WalletContext';
import { ApiError, fetchVerificationStatus } from '@/utils/ctoc';
import type { VerificationStatus } from '@/utils/ctoc';

interface TradeItem {
  id: string;
  username: string;
  completionRate: string;
  timeLimit: string;
  price: string;
  currency: string;
  limitRange: string;
  available: string;
  paymentMethod: string;
}

const C2CScreen = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<'buy' | 'sell'>('sell');
  const [paymentFilter, setPaymentFilter] = useState('支付方式');
  const [amountFilter, setAmountFilter] = useState('金额');
  const [showAdContent, setShowAdContent] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [activeNavTab, setActiveNavTab] = useState('c2c');
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus | null>(null);
  const [isLoadingVerification, setIsLoadingVerification] = useState(false);
  const [publishModalMode, setPublishModalMode] = useState<'prompt' | 'loading'>('prompt');
  const [publishError, setPublishError] = useState<string | null>(null);
  const { currentAddress } = useWallet();

  const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

  const tradeData: TradeItem[] = [
    {
      id: '1',
      username: 'User-01a11',
      completionRate: '6366（100.00%）',
      timeLimit: '15分钟',
      price: '7.08',
      currency: 'Lif',
      limitRange: '160-11099 Lif',
      available: '￥152',
      paymentMethod: '支付宝'
    },
    {
      id: '2',
      username: 'User-01a11',
      completionRate: '6366（100.00%）',
      timeLimit: '15分钟',
      price: '7.08',
      currency: 'Lif',
      limitRange: '1054-187871 Lif',
      available: '￥152',
      paymentMethod: '支付宝'
    },
    {
      id: '3',
      username: 'User-01a11',
      completionRate: '6366（100.00%）',
      timeLimit: '15分钟',
      price: '7.08',
      currency: 'Lif',
      limitRange: '1550-178891 Lif',
      available: '￥152',
      paymentMethod: '支付宝'
    }
  ];

  const handleGoBack = () => {
    router.back();
  };

  const handleSellAction = (item: TradeItem) => {
    // 根据当前activeTab跳转到对应页面
    if (activeTab === 'buy') {
      router.push('/merchant-certification-buy');
    } else if (activeTab === 'sell') {
      router.push('/merchant-certification-sell');
    }
    console.log('跳转操作:', activeTab, item);
  };

  const handleBottomNavigation = (tab: string) => {
    // 处理底部导航
    console.log('导航到:', tab);
    setActiveNavTab(tab);

    if (tab === 'ads') {
      // 在当前页面显示广告内容，而不是跳转
      setShowAdContent(true);
    } else if (tab === 'c2c') {
      // 切换回C2C主页面
      setShowAdContent(false);
    } else if (tab === 'orders') {
      // 跳转到订单页面
      setShowAdContent(false);
      router.push('/orders');
    } else if (tab === 'chat') {
      // 跳转到聊天页面
      setShowAdContent(false);
      router.push('/chat');
    } else if (tab === 'profile') {
      // 跳转到个人资料页面
      setShowAdContent(false);
      router.push('/profile');
    } else {
      // 其他导航项可以正常跳转
      setShowAdContent(false);
      // 这里可以添加跳转到其他页面的逻辑
    }
  };

  const resolveVerificationErrorMessage = useCallback((error: unknown) => {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        return '\u672a\u6388\u6743\u8bbf\u95ee\uff0c\u8bf7\u5148\u767b\u5f55\u6216\u91cd\u65b0\u8fde\u63a5\u94b1\u5305';
      }
      if (error.status === 429) {
        return '\u8bf7\u6c42\u8fc7\u4e8e\u9891\u7e41\uff0c\u8bf7\u7a0d\u5019\u518d\u8bd5';
      }
      if (error.status && error.status >= 500) {
        return '\u670d\u52a1\u5668\u6682\u65f6\u4e0d\u53ef\u7528\uff0c\u8bf7\u7a0d\u540e\u518d\u8bd5';
      }
      if (error.message) {
        return error.message;
      }
    } else if (error instanceof Error) {
      const message = error.message || '';
      const statusMatch = message.match(/(\d{3})(?!.*\d)/);
      const status = statusMatch ? parseInt(statusMatch[1], 10) : undefined;

      if (status === 401 || message.includes('\u672a\u6388\u6743')) {
        return '\u672a\u6388\u6743\u8bbf\u95ee\uff0c\u8bf7\u5148\u767b\u5f55\u6216\u91cd\u65b0\u8fde\u63a5\u94b1\u5305';
      }
      if (status === 429 || message.includes('\u8bf7\u6c42\u8fc7\u4e8e\u9891\u7e41')) {
        return '\u8bf7\u6c42\u8fc7\u4e8e\u9891\u7e41\uff0c\u8bf7\u7a0d\u5019\u518d\u8bd5';
      }
      if (status && status >= 500) {
        return '\u670d\u52a1\u5668\u6682\u65f6\u4e0d\u53ef\u7528\uff0c\u8bf7\u7a0d\u540e\u518d\u8bd5';
      }
      if (message && !message.startsWith('Verification status request failed')) {
        return message;
      }
    }
    return '\u83b7\u53d6\u8ba4\u8bc1\u72b6\u6001\u5931\u8d25\uff0c\u8bf7\u7a0d\u5019\u518d\u8bd5';
  }, []);



  const refreshVerificationStatus = useCallback(async () => {
    if (!currentAddress) {
      setVerificationStatus(null);
      return null;
    }

    setIsLoadingVerification(true);
    setPublishError(null);

    try {
      const data = await fetchVerificationStatus(currentAddress);
      setVerificationStatus(data);
      setPublishError(null);
      return data;
    } catch (error) {
      console.warn('Failed to fetch verification status', error);
      setVerificationStatus(null);
      setPublishError('获取审核状态失败，请稍后重试');
      return null;
    } finally {
      setIsLoadingVerification(false);
    }
  }, [currentAddress]);

  useEffect(() => {
    if (!showAdContent) {
      return;
    }

    refreshVerificationStatus();
  }, [showAdContent, refreshVerificationStatus]);

  const handlePublishFlow = useCallback((status: VerificationStatus | null) => {
    if (!status) {
      setPublishModalMode('prompt');
      setShowPublishModal(true);
      return;
    }

    const { team_leader_status: teamLeaderStatus } = status;

    if (teamLeaderStatus.is_leader) {
      setShowPublishModal(false);
      router.push('/publish-ad');
      return;
    }

    if (teamLeaderStatus.application_status === 'pending') {
      setShowPublishModal(false);
      Alert.alert('提示', '请耐心等待审核');
      return;
    }

    setPublishError(null);
    setPublishModalMode('prompt');
    setShowPublishModal(true);
  }, [router]);

  const handlePublishAdPress = useCallback(async () => {
    if (verificationStatus) {
      handlePublishFlow(verificationStatus);
      return;
    }

    if (isLoadingVerification) {
      setPublishModalMode('loading');
      setShowPublishModal(true);
      return;
    }

    setPublishModalMode('loading');
    setShowPublishModal(true);

    const latestStatus = await refreshVerificationStatus();

    if (!latestStatus) {
      setPublishModalMode('prompt');
      return;
    }

    handlePublishFlow(latestStatus);
  }, [verificationStatus, isLoadingVerification, refreshVerificationStatus, handlePublishFlow]);

  useEffect(() => {
    if (!showPublishModal) {
      return;
    }

    if (publishModalMode !== 'loading') {
      return;
    }

    if (isLoadingVerification) {
      return;
    }

    if (verificationStatus) {
      handlePublishFlow(verificationStatus);
      return;
    }

    setPublishModalMode('prompt');
  }, [showPublishModal, publishModalMode, isLoadingVerification, verificationStatus, handlePublishFlow]);
  const BackArrowIcon = () => (
    <Svg width="28" height="30" viewBox="0 0 23 24" fill="none">
      <Path
        d="M13.2309 19.803L5.24253 12.3146C5.23203 12.3041 5.2208 12.2938 5.2103 12.2823C5.20672 12.2793 5.20361 12.2762 5.20054 12.2726C5.19858 12.2708 5.19701 12.2689 5.19566 12.2667C5.10429 12.1687 5.0411 12.0472 5.01306 11.9162C5.01005 11.9054 5.00818 11.8951 5.0072 11.8839C5.00663 11.8823 5.00663 11.8797 5.0072 11.8781C5.0072 11.8681 5.0043 11.8588 5.0033 11.8488C5.00279 11.8458 5.00279 11.843 5.0033 11.84L5.00037 11.8136V11.8009C4.99988 11.7938 4.99988 11.7866 5.00037 11.7795V11.7443C4.9999 11.7371 4.9999 11.73 5.00037 11.7228V11.7101L5.0033 11.6847C5.00279 11.6814 5.00279 11.6783 5.0033 11.675C5.0033 11.665 5.0032 11.6557 5.0072 11.6457C5.00673 11.6441 5.00673 11.6424 5.0072 11.6408C5.00826 11.63 5.01013 11.619 5.01306 11.6086V11.6056C5.04145 11.474 5.10456 11.3523 5.19566 11.2531C5.19566 11.2531 5.19854 11.2502 5.20054 11.2492L5.21616 11.2336L5.23081 11.219L13.2299 3.7198C13.301 3.64868 13.3857 3.59251 13.4789 3.55478C13.5721 3.51706 13.6713 3.49845 13.7719 3.5001C13.8724 3.50176 13.9719 3.52377 14.0638 3.56455C14.1558 3.60532 14.2382 3.66396 14.307 3.73738C14.3757 3.8108 14.4295 3.89781 14.4642 3.99223C14.4988 4.08666 14.5141 4.18668 14.5091 4.28712C14.5041 4.38757 14.4787 4.4866 14.4349 4.57713C14.3911 4.66767 14.3299 4.74815 14.2542 4.81441L6.83903 11.7638L14.2542 18.7123C14.3299 18.7785 14.3911 18.86 14.4349 18.9505C14.4787 19.0411 14.5041 19.1391 14.5091 19.2396C14.5141 19.34 14.4988 19.441 14.4642 19.5354C14.4295 19.6299 14.3757 19.7159 14.307 19.7893C14.2382 19.8627 14.1558 19.9214 14.0638 19.9621C13.9719 20.0029 13.8724 20.0249 13.7719 20.0266C13.6713 20.0282 13.5721 20.0096 13.4789 19.9719C13.3857 19.9342 13.301 19.878 13.2299 19.8069L13.2309 19.803Z"
        fill="#0A130F"
      />
    </Svg>
  );

  const FilterIcon = () => (
    <Svg width="15" height="15" viewBox="0 0 13 13" fill="none">
      <Path
        d="M5.5 7V12.5L8 10V7L12 3V1H1V3L5.5 7Z"
        stroke="#0a130f"
        strokeLinejoin="round"
      />
    </Svg>
  );

  // 自定义导航图标组件
  const C2CIcon = ({ isActive = false }: { isActive?: boolean }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      {isActive ? (
        <>
          <Circle cx="3.82994" cy="3.82994" r="3.82994" transform="matrix(-1 0 0 1 11.8916 4)" fill="#0A130F" />
          <Circle cx="3.82994" cy="3.82994" r="2.92994" transform="matrix(-1 0 0 1 20.9688 4)" stroke="#0A130F" strokeWidth="1.8" />
          <Path d="M13.6666 13.6001H18.1333C19.7902 13.6001 21.1333 14.9432 21.1333 16.6001V20.0001" stroke="#0A130F" strokeWidth="1.8" />
          <Path d="M3 15.752C3 14.0951 4.34315 12.752 6 12.752H10C11.6569 12.752 13 14.0951 13 15.752V20H3L3 15.752Z" fill="#0A130F" />
        </>
      ) : (
        <>
          <Circle cx="3.82994" cy="3.82994" r="2.92994" transform="matrix(-1 0 0 1 11.8911 4)" stroke="#7A8080" strokeWidth="1.8" />
          <Path d="M2.99961 20.0001V16.6001C2.99961 14.9432 4.34275 13.6001 5.99961 13.6001H9.59961C11.2565 13.6001 12.5996 14.9432 12.5996 16.6001V20.0001" stroke="#7A8080" strokeWidth="1.8" />
          <Circle cx="3.82994" cy="3.82994" r="2.92994" transform="matrix(-1 0 0 1 20.9685 4)" stroke="#7A8080" strokeWidth="1.8" />
          <Path d="M13.6664 13.6001H18.1331C19.7899 13.6001 21.1331 14.9432 21.1331 16.6001V20.0001" stroke="#7A8080" strokeWidth="1.8" />
        </>
      )}
    </Svg>
  );

  const OrderIcon = ({ isActive = false }: { isActive?: boolean }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      {isActive ? (
        <Path d="M19.8008 20.8008H5V4H19.8008V20.8008ZM8.65039 12.5V14.3008H11.1504V12.5H8.65039ZM8.65039 9V10.8008H15.1504V9H8.65039Z" fill="#0A130F" />
      ) : (
        <>
          <Path d="M6 5V20H19V5H6Z" stroke="#7A8080" strokeWidth="1.8" strokeLinecap="round" />
          <Path d="M8.75 10H15.25M8.75 13.5H11.25" stroke="#7A8080" strokeWidth="1.8" />
        </>
      )}
    </Svg>
  );

  const AdIcon = ({ isActive = false }: { isActive?: boolean }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      {isActive ? (
        <>
          <Path d="M16.5 3.99976L9.5 7.71845V16.4998L16.5 19.9998H20.5V3.99976H16.5Z" fill="#0A130F" />
          <Path d="M4 8V16H8V8H4Z" fill="#0A130F" />
          <Path d="M8.5 15V18" stroke="#0A130F" strokeWidth="1.8" />
        </>
      ) : (
        <>
          <Path d="M5 9V15.5H9.5L16.5 19H19.5V5H16.5L9 9H5Z" stroke="#7A8080" strokeWidth="1.8" />
          <Path d="M8.5 19.5V8" stroke="#7A8080" strokeWidth="1.8" />
        </>
      )}
    </Svg>
  );

  const ChatIcon = ({ isActive = false }: { isActive?: boolean }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      {isActive ? (
        <Path d="M20.8008 20.4902L19.4375 19.6719L17.1523 18.3008H4V4H20.8008V20.4902ZM8.90039 11.5V13.3008H11.9004V11.5H8.90039ZM8.90039 8.5V10.3008H14.9004V8.5H8.90039Z" fill="#0A130F" />
      ) : (
        <Path d="M9 9.5H15M9 12.5H12M5 17.5V5H20V19L17.5 17.5H5Z" stroke="#919191" strokeWidth="1.8" />
      )}
    </Svg>
  );

  const ProfileIcon = ({ isActive = false }: { isActive?: boolean }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      {isActive ? (
        <>
          <Circle cx="11.75" cy="8.25" r="3.35" fill="#0A130F" stroke="#0A130F" strokeWidth="1.8" />
          <Path d="M9 13.9004H14C16.8167 13.9004 19.0996 16.1833 19.0996 19V19.0996H3.90039V19C3.90039 16.1833 6.18335 13.9004 9 13.9004Z" fill="#0A130F" stroke="#0A130F" strokeWidth="1.8" />
        </>
      ) : (
        <>
          <Circle cx="11.75" cy="8.25" r="3.35" stroke="#7A8080" strokeWidth="1.8" />
          <Path d="M9 13.9004H14C16.8167 13.9004 19.0996 16.1833 19.0996 19V19.0996H3.90039V19C3.90039 16.1833 6.18335 13.9004 9 13.9004Z" stroke="#7A8080" strokeWidth="1.8" />
        </>
      )}
    </Svg>
  );

  const SearchIcon = () => (
    <Svg width="120" height="120" viewBox="0 0 120 120" fill="none">
      <Path d="M71.385 40.159C66.4818 40.0816 62.5479 36.0844 62.5479 31.1812C62.5479 26.277 66.4818 22.2809 71.385 22.2035C72.5135 22.2023 73.6314 22.4191 74.6779 22.8422C74.6615 22.6312 74.6533 22.418 74.6533 22.2035C74.6158 19.3418 76.1217 16.6816 78.5932 15.2402C81.0646 13.7988 84.1209 13.7988 86.5936 15.2402C89.065 16.6816 90.5697 19.3418 90.5334 22.2035C90.5346 23.2441 90.3354 24.2742 89.9463 25.2398C91.1779 24.4887 92.5936 24.0914 94.0361 24.0938C98.4389 24.1395 101.984 27.723 101.984 32.127C101.984 36.5297 98.4389 40.1133 94.0361 40.159H71.385Z" fill="url(#paint0_linear_679_617)" fillOpacity="0.13171" />
      <Path d="M7.78368 91.2981C7.78368 91.2981 3.42431 72.4895 7.37821 69.2715C11.3309 66.0536 15.3071 73.0673 15.3071 73.0673C15.3071 73.0673 10.3044 56.0153 16.1884 54.3606C22.0724 52.7059 26.0837 69.8809 26.0837 69.8809C26.0837 69.8809 24.5673 58.7915 30.1665 57.7262C35.7657 56.6622 41.9474 78.0548 41.9474 78.0548L7.78368 91.2981Z" fill="url(#paint1_linear_679_617)" />
      <Path d="M117.422 94.8047C117.422 99 111.373 103.024 100.603 105.991C89.8348 108.959 75.2297 110.625 60 110.625C44.7703 110.625 30.1652 108.959 19.3969 105.991C8.62734 103.024 2.57812 99 2.57812 94.8047C2.57812 90.6094 8.62734 86.5852 19.3969 83.618C30.1652 80.6508 44.7703 78.9844 60 78.9844C75.2297 78.9844 89.8348 80.6508 100.603 83.618C111.373 86.5852 117.422 90.6094 117.422 94.8047Z" fill="url(#paint2_linear_679_617)" fillOpacity="0.0617785" />
      <Path d="M23.4399 76.0137C23.4399 76.0137 26.5735 84.1489 32.4142 79.9887C36.7665 77.768 38.0333 80.059 38.0333 80.059C38.0333 80.059 36.6071 77.5196 32.7153 79.1637C29.2255 72.7583 23.4399 76.0137 23.4399 76.0137Z" fill="url(#paint3_linear_679_617)" fillOpacity="0.2" />
      <Path d="M10.3677 54.3318C10.3677 54.3318 11.7095 58.9924 15.1478 56.9709C17.6685 55.9514 18.2591 57.2826 18.2591 57.2826C18.2591 57.2826 17.5911 55.8061 15.3552 56.5279C13.7321 52.8084 10.3677 54.3318 10.3677 54.3318Z" fill="url(#paint4_linear_679_617)" fillOpacity="0.2" />
      <Path d="M35.0767 37.2317C37.3958 37.2317 39.2767 39.1125 39.2767 41.4317V50.8641H30.8755V41.4317C30.8755 39.1125 32.7563 37.2317 35.0767 37.2317Z" fill="#D7DBE1" />
      <Path d="M35.2842 37.2385C35.2842 37.2385 37.9982 37.4893 38.0768 42.8729C38.1541 48.2565 38.6205 76.7249 38.6205 76.7249C38.6205 76.7249 38.5092 83.0436 43.4627 82.6674C48.4162 82.2913 74.2537 81.0034 74.2537 81.0034L72.9857 47.9237C72.9857 47.9237 73.4205 37.6464 65.6193 37.2772C62.2959 37.2069 35.2842 37.2385 35.2842 37.2385Z" fill="url(#paint5_linear_679_617)" />
      <Path d="M45.4722 82.4765C45.4722 82.4765 47.9249 82.5117 51.2647 77.3988C54.6034 72.2847 58.8292 76.3687 58.8292 76.3687L61.3499 81.6949L45.4722 82.4765Z" fill="#D7DBE1" />
      <Path d="M56.1011 74.9495C56.1011 74.9495 60.7546 75.6151 60.3995 84.7416C69.9526 84.5987 94.2187 84.7416 94.2187 84.7416C94.2187 84.7416 93.9327 75.2307 87.9901 74.9495C82.0464 74.6682 56.1011 74.9495 56.1011 74.9495Z" fill="url(#paint6_linear_679_617)" />
      <Path d="M92.9403 70.5003L91.6173 71.4613C91.1298 71.8152 90.4489 71.7074 90.0938 71.2199L88.0911 68.4624C87.7981 68.0605 87.8145 67.5109 88.1321 67.1277L86.1493 64.3995C82.5329 66.3624 78.0141 65.1941 75.804 61.723C73.5926 58.2519 74.4434 53.6628 77.7516 51.2148C81.0598 48.7679 85.6981 49.2964 88.37 52.4253C91.0419 55.5554 90.838 60.2183 87.9036 63.1023L89.8969 65.8456C90.3587 65.6628 90.886 65.8163 91.179 66.2195L93.1817 68.9769C93.5356 69.4644 93.4278 70.1453 92.9403 70.5003ZM80.6052 55.0292C79.2352 56.0253 78.9305 57.9425 79.9266 59.3136C80.9227 60.6835 82.8411 60.9882 84.211 59.9921C85.5821 58.996 85.8856 57.0788 84.8895 55.7078C83.8934 54.339 81.9762 54.0355 80.6052 55.0292Z" fill="url(#paint7_linear_679_617)" />
      <Path d="M21.5767 33.6046C19.6126 33.6046 18.02 31.9804 18.02 29.9765C18.02 27.9726 19.6126 26.3484 21.5767 26.3484C22.029 26.3484 22.4778 26.4363 22.8974 26.6074C22.8903 26.5218 22.8868 26.4363 22.8868 26.3484C22.8646 25.1976 23.4657 24.123 24.4606 23.5406C25.4544 22.9582 26.6849 22.9582 27.6786 23.5406C28.6724 24.123 29.2735 25.1976 29.2513 26.3484C29.2524 26.7691 29.1728 27.1851 29.0169 27.5753C29.5091 27.273 30.0774 27.1125 30.6552 27.1125C32.4224 27.1488 33.8368 28.5914 33.8368 30.3585C33.8368 32.1257 32.4224 33.5683 30.6552 33.6046H21.5767Z" fill="url(#paint8_linear_679_617)" fillOpacity="0.2" />
      <Path d="M45.1089 50.8418H66.0714C67.3651 50.8418 68.4151 51.8906 68.4151 53.1855C68.4151 54.4793 67.3651 55.5293 66.0714 55.5293H45.1089C43.8151 55.5293 42.7651 54.4793 42.7651 53.1855C42.7651 51.8906 43.8151 50.8418 45.1089 50.8418Z" fill="white" />
      <Path d="M45.1089 60.2917H55.6558C56.9507 60.2917 57.9995 61.3406 57.9995 62.6355C57.9995 63.9292 56.9507 64.9792 55.6558 64.9792H45.1089C43.8151 64.9792 42.7651 63.9292 42.7651 62.6355C42.7651 61.3406 43.8151 60.2917 45.1089 60.2917Z" fill="white" />
      <Defs>
        <LinearGradient id="paint0_linear_679_617" x1="82.2658" y1="14.1592" x2="82.2658" y2="40.159" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#2DADAD" stopOpacity="0.620342" />
          <Stop offset="1" stopColor="white" />
        </LinearGradient>
        <LinearGradient id="paint1_linear_679_617" x1="23.8338" y1="54.2483" x2="24.0611" y2="82.6284" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#F8F8F8" stopOpacity="0.71" />
          <Stop offset="1" stopColor="#E2E7F2" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id="paint2_linear_679_617" x1="60" y1="78.9844" x2="60" y2="99.1915" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#2DADAD" stopOpacity="0.620342" />
          <Stop offset="1" stopColor="white" />
        </LinearGradient>
        <LinearGradient id="paint3_linear_679_617" x1="30.7366" y1="75.1865" x2="30.7366" y2="81.1732" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#2DADAD" stopOpacity="0.620342" />
          <Stop offset="1" stopColor="white" />
        </LinearGradient>
        <LinearGradient id="paint4_linear_679_617" x1="14.3134" y1="54.0229" x2="14.3134" y2="57.4792" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#2DADAD" stopOpacity="0.620342" />
          <Stop offset="1" stopColor="white" />
        </LinearGradient>
        <LinearGradient id="paint5_linear_679_617" x1="54.7689" y1="37.2314" x2="54.7689" y2="82.6836" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#EAEEF2" />
          <Stop offset="1" stopColor="#E1E6ED" />
        </LinearGradient>
        <LinearGradient id="paint6_linear_679_617" x1="75.1599" y1="74.8245" x2="75.1599" y2="84.7416" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#EAEEF2" />
          <Stop offset="1" stopColor="#E1E6ED" />
        </LinearGradient>
        <LinearGradient id="paint7_linear_679_617" x1="83.9831" y1="49.6785" x2="83.9831" y2="71.6696" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#59DDAF" />
          <Stop offset="1" stopColor="#26BA84" />
        </LinearGradient>
        <LinearGradient id="paint8_linear_679_617" x1="25.9284" y1="23.1038" x2="25.9284" y2="33.6046" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#2DADAD" stopOpacity="0.620342" />
          <Stop offset="1" stopColor="white" />
        </LinearGradient>
      </Defs>
    </Svg>
  );

  const PlusIcon = () => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <Path d="M12 5v14M5 12h14" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );

  const SettingsIcon = () => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <Path d="M13 19H9V5H21V10" stroke="#0A130F" strokeWidth="1.5" strokeLinecap="round" />
      <Circle cx="18.5" cy="15.5" r="3.75" stroke="black" strokeWidth="1.5" />
      <Path d="M18 14.5V15.7857H19.2857" stroke="#0A130F" strokeLinecap="square" />
    </Svg>
  );

  const ExclamationIcon = () => (
    <View style={styles.exclamationContainer}>
      <Text style={styles.exclamationText}>!</Text>
    </View>
  );


  // 广告内容组件
  const AdContent = () => (
    <View style={styles.adPageContainer}>
      {/* 广告页面头部 */}
      <View style={styles.adHeader}>
        <View style={styles.adHeaderLeft}>
          <TouchableOpacity style={styles.backButton} onPress={() => setShowAdContent(false)}>
            <BackArrowIcon />
          </TouchableOpacity>
        </View>
        <View style={styles.adHeaderCenter}>
          <Text style={styles.adHeaderTitle}>我的广告</Text>
        </View>
        <View style={styles.adHeaderRight}>
        </View>
      </View>

      {/* 广告内容区域 */}
      <View style={[styles.adContentContainer, { paddingBottom: 90 + (insets?.bottom || 0) }]}>
        <View style={styles.adContentCenter}>
          <SearchIcon />
          <Text style={styles.noAdText}>暂无广告</Text>
          <TouchableOpacity style={styles.publishAdButton} onPress={handlePublishAdPress}>
            <Text style={styles.publishAdButtonText}>发布广告</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderTradeItem = (item: TradeItem) => (
    <View key={item.id} style={styles.tradeItem}>
      {/* 顶部：头像 + 用户名 + 时限 */}
      <View style={styles.tradeHeader}>
        <View style={styles.userInfo}>
          <View style={styles.avatar} />
          <Text style={styles.username}>{item.username}</Text>
        </View>
        <View style={styles.timeContainer}>
          <Ionicons name="time-outline" size={16} color="#7a8080" />
          <Text style={styles.timeText}>{item.timeLimit}</Text>
        </View>
      </View>

      {/* 成交量 */}
      <Text style={styles.completionRate}>成交量 {item.completionRate}</Text>

      {/* 价格与操作区 */}
      <View style={styles.contentRow}>
        <View style={styles.leftColumn}>
          <View style={styles.priceContainer}>
            <View style={styles.priceGroup}>
              <Text style={styles.currencySymbol}>￥</Text>
              <Text style={styles.price}>{item.price}</Text>
            </View>
            <Text style={styles.currencyUnit}>/ {item.currency}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>限额</Text>
            <Text style={styles.detailValue}>{item.limitRange}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>可用</Text>
            <Text style={styles.detailValue}>{item.available}</Text>
          </View>
          <View style={styles.paymentRow}>
            <Ionicons name="card-outline" size={12} color="#7a8080" />
            <Text style={styles.paymentMethod}>{item.paymentMethod}</Text>
          </View>
        </View>

        <View style={styles.rightColumn}>
          <TouchableOpacity
            style={[styles.actionButton, activeTab === 'buy' ? styles.buyButton : styles.sellButton]}
            onPress={() => handleSellAction(item)}
          >
            <Text style={styles.actionButtonText}>{activeTab === 'buy' ? '买入' : '卖出'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.separator} />
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* 根据状态显示不同内容 */}
      {showAdContent ? (
        <AdContent />
      ) : (
        <>
          {/* 头部区域 */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
              <BackArrowIcon />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>C2C</Text>
          </View>

          {/* 买入/卖出切换按钮 */}
          <View style={styles.tabContainer}>
            <View style={styles.tabWrapper}>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'buy' && styles.activeBuyTab]}
                onPress={() => setActiveTab('buy')}
              >
                <Text style={[styles.tabText, activeTab === 'buy' && styles.activeBuyTabText]}>买入</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'sell' && styles.activeSellTab]}
                onPress={() => setActiveTab('sell')}
              >
                <Text style={[styles.tabText, activeTab === 'sell' && styles.activeSellTabText]}>卖出</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 筛选器 */}
          <View style={styles.filterContainer}>
            <TouchableOpacity style={styles.filterButton}>
              <Text style={styles.filterText}>{paymentFilter}</Text>
              <Ionicons name="chevron-down" size={16} color="#0a130f" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.filterButton}>
              <Text style={styles.filterText}>{amountFilter}</Text>
              <Ionicons name="chevron-down" size={16} color="#0a130f" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.filterIcon}>
              <FilterIcon />
            </TouchableOpacity>
          </View>

          <View style={styles.mainSeparator} />

          <ScrollView style={[styles.tradeList, { paddingBottom: 100 + (insets?.bottom || 0) }]} showsVerticalScrollIndicator={false}>
            {tradeData.map(renderTradeItem)}
          </ScrollView>
        </>
      )}

      {/* 固定定位的底部导航栏 */}
      <View style={[styles.fixedBottomNavigation, { width: screenWidth, paddingBottom: 15 + (insets?.bottom || 0) }]}>
        <View style={styles.bottomNavContent}>
          <TouchableOpacity
            style={styles.firstNavItem}
            onPress={() => handleBottomNavigation('c2c')}
          >
            <C2CIcon isActive={activeNavTab === 'c2c'} />
            <Text style={[styles.navText, activeNavTab === 'c2c' && styles.activeNavText]}>C2C</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => handleBottomNavigation('orders')}
          >
            <OrderIcon isActive={activeNavTab === 'orders'} />
            <Text style={[styles.navText, activeNavTab === 'orders' && styles.activeNavText]}>订单</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => handleBottomNavigation('ads')}
          >
            <AdIcon isActive={activeNavTab === 'ads'} />
            <Text style={[styles.navText, activeNavTab === 'ads' && styles.activeNavText]}>广告</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => handleBottomNavigation('chat')}
          >
            <ChatIcon isActive={activeNavTab === 'chat'} />
            <Text style={[styles.navText, activeNavTab === 'chat' && styles.activeNavText]}>聊天</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.lastNavItem}
            onPress={() => handleBottomNavigation('profile')}
          >
            <ProfileIcon isActive={activeNavTab === 'profile'} />
            <Text style={[styles.navText, activeNavTab === 'profile' && styles.activeNavText]}>我的</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 发布广告弹窗 */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showPublishModal}
        onRequestClose={() => setShowPublishModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              {publishModalMode === 'loading' ? (
                <>
                  <ActivityIndicator size="small" color="#21C161" />
                  <Text style={styles.modalText}>正在校验资格...</Text>
                  {publishError ? (
                    <Text style={styles.modalErrorText}>{publishError}</Text>
                  ) : null}
                  <TouchableOpacity
                    style={styles.modalSecondaryButton}
                    onPress={() => setShowPublishModal(false)}
                  >
                    <Text style={styles.modalSecondaryButtonText}>取消</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <ExclamationIcon />
                  <Text style={styles.modalText}>请先申请成为认证广告商</Text>
                  {publishError ? (
                    <Text style={styles.modalErrorText}>{publishError}</Text>
                  ) : null}
                  <TouchableOpacity
                    style={styles.modalPrimaryButton}
                    onPress={() => {
                      setShowPublishModal(false);
                      router.push('/merchant-application');
                    }}
                  >
                    <Text style={styles.modalPrimaryButtonText}>去申请</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalSecondaryButton}
                    onPress={() => setShowPublishModal(false)}
                  >
                    <Text style={styles.modalSecondaryButtonText}>取消</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 20,
    paddingLeft: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 0.5,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 12,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0a130f',
    letterSpacing: 0.5,
  },

  tabContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'flex-start',
  },
  tabWrapper: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 25,
    backgroundColor: '#f8f8f8',
    padding: 3,
    width: 140,
  },
  tab: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 22,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBuyTab: {
    backgroundColor: '#22c55e',
    shadowColor: '#22c55e',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  activeSellTab: {
    backgroundColor: '#1f2937',
    shadowColor: '#1f2937',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  tabText: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    fontWeight: '500',
  },
  activeBuyTabText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  activeSellTabText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 13,
  },
  filterText: {
    fontSize: 13,
    color: '#0a130f',
    lineHeight: 20,
    marginRight: 3,
  },
  filterIcon: {
    marginLeft: 'auto',
  },
  mainSeparator: {
    height: 1,
    backgroundColor: '#e9e9e9',
  },
  tradeList: {
    flex: 1,
  },
  tradeItem: {
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  leftColumn: {
    flex: 1,
    paddingRight: 12,
  },
  rightColumn: {
    justifyContent: 'center',
  },
  tradeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 14,
    height: 14,
    borderRadius: 5,
    backgroundColor: '#d9d9d9',
  },
  username: {
    fontSize: 10,
    color: '#000000',
    lineHeight: 20,
    marginLeft: 7,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto',
  },
  timeText: {
    fontSize: 9,
    color: '#7a8080',
    lineHeight: 20,
    marginLeft: 4,
  },
  completionRate: {
    fontSize: 9,
    color: '#7a8080',
    lineHeight: 20,
    marginLeft: 1,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  priceGroup: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  currencySymbol: {
    fontSize: 11,
    color: '#0a130f',
    lineHeight: 20,
    marginTop: 3,
  },
  price: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0a130f',
    lineHeight: 20,
  },
  currencyUnit: {
    fontSize: 9,
    color: '#7a8080',
    lineHeight: 20,
    marginLeft: 5,
  },
  detailRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 9,
    color: '#7a8080',
    lineHeight: 20,
  },
  detailValue: {
    fontSize: 9,
    color: '#0a130f',
    lineHeight: 20,
    marginLeft: 10,
  },
  paymentRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentMethod: {
    fontSize: 9,
    color: '#7a8080',
    lineHeight: 20,
    marginLeft: 3,
  },
  actionButton: {
    alignSelf: 'flex-end',
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 5,
    marginTop: 8,
  },
  buyButton: {
    backgroundColor: '#4CAF50',
  },
  sellButton: {
    backgroundColor: '#ff5d7a',
  },
  actionButtonText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#ffffff',
    lineHeight: 14,
  },
  separator: {
    height: 1,
    backgroundColor: '#e9e9e9',
    marginTop: 14,
  },
  bottomNavigation: {
    paddingHorizontal: 8,
    paddingVertical: 15,
    marginBottom: 25,
  },
  fixedBottomNavigation: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 15,
    paddingBottom: 25,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
    zIndex: 1000,
  },
  bottomNavContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navItem: {
    alignItems: 'center',
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 2,
  },
  firstNavItem: {
    alignItems: 'center',
    flex: 1,
    paddingVertical: 8,
    paddingLeft: 0,
    paddingRight: 2,
  },
  lastNavItem: {
    alignItems: 'center',
    flex: 1,
    paddingVertical: 8,
    paddingLeft: 2,
    paddingRight: 0,
  },
  navText: {
    fontSize: 10,
    color: '#7a8080',
    lineHeight: 14,
    marginTop: 4,
    fontWeight: '500',
  },
  activeNavText: {
    color: '#0A130F',
    fontWeight: '600',
  },
  // 广告页面样式
  adPageContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  adHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 20,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 0.5,
    borderBottomColor: '#f0f0f0',
    minHeight: 60,
  },
  adHeaderLeft: {
    flex: 1,
    alignItems: 'flex-start',
  },
  adHeaderCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adHeaderRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  adHeaderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0a130f',
    textAlign: 'center',
  },
  adHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerActionButton: {
    padding: 8,
    marginLeft: 8,
  },
  // 广告内容样式
  adContentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  adContentCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 0,
  },
  noAdText: {
    fontSize: 16,
    color: '#999999',
    marginTop: 20,
    marginBottom: 30,
  },
  publishAdButton: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  publishAdButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  // 弹窗样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 40,
    minHeight: 250,
  },
  modalContent: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  modalErrorText: {
    marginTop: 12,
    fontSize: 12,
    color: '#E5484D',
    lineHeight: 16,
    textAlign: 'center',
  },
  exclamationContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#22c55e',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  exclamationText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  modalText: {
    fontSize: 16,
    color: '#333333',
    textAlign: 'center',
    marginBottom: 30,
  },
  modalPrimaryButton: {
    backgroundColor: '#000000',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 30,
    marginBottom: 20,
    width: '90%',
    alignItems: 'center',
  },
  modalPrimaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
  modalSecondaryButton: {
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  modalSecondaryButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '400',
  },
});

export default C2CScreen;





















