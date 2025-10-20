import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet, SafeAreaView, StatusBar, Alert, Modal, FlatList, ImageBackground, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useWallet } from '@/contexts/WalletContext';
import { fetchVerificationStatus, fetchPaymentMethods, PaymentMethodRecord } from '@/utils/ctoc';
import { createSellOrder, createBuyOrder } from '@/utils/teamLeaderAds';
import Toast from 'react-native-toast-message';
import {
  scaleFontSize,
  scaleSpacing,
  scaleWidth,
  scaleHeight,
} from '@/utils/responsiveLayout';

const PublishAdScreen = () => {
  const router = useRouter();
  const { currentAddress, getAccount } = useWallet();
  const [adType, setAdType] = useState<'buy' | 'sell'>('buy');
  const [coinType, setCoinType] = useState('Lif');
  const [currency, setCurrency] = useState('CNY');
  const [price, setPrice] = useState('7.2');
  const [amount, setAmount] = useState('0');
  const [showCoinModal, setShowCoinModal] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [autoReply, setAutoReply] = useState('如果您对订单有任何问题，请随时联系我。');
  const [tradeReminder, setTradeReminder] = useState('必须使用本人支付宝收款码，如有违规将被系统。');
  const [selectedPaymentMethods, setSelectedPaymentMethods] = useState<string[]>([]);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishingStatus, setPublishingStatus] = useState('');
  const [minLimit, setMinLimit] = useState('100.00');
  const [maxLimit, setMaxLimit] = useState('1000.00');
  const [paymentTimeout, setPaymentTimeout] = useState(20); // 默认20分钟
  const [showTimeoutModal, setShowTimeoutModal] = useState(false);
  const [availablePaymentMethods, setAvailablePaymentMethods] = useState<PaymentMethodRecord[]>([]);
  const [isLoadingPaymentMethods, setIsLoadingPaymentMethods] = useState(true);

  const coinTypes = ['Lif', 'USDT', 'BTC', 'ETH'];
  const currencies = ['CNY', 'USDT'];
  const timeoutOptions = [
    { label: '10分钟内付款', value: 10 },
    { label: '15分钟内付款', value: 15 },
    { label: '20分钟内付款', value: 20 },
    { label: '25分钟内付款', value: 25 },
    { label: '30分钟内付款', value: 30 },
  ];

  const handleGoBack = () => {
    if (currentStep === 4) {
      setCurrentStep(3);
    } else if (currentStep === 3) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(1);
    } else {
      router.back();
    }
  };

  const togglePaymentMethod = (methodId: string) => {
    setSelectedPaymentMethods((prev) => {
      if (prev.includes(methodId)) {
        return prev.filter((item) => item !== methodId);
      }
      return [...prev, methodId];
    });
  };

  const renderPaymentIcon = (methodType: string) => {
    if (methodType === 'bank_card') {
      return <BankCardIcon />;
    }
    if (methodType === 'alipay') {
      return <AlipayIcon />;
    }
    return <WechatIcon />;
  };

  const getPaymentMethodDisplayName = (methodType: string) => {
    const typeMap: { [key: string]: string } = {
      'bank_card': '银行借记卡',
      'alipay': '支付宝',
      'wechat': '微信',
    };
    return typeMap[methodType] || methodType;
  };

  // 进入页面时校验是否具备发布权限并加载支付方式
  useEffect(() => {
    const checkPermission = async () => {
      try {
        const data = await fetchVerificationStatus(currentAddress);
        if (data.team_leader_status.is_leader) {
          // 允许发布，加载支付方式
          await loadPaymentMethods();
          return;
        }
        if (data.team_leader_status.application_status === 'pending') {
          Alert.alert('提示', '请耐心等待审核', [
            { text: '知道了', onPress: () => router.back() },
          ]);
          return;
        }
        Alert.alert('需要认证', '请先认证成为商家，是否前往认证页面？', [
          { text: '取消', style: 'cancel', onPress: () => router.back() },
          { text: '去认证', onPress: () => router.replace('/C2C/merchant-application') },
        ]);
      } catch (e: any) {
        console.warn('检查身份状态失败', e?.message || e);
        Alert.alert('提示', '无法检查身份状态，请稍后重试', [
          { text: '确定', onPress: () => router.back() },
        ]);
      }
    };
    checkPermission();
  }, [currentAddress]);

  // 加载用户的支付方式
  const loadPaymentMethods = async () => {
    try {
      setIsLoadingPaymentMethods(true);
      const methods = await fetchPaymentMethods(currentAddress);
      console.log('获取到的支付方式:', JSON.stringify(methods, null, 2));
      setAvailablePaymentMethods(methods);

      if (methods.length === 0) {
        Alert.alert(
          '未配置支付方式',
          '您还没有添加任何支付方式，请先添加支付方式后再发布广告',
          [
            { text: '稍后添加', style: 'cancel', onPress: () => router.back() },
            { text: '去添加', onPress: () => router.push('/payment-methods') },
          ]
        );
      }
    } catch (error: any) {
      console.error('加载支付方式失败:', error);
      Alert.alert('错误', '无法加载支付方式，请检查网络后重试', [
        { text: '确定', onPress: () => router.back() },
      ]);
    } finally {
      setIsLoadingPaymentMethods(false);
    }
  };

  const handleNext = async () => {
    if (currentStep === 1) {
      if (!price || !amount || amount === '0') {
        Alert.alert('提示', '请填写完整的价格和数量信息');
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    } else if (currentStep === 3) {
      if (selectedPaymentMethods.length === 0) {
        Alert.alert('提示', '请选择至少一种支付方式');
        return;
      }
      setCurrentStep(4);
    } else {
      // 第四步 - 确认发布广告，调用API
      await handlePublishAd();
    }
  };

  const handlePublishAd = async () => {
    if (!currentAddress) {
      Alert.alert('错误', '请先登录钱包');
      return;
    }

    // 获取当前账户的私钥
    const currentAccount = getAccount(currentAddress);
    if (!currentAccount || !currentAccount.privateKey) {
      Alert.alert('错误', '无法获取钱包私钥，请重新登录');
      return;
    }
    const privateKey = currentAccount.privateKey;

    // 验证表单数据
    if (!price || !amount || amount === '0') {
      Alert.alert('提示', '请填写完整的价格和数量信息');
      return;
    }

    if (selectedPaymentMethods.length === 0) {
      Alert.alert('提示', '请选择至少一种支付方式');
      return;
    }

    // 验证限额设置
    const minNum = parseFloat(minLimit);
    const maxNum = parseFloat(maxLimit);
    if (minNum <= 0 || maxNum <= 0) {
      Alert.alert('提示', '请设置有效的交易限额');
      return;
    }

    if (minNum > maxNum) {
      Alert.alert('提示', '最小限额不能大于最大限额');
      return;
    }

    // 计算订单总金额
    const priceNum = parseFloat(price);
    const amountNum = parseFloat(amount);
    const totalCnyAmount = priceNum * amountNum;

    // 验证订单总金额
    if (totalCnyAmount < 100) {
      Alert.alert('订单金额不足', `订单总金额为 ¥${totalCnyAmount.toFixed(2)}，低于最低要求的 ¥100.00\n\n请增加数量或提高单价`);
      return;
    }

    if (totalCnyAmount > 1000000) {
      Alert.alert('订单金额超限', `订单总金额为 ¥${totalCnyAmount.toFixed(2)}，超过最大限制 ¥1,000,000.00\n\n请减少数量或降低单价`);
      return;
    }

    // 验证最小限额不能大于订单总金额
    if (minNum > totalCnyAmount) {
      Alert.alert('限额设置不合理', `最小交易限额 ¥${minNum} 大于订单总金额 ¥${totalCnyAmount.toFixed(2)}\n\n请降低最小限额，或增加订单数量/单价`);
      return;
    }

    // 验证最大限额不能大于订单总金额
    if (maxNum > totalCnyAmount) {
      Alert.alert('限额设置不合理', `最大交易限额 ¥${maxNum} 大于订单总金额 ¥${totalCnyAmount.toFixed(2)}\n\n请降低最大限额，或增加订单数量/单价`);
      return;
    }

    setIsPublishing(true);

    try {
      // 使用真实的支付方式ID（selectedPaymentMethods中存储的就是真实ID）
      const paymentMethodIds = selectedPaymentMethods.map(id => parseInt(id, 10));

      console.log('准备发布广告，支付方式IDs:', JSON.stringify(paymentMethodIds));

      if (paymentMethodIds.length === 0) {
        Alert.alert('提示', '请选择至少一种支付方式');
        setIsPublishing(false);
        return;
      }

      // 根据广告类型调用不同的API
      if (adType === 'sell') {
        setPublishingStatus('正在锁定资产，请稍候...');
        await createSellOrder({
          walletAddress: currentAddress,
          privateKey: privateKey,
          orderType: 'sell',
          assetType: coinType === 'Lif' ? 'LIF' : 'USDT',
          fiatCurrency: 'CNY',
          unitPrice: parseFloat(price),
          totalAmount: parseFloat(amount),
          minLimit: minNum,
          maxLimit: maxNum,
          paymentMethods: paymentMethodIds,
          transactionReminder: tradeReminder,
          autoReply: autoReply,
          paymentTimeout: paymentTimeout, // 传递付款时限
        });
      } else {
        setPublishingStatus('正在提交订单，请稍候...');
        await createBuyOrder({
          walletAddress: currentAddress,
          orderType: 'buy',
          assetType: coinType === 'Lif' ? 'LIF' : 'USDT',
          fiatCurrency: 'CNY',
          unitPrice: parseFloat(price),
          totalAmount: parseFloat(amount),
          minLimit: minNum,
          maxLimit: maxNum,
          paymentMethods: paymentMethodIds,
          transactionReminder: tradeReminder,
          autoReply: autoReply,
          paymentTimeout: paymentTimeout, // 传递付款时限
        });
      }

      // 显示成功弹窗
      setShowSuccessModal(true);
    } catch (error: any) {
      console.error('发布广告失败:', error);

      // 处理不同类型的错误
      let errorMessage = '发布广告时出现错误，请稍后重试';

      if (error.message) {
        if (error.message.includes('insufficient funds') || error.message.includes('余额不足')) {
          errorMessage = '账户余额不足，请确保有足够的资产和Gas费';
        } else if (error.message.includes('user rejected') || error.message.includes('用户取消')) {
          errorMessage = '您已取消交易';
        } else if (error.message.includes('授权')) {
          errorMessage = '代币授权失败，请重试';
        } else if (error.message.includes('网络') || error.message.includes('network')) {
          errorMessage = '网络连接失败，请检查网络后重试';
        } else if (error.message.includes('支付方式')) {
          errorMessage = error.message;
        } else {
          errorMessage = error.message;
        }
      }

      Alert.alert('发布失败', errorMessage);
    } finally {
      setIsPublishing(false);
      setPublishingStatus('');
    }
  };

  const handleSuccessConfirm = () => {
    setShowSuccessModal(false);
    router.back();
  };

  const increasePrice = () => {
    const currentPrice = parseFloat(price) || 0;
    setPrice((currentPrice + 0.1).toFixed(1));
  };

  const decreasePrice = () => {
    const currentPrice = parseFloat(price) || 0;
    if (currentPrice > 0.1) {
      setPrice((currentPrice - 0.1).toFixed(1));
    }
  };

  const calculateTotal = () => {
    const priceNum = parseFloat(price) || 0;
    const amountNum = parseFloat(amount) || 0;
    return (priceNum * amountNum).toFixed(2);
  };

  const BackArrowIcon = () => (
    <Svg width="28" height="30" viewBox="0 0 23 24" fill="none">
      <Path
        d="M13.2309 19.803L5.24253 12.3146C5.23203 12.3041 5.2208 12.2938 5.2103 12.2823C5.20672 12.2793 5.20361 12.2762 5.20054 12.2726C5.19858 12.2708 5.19701 12.2689 5.19566 12.2667C5.10429 12.1687 5.0411 12.0472 5.01306 11.9162C5.01005 11.9054 5.00818 11.8951 5.0072 11.8839C5.00663 11.8823 5.00663 11.8797 5.0072 11.8781C5.0072 11.8681 5.0043 11.8588 5.0033 11.8488C5.00279 11.8458 5.00279 11.843 5.0033 11.84L5.00037 11.8136V11.8009C4.99988 11.7938 4.99988 11.7866 5.00037 11.7795V11.7443C4.9999 11.7371 4.9999 11.73 5.00037 11.7228V11.7101L5.0033 11.6847C5.00279 11.6814 5.00279 11.6783 5.0033 11.675C5.0033 11.665 5.0032 11.6557 5.0072 11.6457C5.00673 11.6441 5.00673 11.6424 5.0072 11.6408C5.00826 11.63 5.01013 11.619 5.01306 11.6086V11.6056C5.04145 11.474 5.10456 11.3523 5.19566 11.2531C5.19566 11.2531 5.19854 11.2502 5.20054 11.2492L5.21616 11.2336L5.23081 11.219L13.2299 3.7198C13.301 3.64868 13.3857 3.59251 13.4789 3.55478C13.5721 3.51706 13.6713 3.49845 13.7719 3.5001C13.8724 3.50176 13.9719 3.52377 14.0638 3.56455C14.1558 3.60532 14.2382 3.66396 14.307 3.73738C14.3757 3.8108 14.4295 3.89781 14.4642 3.99223C14.4988 4.08666 14.5141 4.18668 14.5091 4.28712C14.5041 4.38757 14.4787 4.4866 14.4349 4.57713C14.3911 4.66767 14.3299 4.74815 14.2542 4.81441L6.83903 11.7638L14.2542 18.7123C14.3299 18.7785 14.3911 18.86 14.4349 18.9505C14.4787 19.0411 14.5041 19.1391 14.5091 19.2396C14.5141 19.34 14.4988 19.441 14.4642 19.5354C14.4295 19.6299 14.3757 19.7159 14.307 19.7893C14.2382 19.8627 14.1558 19.9214 14.0638 19.9621C13.9719 20.0029 13.8724 20.0249 13.7719 20.0266C13.6713 20.0282 13.5721 20.0096 13.4789 19.9719C13.3857 19.9342 13.301 19.878 13.2299 19.8069L13.2309 19.803Z"
        fill="#0A130F"
      />
    </Svg>
  );

  const MinusIcon = () => (
    <Svg width="17" height="3" viewBox="0 0 17 3" fill="none">
      <Path
        d="M1 1.5H16"
        stroke="#0A130F"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );

  const PlusIcon = () => (
    <Svg width="17" height="17" viewBox="0 0 17 17" fill="none">
      <Path
        d="M1 8.5H16"
        stroke="#0A130F"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M8.5 1L8.5 16"
        stroke="#0A130F"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );

  const SuccessCheckIcon = () => (
    <Svg width="65" height="65" viewBox="0 0 65 65" fill="none">
      <Path
        d="M32.5 65C23.8805 65 15.614 61.5759 9.51903 55.481C3.4241 49.386 0 41.1195 0 32.5C0 23.8805 3.4241 15.614 9.51903 9.51903C15.614 3.4241 23.8805 0 32.5 0C41.1195 0 49.386 3.4241 55.481 9.51903C61.5759 15.614 65 23.8805 65 32.5C65 41.1195 61.5759 49.386 55.481 55.481C49.386 61.5759 41.1195 65 32.5 65ZM29.3521 41.0568L20.0571 31.6504L13.9286 37.505C18.3857 39.9054 24.6304 44.2836 29.9789 51.0714C33.7582 43.9679 45.4071 29.4357 51.0714 28.1357C50.1568 24.4725 49.6414 17.5964 51.0714 13.9286C39.455 21.5893 29.3521 41.0568 29.3521 41.0568Z"
        fill="url(#paint0_linear_1428_343)"
      />
      <Defs>
        <LinearGradient
          id="paint0_linear_1428_343"
          x1="32.5"
          y1="0"
          x2="32.5"
          y2="65"
          gradientUnits="userSpaceOnUse"
        >
          <Stop stopColor="#96F5BC" />
          <Stop offset="1" stopColor="#18AD53" />
        </LinearGradient>
      </Defs>
    </Svg>
  );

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

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* 头部区域 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
          <BackArrowIcon />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>发布广告</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {currentStep === 1 ? (
          <>
            {/* 设置价格与数量标题 */}
            <View style={styles.mainTitleContainer}>
              <Text style={styles.mainTitle}>设置价格与数量</Text>
            </View>

        {/* 广告类型选择 */}
        <View style={styles.typeContainer}>
          <TouchableOpacity
            style={[styles.typeButton, adType === 'buy' && styles.activeTypeButton]}
            onPress={() => setAdType('buy')}
          >
            <Text style={[styles.typeButtonText, adType === 'buy' && styles.activeTypeButtonText]}>购买</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeButton, adType === 'sell' && styles.activeTypeButton]}
            onPress={() => setAdType('sell')}
          >
            <Text style={[styles.typeButtonText, adType === 'sell' && styles.activeTypeButtonText]}>出售</Text>
          </TouchableOpacity>
        </View>

        {/* 币种和用途币选择 */}
        <View style={styles.selectRow}>
          <View style={styles.selectContainer}>
            <Text style={styles.selectLabel}>币种</Text>
            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => setShowCoinModal(true)}
            >
              <Text style={styles.selectValue}>{coinType}</Text>
              <Ionicons name="chevron-down" size={18} color="#666" />
            </TouchableOpacity>
          </View>

          <View style={styles.selectContainer}>
            <Text style={styles.selectLabel}>用途币</Text>
            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => setShowCurrencyModal(true)}
            >
              <Text style={styles.selectValue}>{currency}</Text>
              <Ionicons name="chevron-down" size={18} color="#666" />
            </TouchableOpacity>
          </View>
        </View>

        {/* 价格设置 */}
        <View style={styles.priceSection}>
          <Text style={styles.priceLabel}>价格</Text>
          <View style={styles.priceControlContainer}>
            <TouchableOpacity
              style={styles.priceControlButton}
              onPress={decreasePrice}
            >
              <MinusIcon />
            </TouchableOpacity>

            <TextInput
              style={styles.priceInput}
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
            />

            <TouchableOpacity
              style={styles.priceControlButton}
              onPress={increasePrice}
            >
              <PlusIcon />
            </TouchableOpacity>
          </View>

          <Text style={styles.referencePrice}>当前市场参考价: ¥7.2</Text>
        </View>

            {/* 数量设置 */}
            <View style={styles.amountSection}>
              <Text style={styles.amountLabel}>数量</Text>
              <View style={styles.amountInputContainer}>
                <TextInput
                  style={styles.amountInput}
                  value={amount}
                  onChangeText={setAmount}
                  placeholder="0"
                  placeholderTextColor="#999"
                  keyboardType="decimal-pad"
                />
                <Text style={styles.amountUnit}>{coinType}</Text>
              </View>
              <Text style={styles.amountTotal}>={calculateTotal()} {currency}</Text>
            </View>
          </>
        ) : currentStep === 2 ? (
          <>
            {/* 第二步：交易限制 */}
            <View style={styles.step2Container}>
              <Text style={styles.step2Title}>交易限制</Text>
              
              {/* 订单限额 */}
              <View style={styles.limitSection}>
                <Text style={styles.limitLabel}>订单限额</Text>
                <View style={styles.limitRow}>
                  <View style={styles.limitInputContainer}>
                    <TextInput
                      style={styles.limitInput}
                      value={minLimit}
                      onChangeText={setMinLimit}
                      keyboardType="decimal-pad"
                    />
                    <Text style={styles.limitCurrency}>CNY</Text>
                  </View>
                  <Text style={styles.limitSeparator}>-</Text>
                  <View style={styles.limitInputContainer}>
                    <TextInput
                      style={styles.limitInput}
                      value={maxLimit}
                      onChangeText={setMaxLimit}
                      keyboardType="decimal-pad"
                    />
                    <Text style={styles.limitCurrency}>CNY</Text>
                  </View>
                </View>
              </View>

              {/* 付款时限 */}
              <View style={styles.timeSection}>
                <Text style={styles.timeLabel}>付款时限</Text>
                <TouchableOpacity
                  style={styles.timeContainer}
                  onPress={() => setShowTimeoutModal(true)}
                >
                  <Text style={styles.timeText}>
                    {timeoutOptions.find(opt => opt.value === paymentTimeout)?.label || '20分钟内付款'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color="#666" />
                </TouchableOpacity>
              </View>

              {/* 自动回复 */}
              <View style={styles.replySection}>
                <Text style={styles.replyLabel}>自动回复</Text>
                <Text style={styles.replySubLabel}>如果您对订单有任何问题，请随时联系我。</Text>
                <View style={styles.textInputContainer}>
                  <TextInput
                    style={styles.textAreaInput}
                    value={autoReply}
                    onChangeText={setAutoReply}
                    multiline
                    maxLength={600}
                    placeholder="请输入自动回复内容"
                    placeholderTextColor="#999"
                  />
                  <Text style={styles.charCount}>{autoReply.length}/600</Text>
                </View>
              </View>

              {/* 交易提醒 */}
              <View style={styles.reminderSection}>
                <Text style={styles.reminderLabel}>交易提醒</Text>
                <Text style={styles.reminderSubLabel}>必须使用本人支付宝收款码，如有违规将被系统。</Text>
                <View style={styles.textInputContainer}>
                  <TextInput
                    style={styles.textAreaInput}
                    value={tradeReminder}
                    onChangeText={setTradeReminder}
                    multiline
                    maxLength={600}
                    placeholder="请输入交易提醒内容"
                    placeholderTextColor="#999"
                  />
                  <Text style={styles.charCount}>{tradeReminder.length}/600</Text>
                </View>
              </View>

              <Text style={styles.bottomNote}>出现异常会在第一时间通知您，请保持手机畅通</Text>
            </View>
          </>
        ) : currentStep === 3 ? (
          <>
            {/* 第三步：支付方式 */}
            <View style={styles.step3Container}>
              <View style={styles.step3TitleRow}>
                <Text style={styles.step3Title}>支付方式</Text>
                {selectedPaymentMethods.length > 0 && (
                  <Text style={styles.step3SelectedCount}>
                    已选择 {selectedPaymentMethods.length} 种
                  </Text>
                )}
              </View>

              {/* 支付方式选择 */}
              <View style={styles.paymentMethodsSection}>
                {isLoadingPaymentMethods ? (
                  <View style={{ alignItems: 'center', paddingVertical: scaleSpacing(20) }}>
                    <ActivityIndicator size="small" color="#22C55E" />
                    <Text style={{ marginTop: scaleSpacing(8), color: '#666', fontSize: scaleFontSize(13) }}>
                      正在加载支付方式...
                    </Text>
                  </View>
                ) : availablePaymentMethods.length === 0 ? (
                  <View style={{ alignItems: 'center', paddingVertical: scaleSpacing(20) }}>
                    <Text style={{ color: '#666', fontSize: scaleFontSize(14), marginBottom: scaleSpacing(12) }}>
                      您还没有添加任何支付方式
                    </Text>
                    <TouchableOpacity
                      style={{ paddingVertical: scaleSpacing(8), paddingHorizontal: scaleSpacing(16), backgroundColor: '#22C55E', borderRadius: scaleSpacing(6) }}
                      onPress={() => router.push('/payment-methods')}
                    >
                      <Text style={{ color: '#fff', fontSize: scaleFontSize(14), fontWeight: '600' }}>
                        去添加支付方式
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  availablePaymentMethods.map((method) => (
                    <TouchableOpacity
                      key={method.id}
                      style={styles.paymentMethodItem}
                      onPress={() => togglePaymentMethod(method.id)}
                    >
                      <View style={styles.paymentMethodLeft}>
                        {renderPaymentIcon(method.method_type)}
                        <Text style={styles.paymentMethodText}>
                          {getPaymentMethodDisplayName(method.method_type)}
                        </Text>
                      </View>
                      <View style={[
                        styles.radioButton,
                        selectedPaymentMethods.includes(method.id) && styles.radioButtonSelected
                      ]}>
                        {selectedPaymentMethods.includes(method.id) && (
                          <View style={styles.radioButtonInner} />
                        )}
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </View>

              {/* 提示信息 */}
              {selectedPaymentMethods.length === 0 && (
                <Text style={styles.step3Hint}>请至少选择一种支付方式</Text>
              )}

              {/* 交易提醒 */}
              <View style={styles.step3ReminderSection}>
                <Text style={styles.step3ReminderTitle}>交易提醒</Text>
                <Text style={styles.step3ReminderText}>
                  {tradeReminder || '设置交易提醒可以让买家/卖家了解注意事项'}
                </Text>
              </View>
            </View>
          </>
        ) : (
          <>
            {/* 第四步：确认发布 */}
            <View style={styles.step4Container}>
              <Text style={styles.step4MainTitle}>
                {adType === 'buy' ? '购买' : '出售'}{coinType}
              </Text>

              {/* 交易信息 */}
              <View style={styles.step4InfoSection}>
                <View style={styles.step4InfoRow}>
                  <Text style={styles.step4InfoLabel}>币种</Text>
                  <Text style={styles.step4InfoValue}>{coinType}</Text>
                </View>

                <View style={styles.step4InfoRow}>
                  <Text style={styles.step4InfoLabel}>价格</Text>
                  <Text style={styles.step4InfoValue}>{price}</Text>
                </View>

                <View style={styles.step4InfoRow}>
                  <Text style={styles.step4InfoLabel}>数量</Text>
                  <Text style={styles.step4InfoValue}>{amount}</Text>
                </View>

                <View style={styles.step4InfoRow}>
                  <Text style={styles.step4InfoLabel}>单笔交易限额</Text>
                  <Text style={styles.step4InfoLimitValue}>{minLimit} CNY ～ {maxLimit} CNY</Text>
                </View>

                <View style={styles.step4InfoRow}>
                  <Text style={styles.step4InfoLabel}>总金额</Text>
                  <Text style={styles.step4InfoValue}>¥{calculateTotal()}</Text>
                </View>
              </View>

              {/* 分隔线 */}
              <View style={styles.step4Divider} />

              {/* 付款方式 */}
              <View style={styles.step4PaymentSection}>
                <Text style={styles.step4SectionTitle}>付款方式</Text>
                <View style={styles.step4PaymentList}>
                  {selectedPaymentMethods.length > 0 ? (
                    selectedPaymentMethods.map((methodId) => {
                      const method = availablePaymentMethods.find(m => m.id === methodId);
                      if (!method) return null;
                      return (
                        <View key={methodId} style={styles.step4PaymentItem}>
                          {renderPaymentIcon(method.method_type)}
                          <Text style={styles.step4PaymentMethodText}>
                            {getPaymentMethodDisplayName(method.method_type)}
                          </Text>
                        </View>
                      );
                    })
                  ) : (
                    <Text style={styles.step4PaymentEmpty}>暂无选择</Text>
                  )}
                </View>
              </View>

              {/* 分隔线 */}
              <View style={styles.step4Divider} />

              {/* 交易提醒 */}
              <View style={styles.step4Section}>
                <Text style={styles.step4SectionTitle}>交易提醒</Text>
                <Text style={styles.step4SectionContent}>
                  {tradeReminder || '必须使用本人实名收款账号。\n如果遇到任何问题，您可以联系我。'}
                </Text>
              </View>

              {/* 自动回复 */}
              <View style={styles.step4Section}>
                <Text style={styles.step4SectionTitle}>自动回复</Text>
                <Text style={styles.step4SectionContent}>
                  {autoReply || '如果您对订单有任何疑问，请随时联系我。'}
                </Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* 底部按钮 */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[styles.nextButton, isPublishing && styles.nextButtonDisabled]}
          onPress={handleNext}
          disabled={isPublishing}
        >
          {isPublishing ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleSpacing(8) }}>
              <ActivityIndicator color="#ffffff" />
              {publishingStatus && (
                <Text style={styles.nextButtonText}>{publishingStatus}</Text>
              )}
            </View>
          ) : (
            <Text style={styles.nextButtonText}>
              {currentStep === 4 ? '确认发布' : '下一步'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* 币种选择弹窗 */}
      <Modal
        visible={showCoinModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCoinModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>选择币种</Text>
              <TouchableOpacity onPress={() => setShowCoinModal(false)}>
                <Text style={styles.modalCloseText}>完成</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={coinTypes}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => {
                    setCoinType(item);
                    setShowCoinModal(false);
                  }}
                >
                  <Text style={styles.modalOptionText}>{item}</Text>
                  {coinType === item && (
                    <Ionicons name="checkmark" size={24} color="#22C55E" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* 用途币选择弹窗 */}
      <Modal
        visible={showCurrencyModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCurrencyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>选择用途币</Text>
              <TouchableOpacity onPress={() => setShowCurrencyModal(false)}>
                <Text style={styles.modalCloseText}>完成</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={currencies}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => {
                    setCurrency(item);
                    setShowCurrencyModal(false);
                  }}
                >
                  <Text style={styles.modalOptionText}>{item}</Text>
                  {currency === item && (
                    <Ionicons name="checkmark" size={24} color="#22C55E" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* 付款时限选择弹窗 */}
      <Modal
        visible={showTimeoutModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTimeoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>选择付款时限</Text>
              <TouchableOpacity onPress={() => setShowTimeoutModal(false)}>
                <Text style={styles.modalCloseText}>完成</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={timeoutOptions}
              keyExtractor={(item) => item.value.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => {
                    setPaymentTimeout(item.value);
                    setShowTimeoutModal(false);
                  }}
                >
                  <Text style={styles.modalOptionText}>{item.label}</Text>
                  {paymentTimeout === item.value && (
                    <Ionicons name="checkmark" size={24} color="#22C55E" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* 发布成功弹窗 */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSuccessModal(false)}
      >
        <View style={styles.successModalOverlay}>
          <View style={styles.successModalContainer}>
            {/* 背景图片 */}
            <ImageBackground
              source={require('@/assets/images/e58af0fc-ebcb-46f1-902b-5e2ccb2ce8a7.png')}
              style={styles.successBackgroundImage}
              resizeMode="stretch"
              imageStyle={styles.successBackgroundImageStyle}
            >
              {/* 成功图标 */}
              <SuccessCheckIcon />

              {/* 成功标题 */}
              <Text style={styles.successTitle}>发布成功</Text>

              {/* 提示文字 */}
              <Text style={styles.successMessage}>
                发布成功，您的商品上架将审核后显示在广告下单，请注意查阅订单进展。
              </Text>

              {/* 知道了按钮 */}
              <TouchableOpacity style={styles.successButton} onPress={handleSuccessConfirm}>
                <Text style={styles.successButtonText}>知道了</Text>
              </TouchableOpacity>
            </ImageBackground>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scaleSpacing(16),
    paddingVertical: scaleSpacing(16),
    paddingTop: scaleSpacing(20),
    backgroundColor: '#ffffff',
  },
  backButton: {
    padding: scaleSpacing(4),
    width: scaleWidth(40),
  },
  headerTitle: {
    fontSize: scaleFontSize(18),
    fontWeight: '600',
    color: '#000000',
    flex: 1,
    textAlign: 'center',
  },
  headerRight: {
    width: scaleWidth(40),
  },
  content: {
    flex: 1,
    paddingHorizontal: scaleSpacing(16),
    paddingTop: scaleSpacing(20),
  },
  mainTitleContainer: {
    marginBottom: scaleSpacing(16),
  },
  mainTitle: {
    fontSize: scaleFontSize(16),
    fontWeight: '600',
    color: '#000000',
  },
  typeContainer: {
    flexDirection: 'row',
    marginBottom: scaleSpacing(24),
    borderRadius: scaleSpacing(8),
    overflow: 'hidden',
    gap: 0,
  },
  typeButton: {
    flex: 1,
    paddingVertical: scaleSpacing(14),
    alignItems: 'center',
    backgroundColor: '#E8E8E8',
  },
  activeTypeButton: {
    backgroundColor: '#22C55E',
  },
  typeButtonText: {
    fontSize: scaleFontSize(15),
    color: '#666666',
    fontWeight: '500',
  },
  activeTypeButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  selectRow: {
    flexDirection: 'row',
    marginBottom: scaleSpacing(24),
    gap: scaleSpacing(12),
  },
  selectContainer: {
    flex: 1,
  },
  selectLabel: {
    fontSize: scaleFontSize(14),
    color: '#000000',
    marginBottom: scaleSpacing(8),
    fontWeight: '500',
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: scaleSpacing(14),
    paddingVertical: scaleSpacing(14),
    borderRadius: scaleSpacing(8),
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  selectValue: {
    fontSize: scaleFontSize(15),
    color: '#000000',
  },
  priceSection: {
    marginBottom: scaleSpacing(32),
  },
  priceLabel: {
    fontSize: scaleFontSize(14),
    color: '#000000',
    marginBottom: scaleSpacing(16),
    fontWeight: '500',
  },
  priceControlContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#E8E8E8',
    paddingHorizontal: scaleSpacing(30),
    paddingVertical: scaleSpacing(5),
    borderRadius: scaleSpacing(8),
    marginBottom: scaleSpacing(12),
  },
  priceControlButton: {
    width: scaleWidth(32),
    height: scaleHeight(32),
    borderRadius: scaleSpacing(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceControlText: {
    fontSize: scaleFontSize(20),
    color: '#000000',
    fontWeight: '400',
  },
  priceInput: {
    fontSize: scaleFontSize(28),
    color: '#000000',
    fontWeight: '600',
    textAlign: 'center',
    minWidth: scaleWidth(80),
    backgroundColor: 'transparent',
  },
  referencePrice: {
    fontSize: scaleFontSize(12),
    color: '#666666',
    textAlign: 'left',
    marginTop: scaleSpacing(4),
  },
  amountSection: {
    marginBottom: scaleSpacing(40),
  },
  amountLabel: {
    fontSize: scaleFontSize(14),
    color: '#000000',
    marginBottom: scaleSpacing(12),
    fontWeight: '500',
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8E8E8',
    paddingHorizontal: scaleSpacing(16),
    paddingVertical: scaleSpacing(12),
    borderRadius: scaleSpacing(8),
    marginBottom: scaleSpacing(8),
  },
  amountInput: {
    flex: 1,
    fontSize: scaleFontSize(16),
    color: '#000000',
  },
  amountUnit: {
    fontSize: scaleFontSize(16),
    color: '#000000',
    fontWeight: '500',
  },
  amountTotal: {
    fontSize: scaleFontSize(12),
    color: '#666666',
    textAlign: 'right',
  },
  bottomContainer: {
    paddingHorizontal: scaleSpacing(16),
    paddingVertical: scaleSpacing(16),
    backgroundColor: '#FFFFFF',
  },
  nextButton: {
    backgroundColor: '#1A1A1A',
    paddingVertical: scaleSpacing(16),
    borderRadius: scaleSpacing(25),
    alignItems: 'center',
  },
  nextButtonDisabled: {
    opacity: 0.6,
  },
  nextButtonText: {
    color: '#ffffff',
    fontSize: scaleFontSize(16),
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: scaleSpacing(20),
    borderTopRightRadius: scaleSpacing(20),
    maxHeight: '50%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scaleSpacing(20),
    paddingVertical: scaleSpacing(16),
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: scaleFontSize(18),
    fontWeight: '600',
    color: '#000000',
  },
  modalCloseText: {
    fontSize: scaleFontSize(16),
    color: '#22C55E',
    fontWeight: '600',
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scaleSpacing(20),
    paddingVertical: scaleSpacing(16),
    borderBottomWidth: 0.5,
    borderBottomColor: '#f0f0f0',
  },
  modalOptionText: {
    fontSize: scaleFontSize(16),
    color: '#000000',
  },
  // 第二步样式
  step2Container: {
    paddingTop: 0,
  },
  step2Title: {
    fontSize: scaleFontSize(16),
    fontWeight: '600',
    color: '#000000',
    marginBottom: scaleSpacing(20),
  },
  limitSection: {
    marginBottom: scaleSpacing(20),
  },
  limitLabel: {
    fontSize: scaleFontSize(13),
    color: '#666666',
    marginBottom: scaleSpacing(10),
    fontWeight: '400',
  },
  limitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleSpacing(16),
  },
  limitInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: scaleSpacing(6),
    borderWidth: 1,
    borderColor: '#E5E5E5',
    paddingHorizontal: scaleSpacing(12),
    paddingVertical: scaleSpacing(12),
  },
  limitInput: {
    flex: 1,
    fontSize: scaleFontSize(15),
    color: '#000000',
    fontWeight: '500',
  },
  limitCurrency: {
    fontSize: scaleFontSize(13),
    color: '#999999',
    marginLeft: scaleSpacing(4),
  },
  limitSeparator: {
    fontSize: scaleFontSize(16),
    color: '#999999',
    fontWeight: '400',
  },
  timeSection: {
    marginBottom: scaleSpacing(20),
  },
  timeLabel: {
    fontSize: scaleFontSize(13),
    color: '#666666',
    marginBottom: scaleSpacing(10),
    fontWeight: '400',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: scaleSpacing(14),
    paddingVertical: scaleSpacing(12),
    borderRadius: scaleSpacing(6),
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  timeText: {
    fontSize: scaleFontSize(14),
    color: '#000000',
  },
  replySection: {
    marginBottom: scaleSpacing(20),
  },
  replyLabel: {
    fontSize: scaleFontSize(16),
    color: '#000000',
    marginBottom: scaleSpacing(8),
    fontWeight: '600',
  },
  replySubLabel: {
    fontSize: scaleFontSize(13),
    color: '#666666',
    marginBottom: scaleSpacing(12),
    lineHeight: scaleHeight(18),
  },
  reminderSection: {
    marginBottom: scaleSpacing(20),
  },
  reminderLabel: {
    fontSize: scaleFontSize(16),
    color: '#000000',
    marginBottom: scaleSpacing(8),
    fontWeight: '600',
  },
  reminderSubLabel: {
    fontSize: scaleFontSize(13),
    color: '#666666',
    marginBottom: scaleSpacing(12),
    lineHeight: scaleHeight(18),
  },
  textInputContainer: {
    backgroundColor: '#F8F8F8',
    borderRadius: scaleSpacing(8),
    padding: scaleSpacing(14),
    position: 'relative',
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  textAreaInput: {
    fontSize: scaleFontSize(14),
    color: '#000000',
    minHeight: scaleHeight(90),
    textAlignVertical: 'top',
    paddingBottom: scaleSpacing(24),
  },
  charCount: {
    position: 'absolute',
    bottom: scaleSpacing(10),
    right: scaleSpacing(14),
    fontSize: scaleFontSize(11),
    color: '#AAAAAA',
  },
  bottomNote: {
    fontSize: scaleFontSize(11),
    color: '#999999',
    textAlign: 'center',
    marginTop: scaleSpacing(12),
    marginBottom: scaleSpacing(20),
    lineHeight: scaleHeight(16),
  },
  // 第三步样式
  step3Container: {
    paddingTop: 0,
  },
  step3TitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scaleSpacing(16),
  },
  step3Title: {
    fontSize: scaleFontSize(16),
    fontWeight: '600',
    color: '#000000',
  },
  step3SelectedCount: {
    fontSize: scaleFontSize(13),
    fontWeight: '500',
    color: '#22C55E',
  },
  step3Hint: {
    fontSize: scaleFontSize(12),
    color: '#FF6B6B',
    marginTop: scaleSpacing(-12),
    marginBottom: scaleSpacing(16),
    textAlign: 'center',
  },
  paymentMethodsSection: {
    marginBottom: scaleSpacing(24),
  },
  paymentMethodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8F8F8',
    paddingHorizontal: scaleSpacing(16),
    paddingVertical: scaleSpacing(14),
    borderRadius: scaleSpacing(8),
    marginBottom: scaleSpacing(12),
  },
  paymentMethodLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleSpacing(12),
  },
  paymentMethodText: {
    fontSize: scaleFontSize(15),
    color: '#000000',
    fontWeight: '500',
  },
  radioButton: {
    width: scaleWidth(20),
    height: scaleHeight(20),
    borderRadius: scaleSpacing(10),
    borderWidth: 2,
    borderColor: '#D9D9D9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioButtonSelected: {
    borderColor: '#2196F3',
  },
  radioButtonInner: {
    width: scaleWidth(10),
    height: scaleHeight(10),
    borderRadius: scaleSpacing(5),
    backgroundColor: '#2196F3',
  },
  step3ReminderSection: {
    marginBottom: scaleSpacing(20),
  },
  step3ReminderTitle: {
    fontSize: scaleFontSize(16),
    fontWeight: '600',
    color: '#000000',
    marginBottom: scaleSpacing(8),
  },
  step3ReminderText: {
    fontSize: scaleFontSize(13),
    color: '#666666',
    lineHeight: scaleHeight(20),
  },
  // 第四步样式
  step4Container: {
    paddingTop: 0,
  },
  step4MainTitle: {
    fontSize: scaleFontSize(18),
    fontWeight: '600',
    color: '#000000',
    marginBottom: scaleSpacing(20),
  },
  step4InfoSection: {
    marginBottom: scaleSpacing(24),
  },
  step4InfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: scaleSpacing(10),
  },
  step4InfoLabel: {
    fontSize: scaleFontSize(13),
    color: '#7A8080',
    fontWeight: '400',
    lineHeight: scaleHeight(13),
  },
  step4InfoValue: {
    fontSize: scaleFontSize(16),
    color: '#0A130F',
    fontWeight: '510',
    lineHeight: scaleHeight(22),
  },
  step4InfoLimitValue: {
    fontSize: scaleFontSize(12),
    color: '#000000',
    fontWeight: '400',
    lineHeight: scaleHeight(22),
    textAlign: 'center',
  },
  step4Divider: {
    height: 1,
    backgroundColor: '#E5E5E5',
    marginTop: scaleSpacing(11),
    marginBottom: scaleSpacing(16),
  },
  step4PaymentSection: {
    marginBottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  step4SectionTitle: {
    fontSize: scaleFontSize(13),
    fontWeight: '400',
    color: '#7A8080',
    lineHeight: scaleHeight(13),
    minWidth: scaleWidth(80),
  },
  step4PaymentList: {
    gap: scaleSpacing(8),
    flex: 1,
    alignItems: 'flex-end',
  },
  step4PaymentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleSpacing(8),
  },
  step4PaymentMethodText: {
    fontSize: scaleFontSize(14),
    color: '#0A130F',
    fontWeight: '500',
    lineHeight: scaleHeight(22),
  },
  step4PaymentEmpty: {
    fontSize: scaleFontSize(14),
    color: '#9CA3AF',
  },
  step4Section: {
    marginBottom: scaleSpacing(16),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  step4SectionContent: {
    fontSize: scaleFontSize(14),
    color: '#0A130F',
    fontWeight: '500',
    lineHeight: scaleHeight(22),
    flex: 1,
    textAlign: 'right',
  },
  // 成功弹窗样式
  successModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  successModalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: scaleSpacing(20),
    borderTopRightRadius: scaleSpacing(20),
    minHeight: '40%',
    overflow: 'hidden',
    width: '100%',
  },
  successBackgroundImage: {
    width: '100%',
    paddingTop: scaleSpacing(40),
    paddingBottom: scaleSpacing(30),
    paddingHorizontal: scaleSpacing(24),
    alignItems: 'center',
    minHeight: '40%',
  },
  successBackgroundImageStyle: {
    width: undefined,
    height: scaleHeight(200),
  },
  successTitle: {
    fontSize: scaleFontSize(18),
    fontWeight: '600',
    color: '#000000',
    marginBottom: scaleSpacing(12),
    marginTop: scaleSpacing(20),
  },
  successMessage: {
    fontSize: scaleFontSize(13),
    color: '#666666',
    textAlign: 'center',
    lineHeight: scaleHeight(20),
    marginBottom: scaleSpacing(32),
    paddingHorizontal: scaleSpacing(16),
  },
  successButton: {
    backgroundColor: '#1A1A1A',
    paddingVertical: scaleSpacing(16),
    borderRadius: scaleSpacing(25),
    width: '100%',
    alignItems: 'center',
  },
  successButtonText: {
    color: '#FFFFFF',
    fontSize: scaleFontSize(16),
    fontWeight: '600',
  },
});

export default PublishAdScreen;


