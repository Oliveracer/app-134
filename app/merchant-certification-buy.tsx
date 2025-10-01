import React, { useMemo, useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

const UNIT_PRICE = 7.5;
const MIN_LIMIT = 1000;
const MAX_LIMIT = 50000;

const formatIntegerWithGrouping = (value: number): string => {
  const absValue = Math.max(0, Math.floor(value));
  return absValue.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

const formatNumber = (value: number, fractionDigits = 0): string => {
  const safeValue = Number.isFinite(value) ? Math.max(value, 0) : 0;
  const fixed = safeValue.toFixed(fractionDigits);
  const [integer, decimal] = fixed.split('.');
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decimal ? `${grouped}.${decimal}` : grouped;
};

const MerchantCertificationBuy = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [amount, setAmount] = useState(formatIntegerWithGrouping(MAX_LIMIT));
  const [receiveAmount, setReceiveAmount] = useState(() => formatNumber(MAX_LIMIT / UNIT_PRICE, 0));

  const topInset = Math.max(insets.top, 16);
  const bottomInset = Math.max(insets.bottom, 24);

  const limitText = useMemo(() => `${formatNumber(MIN_LIMIT, 0)} - ${formatNumber(MAX_LIMIT, 0)} CNY`, []);

  const handleGoBack = () => {
    router.back();
  };

  const handleAmountChange = (value: string) => {
    const numericOnly = value.replace(/[^\d]/g, '');
    if (!numericOnly) {
      setAmount('');
      setReceiveAmount('0');
      return;
    }

    const numericValue = Number(numericOnly);
    const formattedAmount = formatIntegerWithGrouping(numericValue);
    setAmount(formattedAmount);
    setReceiveAmount(formatNumber(numericValue / UNIT_PRICE, 0));
  };

  const handleMaxAmount = () => {
    setAmount(formatIntegerWithGrouping(MAX_LIMIT));
    setReceiveAmount(formatNumber(MAX_LIMIT / UNIT_PRICE, 0));
  };

  const handlePlaceOrder = () => {
    const numericAmount = Number(amount.replace(/,/g, '')) || 0;
    const message = `You will buy ${receiveAmount} Lif, pay ${formatNumber(numericAmount, 0)} CNY`;
    Alert.alert('Order Confirmation', message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: () => {
          Alert.alert('Success', 'Order submitted');
          router.back();
        }
      }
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

  return (
    <SafeAreaView style={[styles.safeArea, { paddingTop: topInset }]}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
          <BackArrowIcon />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <View style={styles.headerIcon}>
            <CheckIcon />
          </View>
          <Text style={styles.headerTitle}>Buy Lif</Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.unitPrice}>Unit price CNY {UNIT_PRICE.toFixed(2)}</Text>

        <View style={styles.amountCard}>
          <View style={styles.amountHeader}>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={handleAmountChange}
              keyboardType="numeric"
              placeholder="Enter amount"
              placeholderTextColor="#C2C2C2"
            />
            <Text style={styles.currencyLabel}>CNY</Text>
            <TouchableOpacity style={styles.maxButton} onPress={handleMaxAmount}>
              <Text style={styles.maxButtonText}>Max</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.helperRow}>
            <Text style={styles.helperLabel}>Limit</Text>
            <Text style={styles.helperValue}>{limitText}</Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.receiveRow}>
            <Text style={styles.receiveLabel}>You receive</Text>
            <Text style={styles.receiveValue}>{receiveAmount} Lif</Text>
          </View>

          <Text style={styles.securityNote}>24h escrow protection</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment method</Text>
          <View style={styles.paymentRow}>
            <PaymentIcon />
            <Text style={styles.paymentText}>Bank card (name match)</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Seller requirements</Text>
          <Text style={styles.noticeText}>
            Use your verified account to pay. Funds must be legitimate. Buyer assumes all economic and legal responsibility.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Merchant info</Text>
          <View style={styles.merchantCard}>
            <Text style={styles.merchantName}>ChuanShang Dealer</Text>
            <View style={styles.merchantStatus}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Online</Text>
              <ChevronRightIcon />
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: bottomInset }]}>
        <TouchableOpacity style={styles.orderButton} onPress={handlePlaceOrder}>
          <Text style={styles.orderButtonText}>Place Order</Text>
        </TouchableOpacity>
      </View>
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
    paddingHorizontal: 24,
    paddingBottom: 12
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F1F3',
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
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E5F6EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0A130F'
  },
  headerRight: {
    width: 40,
    height: 40
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 32
  },
  unitPrice: {
    fontSize: 14,
    color: '#7A8080',
    marginBottom: 16
  },
  amountCard: {
    backgroundColor: '#F8F8F8',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24
  },
  amountHeader: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: '600',
    color: '#0A130F'
  },
  currencyLabel: {
    fontSize: 16,
    color: '#7A8080',
    marginLeft: 8
  },
  maxButton: {
    marginLeft: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#E5F6EC',
    borderRadius: 16
  },
  maxButtonText: {
    fontSize: 14,
    color: '#21C161',
    fontWeight: '500'
  },
  helperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20
  },
  helperLabel: {
    fontSize: 12,
    color: '#7A8080'
  },
  helperValue: {
    fontSize: 12,
    color: '#0A130F'
  },
  separator: {
    height: 1,
    backgroundColor: '#E9E9E9',
    marginVertical: 16
  },
  receiveRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  receiveLabel: {
    fontSize: 14,
    color: '#0A130F'
  },
  receiveValue: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0A130F'
  },
  securityNote: {
    fontSize: 12,
    color: '#7A8080',
    marginTop: 12
  },
  section: {
    marginBottom: 28
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0A130F',
    marginBottom: 12
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16
  },
  paymentText: {
    marginLeft: 12,
    fontSize: 15,
    color: '#0A130F',
    fontWeight: '500'
  },
  noticeText: {
    fontSize: 12,
    color: '#919191',
    lineHeight: 18
  },
  merchantCard: {
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  merchantName: {
    fontSize: 15,
    color: '#0A130F',
    fontWeight: '600'
  },
  merchantStatus: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#21C161',
    marginRight: 6
  },
  statusText: {
    fontSize: 12,
    color: '#0A130F',
    marginRight: 6
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E9E9E9'
  },
  orderButton: {
    backgroundColor: '#0A130F',
    borderRadius: 28,
    paddingVertical: 14,
    alignItems: 'center'
  },
  orderButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF'
  }
});

export default MerchantCertificationBuy;




