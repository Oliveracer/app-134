import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View, Modal, FlatList, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Svg, { Path, LinearGradient, Stop, Defs, G, Rect, Filter, FeFlood, FeColorMatrix, FeOffset, FeGaussianBlur, FeBlend, FeComposite } from 'react-native-svg';
import { useWallet } from '@/contexts/WalletContext';
import {
  fetchBuyOrderDetail,
  respondToOrder,
  PriceChangedError,
  type PublicBuyOrder,
  type PublicOrderPaymentMethod,
  type OrderRespondParams,
} from '@/utils/ctoc';
import { scaleFontSize, scaleSpacing, scaleWidth, scaleHeight } from '@/utils/responsiveLayout';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_SMALL_WIDTH = SCREEN_WIDTH < 360;
const IS_SHORT_HEIGHT = SCREEN_HEIGHT < 700;

type InputMode = 'cny' | 'lif';

const formatNumber = (value: number, fractionDigits = 0): string => {
  const safeValue = Number.isFinite(value) ? Math.max(value, 0) : 0;
  const fixed = safeValue.toFixed(fractionDigits);
  const [integer, decimal] = fixed.split('.');
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decimal ? `${grouped}.${decimal}` : grouped;
};

const MerchantCertificationSell = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ orderId: string; orderData?: string }>();
  const { currentAddress } = useWallet();

  // 订单详情状态
  const [orderDetail, setOrderDetail] = useState<PublicBuyOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 输入状态
  const [inputMode, setInputMode] = useState<InputMode>('cny');
  const [cnyAmount, setCnyAmount] = useState('');
  const [lifAmount, setLifAmount] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PublicOrderPaymentMethod | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // 验证状态
  const [amountError, setAmountError] = useState<string>('');

  // 提交状态
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentPrice, setCurrentPrice] = useState<string>('');

  const topInset = Math.max(insets.top, 16);
  const bottomInset = Math.max(insets.bottom, 24);

  // 加载订单详情
  const loadOrderDetail = useCallback(async () => {
    if (!params.orderId) {
      setError('订单ID缺失');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // 优先使用从列表页面传递的订单数据
      if (params.orderData) {
        try {
          const orderFromListData = JSON.parse(decodeURIComponent(params.orderData)) as PublicBuyOrder;
          setOrderDetail(orderFromListData);
          setCurrentPrice(orderFromListData.price_per_lif);

          console.log('Using buy order data from list:', {
            id: orderFromListData.id,
            leader_info: orderFromListData.leader_info
          });

          // 设置默认支付方式 - 买单支付方式在leader_info中
          if (orderFromListData.payment_methods && orderFromListData.payment_methods.length > 0) {
            setSelectedPaymentMethod(orderFromListData.payment_methods[0]);
          }

          setIsLoading(false);
          return;
        } catch (parseError) {
          console.warn('Failed to parse buy order data from list, falling back to API:', parseError);
        }
      }

      // 回退到API调用
      const detail = await fetchBuyOrderDetail(params.orderId);
      console.log('Buy order detail loaded from API:', {
        id: detail.id,
        leader_info: detail.leader_info
      });
      setOrderDetail(detail);
      setCurrentPrice(detail.price_per_lif);

      // 设置默认支付方式
      if (detail.payment_methods && detail.payment_methods.length > 0) {
        setSelectedPaymentMethod(detail.payment_methods[0]);
      }
    } catch (err) {
      console.error('Load buy order detail failed:', err);
      setError(err instanceof Error ? err.message : '加载订单详情失败');
    } finally {
      setIsLoading(false);
    }
  }, [params.orderId, params.orderData]);

  useEffect(() => {
    loadOrderDetail();
  }, [loadOrderDetail]);

  // 计算限额和格式化
  const limitText = useMemo(() => {
    if (!orderDetail) return '';
    const minAmount = orderDetail.min_trade_amount;
    const maxAmount = orderDetail.max_trade_amount;

    if (!minAmount || !maxAmount) return '不限';

    const min = formatNumber(parseFloat(minAmount), 0);
    const max = formatNumber(parseFloat(maxAmount), 0);
    return `${min} - ${max}CNY`;
  }, [orderDetail]);

  // 格式化小数
  const trimDecimal = (value: string | null | undefined): string => {
    if (!value) return '0';
    const num = parseFloat(value);
    if (isNaN(num)) return '0';
    return num.toString();
  };

  const lifLimitText = useMemo(() => {
    if (!orderDetail) return '';
    const minAmount = orderDetail.min_trade_lif_amount;
    const maxAmount = orderDetail.max_trade_lif_amount;

    if (!minAmount || !maxAmount) return '不限';

    const min = trimDecimal(minAmount);
    const max = trimDecimal(maxAmount);
    return `${min} - ${max}Lif`;
  }, [orderDetail]);

  const handleGoBack = () => {
    router.back();
  };

  // 处理CNY输入变化
  const handleCnyAmountChange = (value: string) => {
    const numericOnly = value.replace(/[^\d.]/g, '');
    setCnyAmount(numericOnly);

    // 清空之前的错误
    setAmountError('');

    if (numericOnly && orderDetail) {
      const cnyValue = parseFloat(numericOnly);
      const pricePerLif = parseFloat(orderDetail.price_per_lif);

      // 实时验证输入金额
      if (!isNaN(cnyValue)) {
        // 检查可用金额限制
        const availableCny = parseFloat(orderDetail.available_cny_amount || '0');
        if (cnyValue > availableCny) {
          setAmountError(`输入金额超出可用限额 ¥${availableCny}`);
        }

        // 检查最小最大限额
        const minCny = parseFloat(orderDetail.min_trade_amount || '0');
        const maxCny = parseFloat(orderDetail.max_trade_amount || '999999999');

        if (cnyValue < minCny) {
          setAmountError(`金额不能低于最小限额 ¥${minCny}`);
        } else if (cnyValue > maxCny) {
          setAmountError(`金额不能超过最大限额 ¥${maxCny}`);
        }

        // 计算对应的LIF数量
        if (!isNaN(pricePerLif) && pricePerLif > 0) {
          const lifValue = cnyValue / pricePerLif;
          setLifAmount(lifValue.toFixed(6));
        } else {
          setLifAmount('');
        }
      } else {
        setLifAmount('');
      }
    } else {
      setLifAmount('');
    }
  };

  // 处理LIF输入变化
  const handleLifAmountChange = (value: string) => {
    const numericOnly = value.replace(/[^\d.]/g, '');
    setLifAmount(numericOnly);

    // 清空之前的错误
    setAmountError('');

    if (numericOnly && orderDetail) {
      const lifValue = parseFloat(numericOnly);
      const pricePerLif = parseFloat(orderDetail.price_per_lif);

      if (!isNaN(lifValue) && !isNaN(pricePerLif)) {
        const cnyValue = lifValue * pricePerLif;
        setCnyAmount(cnyValue.toFixed(2));

        // 实时验证计算出的CNY金额
        if (!isNaN(cnyValue)) {
          // 检查可用金额限制
          const availableCny = parseFloat(orderDetail.available_cny_amount || '0');
          if (cnyValue > availableCny) {
            setAmountError(`对应金额 ¥${cnyValue.toFixed(2)} 超出可用限额 ¥${availableCny}`);
          }

          // 检查最小最大限额
          const minCny = parseFloat(orderDetail.min_trade_amount || '0');
          const maxCny = parseFloat(orderDetail.max_trade_amount || '999999999');

          if (cnyValue < minCny) {
            setAmountError(`对应金额 ¥${cnyValue.toFixed(2)} 低于最小限额 ¥${minCny}`);
          } else if (cnyValue > maxCny) {
            setAmountError(`对应金额 ¥${cnyValue.toFixed(2)} 超过最大限额 ¥${maxCny}`);
          }
        }
      } else {
        setCnyAmount('');
      }
    } else {
      setCnyAmount('');
    }
  };

  // 切换输入模式
  const switchInputMode = (mode: InputMode) => {
    setInputMode(mode);
  };

  // 设置最大金额
  const handleMaxAmount = () => {
    if (!orderDetail) return;

    const maxCny = orderDetail.max_trade_amount;
    const availableCny = orderDetail.available_cny_amount;

    // 取两者中的最小值
    const maxAmount = Math.min(
      parseFloat(maxCny || '0'),
      parseFloat(availableCny || '0')
    );

    setCnyAmount(maxAmount.toFixed(2));

    // 清空错误提示，因为最大值总是有效的
    setAmountError('');

    const pricePerLif = parseFloat(orderDetail.price_per_lif);
    if (!isNaN(pricePerLif) && pricePerLif > 0) {
      const lifValue = maxAmount / pricePerLif;
      setLifAmount(lifValue.toFixed(6));
    }
  };

  // 验证输入
  const validateInput = (): string | null => {
    if (!orderDetail || !selectedPaymentMethod) {
      return '订单信息加载中，请稍候';
    }

    if (!currentAddress) {
      return '请先连接钱包';
    }

    // 如果有实时验证错误，直接返回错误
    if (amountError) {
      return amountError;
    }

    const cnyValue = parseFloat(cnyAmount);
    const lifValue = parseFloat(lifAmount);

    if (isNaN(cnyValue) || cnyValue <= 0) {
      return '请输入有效的金额';
    }

    if (isNaN(lifValue) || lifValue <= 0) {
      return '请输入有效的LIF数量';
    }

    // 检查CNY限额
    const minCny = parseFloat(orderDetail.min_trade_amount || '0');
    const maxCny = parseFloat(orderDetail.max_trade_amount || '999999999');
    if (cnyValue < minCny || cnyValue > maxCny) {
      return `CNY金额需在 ${minCny} - ${maxCny} 范围内`;
    }

    // 检查可用金额
    const availableCny = parseFloat(orderDetail.available_cny_amount || '0');
    if (cnyValue > availableCny) {
      return `可用金额不足，最大 ${availableCny} CNY`;
    }

    // 检查LIF限额
    const minLif = parseFloat(orderDetail.min_trade_lif_amount || '0');
    const maxLif = parseFloat(orderDetail.max_trade_lif_amount || '999999999');
    if (lifValue < minLif || lifValue > maxLif) {
      return `LIF数量需在 ${trimDecimal(orderDetail.min_trade_lif_amount)} - ${trimDecimal(orderDetail.max_trade_lif_amount)} 范围内`;
    }

    return null;
  };

  // 提交订单
  const handlePlaceOrder = async () => {
    const validationError = validateInput();
    if (validationError) {
      Alert.alert('输入错误', validationError);
      return;
    }

    if (!orderDetail || !selectedPaymentMethod || !currentAddress) {
      return;
    }

    const message = `您将卖出 ${lifAmount} Lif，收到 ${cnyAmount} CNY\n收款方式：${getPaymentMethodDisplayName(selectedPaymentMethod.type, selectedPaymentMethod.name)}`;

    Alert.alert('下单确认', message, [
      { text: '取消', style: 'cancel' },
      {
        text: '确认下单',
        onPress: async () => {
          await submitOrder();
        }
      }
    ]);
  };

  // 提交订单到后端
  const submitOrder = async () => {
    if (!orderDetail || !selectedPaymentMethod || !currentAddress || !params.orderId) {
      return;
    }

    try {
      setIsSubmitting(true);

      // 构建请求参数
      const requestParams: OrderRespondParams = {
        order_type: 'buy',
        expected_price_per_lif: currentPrice,
        payment_method_id: parseInt(selectedPaymentMethod.id?.toString() || '0'),
      };

      // 根据用户输入模式选择传递参数
      if (inputMode === 'cny' && cnyAmount) {
        requestParams.cny_amount = cnyAmount;
      } else if (inputMode === 'lif' && lifAmount) {
        requestParams.lif_amount = lifAmount;
      } else {
        // 默认传递cny_amount
        requestParams.cny_amount = cnyAmount;
      }

      const response = await respondToOrder(currentAddress, params.orderId, requestParams);

      console.log('Buy order submitted successfully:', {
        trade_id: response.trade.id,
        trade_no: response.trade.trade_no,
        status: response.trade.status,
        next_action: response.next_action
      });

      const tradeInfo = response.trade;
      const successMessage = `下单成功！\n交易编号：${tradeInfo.trade_no}\nLIF数量：${tradeInfo.lif_amount}\n收款金额：¥${tradeInfo.cny_amount}\n\n等待团队长确认订单`;

      Alert.alert('下单成功', successMessage, [
        {
          text: '查看订单详情',
          onPress: () => {
            // 跳转到订单详情页面
            router.replace(`/order-payment-detail?orderId=${tradeInfo.id}`);
          }
        },
        {
          text: '返回列表',
          onPress: () => {
            router.back();
          },
          style: 'cancel'
        }
      ]);

    } catch (error) {
      console.error('Submit buy order failed:', error);

      if (error instanceof PriceChangedError) {
        // 价格变更错误特殊处理 (409)
        setCurrentPrice(error.latestPrice);
        Alert.alert(
          '价格已变更',
          `团队长已调整单价至 ¥${error.latestPrice}/Lif，请重新确认下单金额`,
          [
            {
              text: '刷新页面',
              onPress: () => {
                loadOrderDetail();
              }
            }
          ]
        );
      } else if (error instanceof Error) {
        let errorMessage = '下单失败，请稍后重试';

        // 根据错误信息判断具体原因
        if (error.message.includes('429') || error.message.includes('请求过于频繁')) {
          errorMessage = '请求过于频繁，请5分钟后再试';
        } else if (error.message.includes('401') || error.message.includes('未授权')) {
          errorMessage = '请重新连接钱包后再试';
        } else if (error.message.includes('支付方式')) {
          errorMessage = '支付方式不可用，请刷新页面选择其他方式';
        } else if (error.message) {
          errorMessage = error.message;
        }

        Alert.alert('下单失败', errorMessage, [
          {
            text: '重试',
            onPress: () => {
              loadOrderDetail();
            }
          },
          {
            text: '取消',
            style: 'cancel'
          }
        ]);
      } else {
        const errorMessage = error instanceof Error ? error.message : '下单失败，请重试';
        Alert.alert('下单失败', errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const BackArrowIcon = () => (
    <Svg width="28" height="30" viewBox="0 0 23 24" fill="none">
      <Path
        d="M13.2309 19.803L5.24253 12.3146C5.23203 12.3041 5.2208 12.2938 5.2103 12.2823C5.20672 12.2793 5.20361 12.2762 5.20054 12.2726C5.19858 12.2708 5.19701 12.2689 5.19566 12.2667C5.10429 12.1687 5.0411 12.0472 5.01306 11.9162C5.01005 11.9054 5.00818 11.8951 5.0072 11.8839C5.00663 11.8823 5.00663 11.8797 5.0072 11.8781C5.0072 11.8681 5.0043 11.8588 5.0033 11.8488C5.00279 11.8458 5.00279 11.843 5.0033 11.84L5.00037 11.8136V11.8009C4.99988 11.7938 4.99988 11.7866 5.00037 11.7795V11.7443C4.9999 11.7371 4.9999 11.73 5.00037 11.7228V11.7101L5.0033 11.6847C5.00279 11.6814 5.00279 11.6783 5.0033 11.675C5.0033 11.665 5.0032 11.6557 5.0072 11.6457C5.00673 11.6441 5.00673 11.6424 5.0072 11.6408C5.00826 11.63 5.01013 11.619 5.01306 11.6086V11.6056C5.04145 11.474 5.10456 11.3523 5.19566 11.2531C5.19566 11.2531 5.19854 11.2502 5.20054 11.2492L5.21616 11.2336L5.23081 11.219L13.2299 3.7198C13.301 3.64868 13.3857 3.59251 13.4789 3.55478C13.5721 3.51706 13.6713 3.49845 13.7719 3.5001C13.8724 3.50176 13.9719 3.52377 14.0638 3.56455C14.1558 3.60532 14.2382 3.66396 14.307 3.73738C14.3757 3.8108 14.4295 3.89781 14.4642 3.99223C14.4988 4.08666 14.5141 4.18668 14.5091 4.28712C14.5041 4.38757 14.4787 4.4866 14.4349 4.57713C14.3911 4.66767 14.3299 4.74815 14.2542 4.81441L6.83903 11.7638L14.2542 18.7123C14.3299 18.7785 14.3911 18.86 14.4349 18.9505C14.4787 19.0411 14.5041 19.1391 14.5091 19.2396C14.5141 19.34 14.4988 19.441 14.4642 19.5354C14.4295 19.6299 14.3757 19.7159 14.307 19.7893C14.2382 19.8627 14.1558 19.9214 14.0638 19.9621C13.9719 20.0029 13.8724 20.0249 13.7719 20.0266C13.6713 20.0282 13.5721 20.0096 13.4789 19.9719C13.3857 19.9342 13.301 19.878 13.2299 19.8069L13.2309 19.803Z"
        fill="#0A130F"
      />
    </Svg>
  );

  const SellLifIcon = () => (
    <Svg width="24" height="25" viewBox="0 0 24 25" fill="none">
      <Rect x="0" y="0" width="24" height="24" rx="12" fill="black"/>
      <G filter="url(#filter0_i_1431_2209)">
        <Path d="M12.0073 19.0952V19.1007L5.11755 7.10156L9.68147 8.89146L12.0059 15.3591L14.3569 8.89146L18.9083 7.10156L12.0073 19.0952Z" fill="url(#paint0_linear_1431_2209)"/>
        <Path d="M10.5101 7.46728H10.5045L12.0111 3.35718L13.5192 7.46728L13.5095 7.46728L12.0083 9.87501L10.5101 7.46728Z" fill="url(#paint1_linear_1431_2209)"/>
      </G>
      <Defs>
        <Filter id="filter0_i_1431_2209" x="5.11755" y="2.85718" width="13.7908" height="16.1721" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <FeFlood floodOpacity="0" result="BackgroundImageFix"/>
          <FeBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/>
          <FeColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>
          <FeOffset dy="0.714"/>
          <FeGaussianBlur stdDeviation="0.214"/>
          <FeComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1"/>
          <FeColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 0.991867 0 0 0 0 0.930288 0 0 0 0.61 0"/>
          <FeBlend mode="normal" in2="shape" result="effect1_innerShadow_1431_2209"/>
        </Filter>
        <LinearGradient id="paint0_linear_1431_2209" x1="12.0129" y1="8.56536" x2="12.0129" y2="17.4123" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#3AFFE3"/>
          <Stop offset="1" stopColor="#38FE8B"/>
        </LinearGradient>
        <LinearGradient id="paint1_linear_1431_2209" x1="12.0121" y1="3.61825" x2="12.0121" y2="8.52858" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#3AFFE5"/>
          <Stop offset="1" stopColor="#38FE8B"/>
        </LinearGradient>
      </Defs>
    </Svg>
  );

  const CheckIcon = () => (
    <Svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <Path
        d="M11.6667 3.5L5.25 9.91667L2.33333 7"
        stroke="#21C161"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );

  // 支付方式类型转换为中文显示
  const getPaymentMethodDisplayName = (type: string, name: string): string => {
    const typeMapping: Record<string, string> = {
      'wechat': '微信',
      'alipay': '支付宝',
      'bank_card': '银行借记卡'
    };

    // 如果 name 本身就是中文，直接返回
    if (name && !['wechat', 'alipay', 'bank_card'].includes(name.toLowerCase())) {
      return name;
    }

    return typeMapping[type.toLowerCase()] || name || type;
  };

  // 银行卡图标（黄色）
  const BankCardIcon = () => (
    <Svg width="4" height="10" viewBox="0 0 4 10" fill="none">
      <Path
        d="M2 1.7085V7.63565"
        stroke="#F0B90B"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );

  // 支付宝图标（蓝色）
  const AlipayIcon = () => (
    <Svg width="4" height="10" viewBox="0 0 4 10" fill="none">
      <Path
        d="M2 1.90771V7.83487"
        stroke="#01A9F2"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );

  // 微信图标（绿色）
  const WechatIcon = () => (
    <Svg width="4" height="9" viewBox="0 0 4 9" fill="none">
      <Path
        d="M2 1.5498V7.47696"
        stroke="#2DC100"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );

  // 根据支付方式类型返回对应图标
  const getPaymentIcon = (type: string) => {
    const lowerType = type.toLowerCase();
    if (lowerType === 'bank_card') {
      return <BankCardIcon />;
    } else if (lowerType === 'alipay') {
      return <AlipayIcon />;
    } else if (lowerType === 'wechat') {
      return <WechatIcon />;
    }
    // 默认图标
    return <BankCardIcon />;
  };

  const PaymentIcon = () => (
    <Svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <Path
        d="M2.5 4.5H13.5M2.5 6.83333H7.16667M2.5 11.5H7.16667M2.5 14H13.5C14.0523 14 14.5 13.5523 14.5 13V3C14.5 2.44772 14.0523 2 13.5 2H2.5C1.94772 2 1.5 2.44772 1.5 3V13C1.5 13.5523 1.94772 14 2.5 14Z"
        stroke="#21C161"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );

  const ChevronRightIcon = () => (
    <Svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <Path
        d="M6 4L10 8L6 12"
        stroke="#7A8080"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { paddingTop: topInset }]}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#21C161" />
          <Text style={styles.loadingText}>加载订单详情...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !orderDetail) {
    return (
      <SafeAreaView style={[styles.safeArea, { paddingTop: topInset }]}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error || '订单详情加载失败'}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadOrderDetail}>
            <Text style={styles.retryButtonText}>重试</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { paddingTop: topInset }]}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
          <BackArrowIcon />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <View style={styles.headerIcon}>
            <SellLifIcon />
          </View>
          <Text style={styles.headerTitle}>卖出 Lif</Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.unitPrice}>单价 ￥{parseFloat(orderDetail.price_per_lif).toFixed(2)}</Text>

        <View style={styles.amountCard}>
          {/* 输入模式切换 */}
          <View style={styles.inputModeRow}>
            <TouchableOpacity
              style={styles.modeButton}
              onPress={() => switchInputMode('cny')}
            >
              <Text style={[styles.modeButtonText, inputMode === 'cny' && styles.activeModeButtonText]}>按金额</Text>
              {inputMode === 'cny' && <View style={styles.activeUnderline} />}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modeButton}
              onPress={() => switchInputMode('lif')}
            >
              <Text style={[styles.modeButtonText, inputMode === 'lif' && styles.activeModeButtonText]}>按数量</Text>
              {inputMode === 'lif' && <View style={styles.activeUnderline} />}
            </TouchableOpacity>
          </View>

          <View style={styles.amountHeader}>
            <TextInput
              style={styles.amountInput}
              value={inputMode === 'cny' ? cnyAmount : lifAmount}
              onChangeText={inputMode === 'cny' ? handleCnyAmountChange : handleLifAmountChange}
              keyboardType="decimal-pad"
              placeholder=""
              placeholderTextColor="#C2C2C2"
              returnKeyType="done"
              textAlign="left"
            />
            {(inputMode === 'cny' ? !cnyAmount : !lifAmount) && (
              <Text style={styles.placeholderText}>{`输入${inputMode === 'cny' ? '金额' : 'LIF数量'}`}</Text>
            )}
            <Text style={styles.currencyLabel}>{inputMode.toUpperCase()}</Text>
            <TouchableOpacity style={styles.maxButton} onPress={handleMaxAmount}>
              <Text style={styles.maxButtonText}>最大</Text>
            </TouchableOpacity>
          </View>

          {/* 错误提示 */}
          {amountError ? (
            <View style={styles.amountErrorContainer}>
              <Text style={styles.amountErrorText}>{amountError}</Text>
            </View>
          ) : null}

          <View style={styles.helperRow}>
            <Text style={styles.helperLabel}>限额</Text>
            <Text style={styles.helperValue} numberOfLines={1} ellipsizeMode="clip">{inputMode === 'cny' ? limitText : lifLimitText}</Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.receiveRow}>
            <Text style={styles.receiveLabel}>您收到</Text>
            <Text style={styles.receiveValue} numberOfLines={1} ellipsizeMode="clip">
              {cnyAmount && parseFloat(cnyAmount) > 0
                ? `${formatNumber(parseFloat(cnyAmount), 2)}CNY`
                : '0.00CNY'}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>收款方式</Text>
          <TouchableOpacity style={styles.paymentRow} onPress={() => setShowPaymentModal(true)}>
            {selectedPaymentMethod && getPaymentIcon(selectedPaymentMethod.type)}
            {!selectedPaymentMethod && <PaymentIcon />}
            <Text style={styles.paymentText}>
              {selectedPaymentMethod
                ? getPaymentMethodDisplayName(selectedPaymentMethod.type, selectedPaymentMethod.name)
                : '选择收款方式'
              }
            </Text>
            <ChevronRightIcon />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>广告方要求</Text>
          <Text style={styles.noticeText}>
            请当家注意：必须使用本人实名一致的账户收款，保证资金来源合法。如出现问题，卖家需承担全部经济与法律责任。所以建议您找靠谱可信的平台，以上属于个人行为，不代表平台立场，下单前请谨慎。所以所有托管都与您家长无关。请任何想陪您下单，卡愿意接受以上所有条款者！
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>商家信息</Text>
          <View style={styles.merchantCard}>
            <View style={styles.merchantInfo}>
              <Text style={styles.merchantName}>
                {(orderDetail.leader_info?.name ||
                 (orderDetail.leader_info?.wallet ?
                   `${orderDetail.leader_info.wallet.slice(0, 6)}...${orderDetail.leader_info.wallet.slice(-4)}` :
                   '匿名商家'))?.replace(/-用户昵称$/, '')
                }
              </Text>
            </View>
            <View style={styles.merchantStatus}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>在线</Text>
              <Text style={styles.completionRate}>
                成交率 {orderDetail.leader_info?.completion_rate ? (orderDetail.leader_info.completion_rate * 100).toFixed(0) : '0'}%
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: bottomInset }]}>
        <TouchableOpacity
          style={[
            styles.orderButton,
            (isSubmitting || amountError) && styles.orderButtonDisabled
          ]}
          onPress={handlePlaceOrder}
          disabled={isSubmitting || !!amountError}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.orderButtonText}>下单</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* 收款方式选择弹窗 */}
      <Modal
        visible={showPaymentModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>选择收款方式</Text>
              <TouchableOpacity onPress={() => setShowPaymentModal(false)}>
                <Text style={styles.modalCloseText}>完成</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={orderDetail.payment_methods || []}
              keyExtractor={(item) => `${item.type}-${item.name}`}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.paymentOption, selectedPaymentMethod?.type === item.type && styles.selectedPaymentOption]}
                  onPress={() => {
                    setSelectedPaymentMethod(item);
                    setShowPaymentModal(false);
                  }}
                >
                  {getPaymentIcon(item.type)}
                  <Text style={styles.paymentOptionText}>
                    {getPaymentMethodDisplayName(item.type, item.name)}
                  </Text>
                  {selectedPaymentMethod?.type === item.type && (
                    <View style={styles.checkMark}>
                      <CheckIcon />
                    </View>
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scaleSpacing(24),
    paddingBottom: scaleSpacing(12)
  },
  backButton: {
    width: scaleWidth(40),
    height: scaleHeight(40),
    borderRadius: scaleSpacing(20),
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerIcon: {
    width: scaleWidth(24),
    height: scaleHeight(25),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scaleSpacing(8),
  },
  headerTitle: {
    fontSize: IS_SMALL_WIDTH ? scaleFontSize(16) : scaleFontSize(18),
    fontWeight: '600',
    color: '#0A130F'
  },
  headerRight: {
    width: scaleWidth(40),
    height: scaleHeight(40)
  },
  content: {
    paddingHorizontal: IS_SMALL_WIDTH ? scaleSpacing(18) : scaleSpacing(24),
    paddingBottom: IS_SHORT_HEIGHT ? scaleSpacing(24) : scaleSpacing(32)
  },
  unitPrice: {
    fontSize: IS_SMALL_WIDTH ? scaleFontSize(12) : scaleFontSize(14),
    color: '#7A8080',
    marginBottom: scaleSpacing(12),
    textAlign: 'center'
  },
  amountCard: {
    backgroundColor: '#F5F5F5',
    borderRadius: scaleSpacing(12),
    paddingHorizontal: IS_SMALL_WIDTH ? scaleSpacing(16) : scaleSpacing(20),
    paddingTop: IS_SMALL_WIDTH ? scaleSpacing(12) : scaleSpacing(16),
    paddingBottom: IS_SMALL_WIDTH ? scaleSpacing(16) : scaleSpacing(20),
    marginBottom: scaleSpacing(16),
    borderWidth: 0
  },
  amountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scaleSpacing(12),
    marginTop: scaleSpacing(8),
    minHeight: scaleHeight(48),
    position: 'relative'
  },
  amountInput: {
    flex: 1,
    fontSize: SCREEN_WIDTH < 360 ? scaleFontSize(30) : scaleFontSize(36),
    fontWeight: '700',
    color: '#0A130F',
    padding: 0,
    paddingVertical: scaleSpacing(4),
    margin: 0,
    lineHeight: SCREEN_WIDTH < 360 ? scaleFontSize(38) : scaleFontSize(44),
    textAlignVertical: 'center',
    includeFontPadding: false,
    zIndex: 1
  },
  placeholderText: {
    position: 'absolute',
    left: 0,
    top: '50%',
    transform: [{ translateY: SCREEN_WIDTH < 360 ? -19 : -22 }],
    fontSize: SCREEN_WIDTH < 360 ? scaleFontSize(30) : scaleFontSize(36),
    fontWeight: '700',
    color: '#D0D0D0',
    pointerEvents: 'none'
  },
  currencyLabel: {
    fontSize: IS_SMALL_WIDTH ? scaleFontSize(12) : scaleFontSize(14),
    color: '#9CA3AF',
    marginLeft: scaleSpacing(6),
    marginRight: scaleSpacing(8)
  },
  maxButton: {
    paddingHorizontal: IS_SMALL_WIDTH ? scaleSpacing(10) : scaleSpacing(12),
    paddingVertical: IS_SMALL_WIDTH ? scaleSpacing(3) : scaleSpacing(4),
    backgroundColor: '#FFFFFF',
    borderRadius: scaleSpacing(3),
    borderWidth: 1,
    borderColor: '#21C161'
  },
  maxButtonText: {
    fontSize: IS_SMALL_WIDTH ? scaleFontSize(11) : scaleFontSize(12),
    color: '#21C161',
    fontWeight: '500'
  },
  helperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scaleSpacing(8),
    flexWrap: 'nowrap'
  },
  helperLabel: {
    fontSize: IS_SMALL_WIDTH ? scaleFontSize(10) : scaleFontSize(11),
    color: '#8c8c8c'
  },
  helperValue: {
    fontSize: IS_SMALL_WIDTH ? scaleFontSize(10) : scaleFontSize(11),
    color: '#7A8080',
    fontWeight: '400',
    marginLeft: scaleSpacing(8),
    flexShrink: 1
  },
  amountErrorContainer: {
    backgroundColor: '#FFF2F2',
    borderRadius: scaleSpacing(6),
    paddingHorizontal: scaleSpacing(10),
    paddingVertical: scaleSpacing(6),
    marginTop: scaleSpacing(8),
    marginBottom: scaleSpacing(8),
    borderWidth: 1,
    borderColor: '#FFE6E6',
  },
  amountErrorText: {
    fontSize: scaleFontSize(11),
    color: '#E53E3E',
    textAlign: 'center',
  },
  separator: {
    height: 1,
    backgroundColor: '#E9E9E9',
    marginVertical: scaleSpacing(8)
  },
  receiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: scaleSpacing(0),
    marginBottom: scaleSpacing(8),
    flexWrap: 'nowrap'
  },
  receiveLabel: {
    fontSize: IS_SMALL_WIDTH ? scaleFontSize(11) : scaleFontSize(12),
    color: '#8c8c8c'
  },
  receiveValue: {
    fontSize: IS_SMALL_WIDTH ? scaleFontSize(11) : scaleFontSize(12),
    fontWeight: '500',
    color: '#0A130F',
    marginLeft: scaleSpacing(8),
    flexShrink: 1
  },
  section: {
    marginBottom: scaleSpacing(24)
  },
  sectionTitle: {
    fontSize: scaleFontSize(16),
    fontWeight: '600',
    color: '#0A130F',
    marginBottom: scaleSpacing(16),
    marginLeft: scaleSpacing(4)
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: scaleSpacing(0),
    paddingVertical: scaleSpacing(16),
    paddingHorizontal: scaleSpacing(0),
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0'
  },
  paymentText: {
    marginLeft: scaleSpacing(12),
    fontSize: scaleFontSize(15),
    color: '#0A130F',
    fontWeight: '400',
    flex: 1
  },
  noticeText: {
    fontSize: scaleFontSize(12),
    color: '#9CA3AF',
    lineHeight: scaleHeight(20),
    paddingHorizontal: scaleSpacing(4)
  },
  merchantCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scaleSpacing(0),
    paddingVertical: scaleSpacing(16),
    paddingHorizontal: scaleSpacing(0),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0'
  },
  merchantInfo: {
    flex: 1,
    marginRight: scaleSpacing(12)
  },
  merchantName: {
    fontSize: scaleFontSize(15),
    color: '#0A130F',
    fontWeight: '400',
    marginBottom: scaleSpacing(0)
  },
  merchantStatus: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  statusDot: {
    width: scaleWidth(8),
    height: scaleHeight(8),
    borderRadius: scaleSpacing(4),
    backgroundColor: '#22C55E',
    marginRight: scaleSpacing(6)
  },
  statusText: {
    fontSize: scaleFontSize(12),
    color: '#6B7280',
    marginRight: scaleSpacing(0)
  },
  footer: {
    paddingHorizontal: scaleSpacing(24),
    paddingTop: scaleSpacing(12),
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E9E9E9'
  },
  orderButton: {
    backgroundColor: '#0A130F',
    borderRadius: scaleSpacing(28),
    paddingVertical: scaleSpacing(14),
    alignItems: 'center'
  },
  orderButtonText: {
    fontSize: scaleFontSize(16),
    fontWeight: '600',
    color: '#FFFFFF'
  },
  orderButtonDisabled: {
    backgroundColor: '#C2C2C2'
  },
  // 加载和错误状态样式
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    marginTop: scaleSpacing(16),
    fontSize: scaleFontSize(16),
    color: '#7A8080'
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scaleSpacing(32)
  },
  errorText: {
    fontSize: scaleFontSize(16),
    color: '#FF5D7A',
    textAlign: 'center',
    marginBottom: scaleSpacing(24)
  },
  retryButton: {
    backgroundColor: '#21C161',
    paddingHorizontal: scaleSpacing(32),
    paddingVertical: scaleSpacing(12),
    borderRadius: scaleSpacing(24)
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: scaleFontSize(16),
    fontWeight: '600'
  },
  // 输入模式切换样式
  inputModeRow: {
    flexDirection: 'row',
    marginBottom: scaleSpacing(16),
    alignItems: 'flex-end',
    paddingBottom: scaleSpacing(4),
    borderBottomWidth: 1,
    borderBottomColor: '#E9E9E9',
  },
  modeButton: {
    paddingVertical: scaleSpacing(8),
    paddingHorizontal: scaleSpacing(12),
    marginRight: scaleSpacing(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeButtonText: {
    fontSize: scaleFontSize(15),
    color: '#BDBDBD',
    fontWeight: '400'
  },
  activeModeButtonText: {
    color: '#0A130F',
    fontWeight: '400',
  },
  activeUnderline: {
    position: 'absolute',
    bottom: -4,
    left: scaleSpacing(12),
    right: scaleSpacing(12),
    height: 1.5,
    backgroundColor: '#0A130F',
  },
  // 商家评分样式
  completionRate: {
    fontSize: scaleFontSize(12),
    color: '#21C161',
    marginLeft: scaleSpacing(8)
  },
  // 弹窗样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end'
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: scaleSpacing(20),
    borderTopRightRadius: scaleSpacing(20),
    maxHeight: '70%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: scaleSpacing(20),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E9E9E9'
  },
  modalTitle: {
    fontSize: scaleFontSize(18),
    fontWeight: '600',
    color: '#0A130F'
  },
  modalCloseText: {
    fontSize: scaleFontSize(16),
    color: '#21C161',
    fontWeight: '500'
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: scaleSpacing(16),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E9E9E9'
  },
  selectedPaymentOption: {
    backgroundColor: '#F0F8F4'
  },
  paymentOptionText: {
    marginLeft: scaleSpacing(12),
    fontSize: scaleFontSize(16),
    color: '#0A130F',
    flex: 1
  },
  checkMark: {
    width: scaleWidth(20),
    height: scaleHeight(20),
    borderRadius: scaleSpacing(10),
    backgroundColor: '#E5F6EC',
    alignItems: 'center',
    justifyContent: 'center'
  }
});

export default MerchantCertificationSell;
