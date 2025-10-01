import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

const MerchantCertificationSell = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [amount, setAmount] = useState('65.90');
  const [receiveAmount, setReceiveAmount] = useState('1,000');
  const unitPrice = 7.5;
  const availableBalance = 50000; // 可用余额

  const handleGoBack = () => {
    router.back();
  };

  const handleAmountChange = (value: string) => {
    const numValue = parseFloat(value.replace(/,/g, '')) || 0;
    setAmount(value);
    const receive = (numValue * unitPrice).toFixed(0);
    setReceiveAmount(receive.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
  };

  const handleMaxAmount = () => {
    setAmount('6666.67');
    setReceiveAmount('50,000');
  };

  const handlePlaceOrder = () => {
    Alert.alert('下单确认', `您将卖出 ${amount} Lif，收到 ￥${receiveAmount}`, [
      { text: '取消', style: 'cancel' },
      { text: '确认', onPress: () => {
        Alert.alert('成功', '订单已提交');
        router.back();
      }}
    ]);
  };

  const BackArrowIcon = () => (
    <Svg width="28" height="30" viewBox="0 0 23 24" fill="none">
      <Path 
        d="M13.2309 19.803L5.24253 12.3146C5.23203 12.3041 5.2208 12.2938 5.2103 12.2823C5.20672 12.2793 5.20361 12.2762 5.20054 12.2726C5.19858 12.2708 5.19701 12.2689 5.19566 12.2667C5.10429 12.1687 5.0411 12.0472 5.01306 11.9162C5.01005 11.9054 5.00818 11.8951 5.0072 11.8839C5.00663 11.8823 5.00663 11.8797 5.0072 11.8781C5.0072 11.8681 5.0043 11.8588 5.0033 11.8488C5.00279 11.8458 5.00279 11.843 5.0033 11.84L5.00037 11.8136V11.8009C4.99988 11.7938 4.99988 11.7866 5.00037 11.7795V11.7443C4.9999 11.7371 4.9999 11.73 5.00037 11.7228V11.7101L5.0033 11.6847C5.00279 11.6814 5.00279 11.6783 5.0033 11.675C5.0033 11.665 5.0032 11.6557 5.0072 11.6457C5.00673 11.6441 5.00673 11.6424 5.0072 11.6408C5.00826 11.63 5.01013 11.619 5.01306 11.6086V11.6056C5.04145 11.474 5.10456 11.3523 5.19566 11.2531C5.19566 11.2531 5.19854 11.2502 5.20054 11.2492L5.21616 11.2336L5.23081 11.219L13.2299 3.7198C13.301 3.64868 13.3857 3.59251 13.4789 3.55478C13.5721 3.51706 13.6713 3.49845 13.7719 3.5001C13.8724 3.50176 13.9719 3.52377 14.0638 3.56455C14.1558 3.60532 14.2382 3.66396 14.307 3.73738C14.3757 3.8108 14.4295 3.89781 14.4642 3.99223C14.4988 4.08666 14.5141 4.18668 14.5091 4.28712C14.5041 4.38757 14.4787 4.4866 14.4349 4.57713C14.3911 4.66767 14.3299 4.74815 14.2542 4.81441L6.83903 11.7638L14.2542 18.7123C14.3299 18.7785 14.3911 18.86 14.4349 18.9505C14.4787 19.0411 14.5041 19.1391 14.5091 19.2396C14.5141 19.34 14.4988 19.441 14.4642 19.5354C14.4295 19.6299 14.3757 19.7159 14.307 19.7893C14.2382 19.8627 14.1558 19.9214 14.0638 19.9621C13.9719 20.0029 13.8724 20.0249 13.7719 20.0266C13.6713 20.0282 13.5721 20.0096 13.4789 19.9719C13.3857 19.9342 13.301 19.878 13.2299 19.8069L13.2309 19.803Z" 
        fill="#0A130F"
      />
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

  const PaymentIcon = () => (
    <Svg width="3" height="9" viewBox="0 0 3 9" fill="none">
      <Path 
        d="M1.5 0.5V8.5M0.5 2.5H2.5M0.5 6.5H2.5" 
        stroke="#21C161" 
        strokeWidth="1" 
        strokeLinecap="round"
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
        <View style={styles.headerCenter}>
          <View style={styles.headerIcon}>
            <CheckIcon />
          </View>
          <Text style={styles.headerTitle}>卖出Lif</Text>
        </View>
        <View style={styles.headerRight} />
      </View>
      
      <Text style={styles.unitPrice}>单价 ￥{unitPrice}</Text>
      
      {/* 交易表单 */}
      <View style={styles.formContainer}>
        <View style={styles.amountSection}>
          <View style={styles.amountHeader}>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={handleAmountChange}
              keyboardType="numeric"
              placeholder="输入数量"
            />
            <Text style={styles.currencyLabel}>Lif</Text>
            <TouchableOpacity style={styles.maxButton} onPress={handleMaxAmount}>
              <Text style={styles.maxButtonText}>全部</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.separator} />
          
          <View style={styles.limitRow}>
            <Text style={styles.limitLabel}>限额</Text>
            <Text style={styles.limitValue}>1,000 - 50,000 Lif</Text>
          </View>
          
          <View style={styles.balanceRow}>
            <Text style={styles.balanceLabel}>可用余额</Text>
            <Text style={styles.balanceValue}>{availableBalance.toLocaleString()} Lif</Text>
          </View>
          
          <View style={styles.receiveRow}>
            <Text style={styles.receiveLabel}>您收到</Text>
            <Text style={styles.receiveValue}>{receiveAmount} CNY</Text>
          </View>
          
          <Text style={styles.securityNote}>支付账号 1956663546</Text>
        </View>
        
        {/* 支付方式 */}
        <View style={styles.paymentSection}>
          <View style={styles.paymentRow}>
            <PaymentIcon />
            <Text style={styles.paymentText}>支付宝</Text>
          </View>
        </View>
        
        {/* 广告方要求 */}
        <Text style={styles.sectionTitle}>广告方要求</Text>
        
        {/* 商家信息 */}
        <View style={styles.merchantSection}>
          <Text style={styles.merchantName}>川商总币行</Text>
          <View style={styles.merchantStatus}>
            <View style={styles.onlineIndicator} />
            <Text style={styles.onlineText}>在线</Text>
            <Svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={styles.arrowIcon}>
              <Path 
                d="M6 4L10 8L6 12" 
                stroke="#7A8080" 
                strokeWidth="1.5" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              />
            </Svg>
          </View>
        </View>
      </View>
      
      {/* 下单按钮 */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.orderButton} onPress={handlePlaceOrder}>
          <Text style={styles.orderButtonText}>下单</Text>
        </TouchableOpacity>
      </View>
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
    paddingHorizontal: 14,
    paddingVertical: 11,
    height: 44,
  },
  backButton: {
    width: 23,
    height: 23,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIcon: {
    width: 14,
    height: 14,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#0A130F',
  },
  headerRight: {
    width: 23,
  },
  unitPrice: {
    fontSize: 12,
    color: '#0A130F',
    textAlign: 'center',
    marginTop: 22,
    marginBottom: 32,
  },
  formContainer: {
    flex: 1,
    paddingHorizontal: 15,
  },
  amountSection: {
    backgroundColor: '#F8F8F8',
    borderRadius: 8,
    padding: 14,
    marginBottom: 11,
  },
  amountHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  amountInput: {
    fontSize: 32,
    fontWeight: '700',
    color: '#0A130F',
    flex: 1,
    padding: 0,
    margin: 0,
    lineHeight: 38,
  },
  currencyLabel: {
    fontSize: 12,
    color: '#0A130F',
    marginTop: 16,
    marginLeft: 15,
  },
  maxButton: {
    marginTop: 13,
    marginLeft: 142,
  },
  maxButtonText: {
    fontSize: 15,
    color: '#21C161',
  },
  separator: {
    height: 1,
    backgroundColor: '#E9E9E9',
    marginVertical: 8,
    marginLeft: 1,
    width: 316,
  },
  limitRow: {
    flexDirection: 'row',
    marginTop: 21,
  },
  limitLabel: {
    fontSize: 12,
    color: '#7A8080',
  },
  limitValue: {
    fontSize: 12,
    color: '#7A8080',
    marginLeft: 4,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  balanceLabel: {
    fontSize: 12,
    color: '#7A8080',
  },
  balanceValue: {
    fontSize: 12,
    color: '#7A8080',
    marginLeft: 4,
  },
  receiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 19,
  },
  receiveLabel: {
    fontSize: 14,
    color: '#0A130F',
  },
  receiveValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7A8080',
    marginLeft: 4,
  },
  securityNote: {
    fontSize: 11,
    color: '#7A8080',
    marginTop: 13,
  },
  paymentSection: {
    backgroundColor: '#F8F8F8',
    borderRadius: 8,
    padding: 16,
    marginBottom: 38,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#0A130F',
    marginLeft: 8,
  },
  sectionTitle: {
    fontSize: 14,
    color: '#0A130F',
    marginBottom: 33,
  },
  merchantSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  merchantName: {
    fontSize: 14,
    color: '#0A130F',
  },
  merchantStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  onlineIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#21C161',
    marginRight: 7,
  },
  onlineText: {
    fontSize: 12,
    color: '#0A130F',
    marginRight: 5,
  },
  arrowIcon: {
    transform: [{ rotate: '-90deg' }],
  },
  buttonContainer: {
    paddingHorizontal: 26,
    paddingVertical: 10,
    paddingBottom: 35,
  },
  orderButton: {
    backgroundColor: '#0A130F',
    borderRadius: 25,
    paddingVertical: 12,
    alignItems: 'center',
  },
  orderButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default MerchantCertificationSell;