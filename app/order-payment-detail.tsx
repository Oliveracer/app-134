import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import * as Clipboard from 'expo-clipboard';
import { useWallet } from '@/contexts/WalletContext';

type PaymentMethodType = 'wechat' | 'alipay' | 'bank';

const OrderPaymentDetail = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ orderId: string }>();
  const { currentAddress } = useWallet();

  const [isLoading, setIsLoading] = useState(true);
  const [countdown, setCountdown] = useState(595); // 09:55 = 595秒
  const [orderData, setOrderData] = useState<any>(null);

  const topInset = Math.max(insets.top, 16);
  const bottomInset = Math.max(insets.bottom, 24);

  // 倒计时
  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setInterval(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown]);

  // 格式化倒计时
  const formatCountdown = useCallback((seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, []);

  // 加载订单数据
  useEffect(() => {
    // TODO: 从API加载订单详情
    // 这里使用模拟数据
    setTimeout(() => {
      setOrderData({
        id: params.orderId,
        seller_name: '财富星国际',
        seller_avatar: null,
        payment_method: 'wechat' as PaymentMethodType,
        amount: '20.00',
        recipient_name: '未名霞',
        recipient_account: 'Lz01410_93',
        qr_code_url: null,
        buyer_nickname: '王福强',
        order_info: '您已下单—笔微信支付的订单，请尽快完成支付',
      });
      setIsLoading(false);
    }, 500);
  }, [params.orderId]);

  const handleCopy = useCallback(async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    // TODO: 显示复制成功提示
    console.log(`已复制${label}：${text}`);
  }, []);

  const handleConfirmPayment = useCallback(() => {
    // TODO: 调用API确认付款
    console.log('确认付款');
  }, []);

  const handleCancelOrder = useCallback(() => {
    // TODO: 取消订单
    router.back();
  }, [router]);

  const handleChat = useCallback(() => {
    // TODO: 跳转到聊天页面
    console.log('打开聊天');
  }, []);

  const getPaymentMethodName = (method: PaymentMethodType): string => {
    switch (method) {
      case 'wechat':
        return '微信';
      case 'alipay':
        return '支付宝';
      case 'bank':
        return '银行卡';
      default:
        return '未知';
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#21C161" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* 标题栏 */}
      <View style={[styles.header, { paddingTop: topInset }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <Path d="M15 18L9 12L15 6" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </Svg>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancelButton} onPress={handleCancelOrder}>
          <Text style={styles.cancelButtonText}>取消订单</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* 主标题 */}
        <Text style={styles.mainTitle}>打开 {getPaymentMethodName(orderData.payment_method)} 支付</Text>

        {/* 倒计时 */}
        <View style={styles.countdownContainer}>
          <Text style={styles.countdownLabel}>付款剩余时间：</Text>
          <Text style={styles.countdownText}>{formatCountdown(countdown)}秒</Text>
        </View>

        {/* 卖家信息卡片 */}
        <View style={styles.sellerCard}>
          <View style={styles.sellerInfo}>
            {orderData.seller_avatar ? (
              <Image source={{ uri: orderData.seller_avatar }} style={styles.sellerAvatar} />
            ) : (
              <View style={styles.sellerAvatarPlaceholder}>
                <Text style={styles.sellerAvatarText}>
                  {orderData.seller_name ? orderData.seller_name[0] : '卖'}
                </Text>
              </View>
            )}
            <View style={styles.sellerDetails}>
              <Text style={styles.sellerName}>{orderData.seller_name}</Text>
              <Text style={styles.orderInfo}>{orderData.order_info}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.chatButton} onPress={handleChat}>
            <Text style={styles.chatButtonText}>聊天</Text>
          </TouchableOpacity>
        </View>

        {/* 支付信息卡片 */}
        <View style={styles.paymentCard}>
          {/* 标题 */}
          <View style={styles.paymentTitleContainer}>
            <View style={styles.paymentTitleDot} />
            <Text style={styles.paymentTitle}>
              通过 {getPaymentMethodName(orderData.payment_method)} 转账
            </Text>
          </View>

          {/* 支付金额 */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>您将支付</Text>
            <Text style={styles.amountText}>¥{orderData.amount}</Text>
          </View>

          {/* 收款人姓名 */}
          <View style={styles.infoRowWithCopy}>
            <Text style={styles.infoLabel}>姓名</Text>
            <View style={styles.infoValueContainer}>
              <Text style={styles.infoValue}>{orderData.recipient_name}</Text>
              <TouchableOpacity
                style={styles.copyButton}
                onPress={() => handleCopy(orderData.recipient_name, '姓名')}
              >
                <Svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <Path d="M4 4H10C10.5523 4 11 4.44772 11 5V11C11 11.5523 10.5523 12 10 12H4C3.44772 12 3 11.5523 3 11V5C3 4.44772 3.44772 4 4 4Z" stroke="#999" strokeWidth="1.2"/>
                  <Path d="M10 3V3C10 2.44772 9.55228 2 9 2H3C2.44772 2 2 2.44772 2 3V9C2 9.55228 2.44772 10 3 10V10" stroke="#999" strokeWidth="1.2"/>
                </Svg>
              </TouchableOpacity>
            </View>
          </View>

          {/* 账号 */}
          <View style={styles.infoRowWithCopy}>
            <Text style={styles.infoLabel}>
              {orderData.payment_method === 'wechat' ? '微信账号' : orderData.payment_method === 'alipay' ? '支付宝账号' : '银行卡号'}
            </Text>
            <View style={styles.infoValueContainer}>
              <Text style={styles.infoValue}>{orderData.recipient_account}</Text>
              <TouchableOpacity
                style={styles.copyButton}
                onPress={() => handleCopy(orderData.recipient_account, '账号')}
              >
                <Svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <Path d="M4 4H10C10.5523 4 11 4.44772 11 5V11C11 11.5523 10.5523 12 10 12H4C3.44772 12 3 11.5523 3 11V5C3 4.44772 3.44772 4 4 4Z" stroke="#999" strokeWidth="1.2"/>
                  <Path d="M10 3V3C10 2.44772 9.55228 2 9 2H3C2.44772 2 2 2.44772 2 3V9C2 9.55228 2.44772 10 3 10V10" stroke="#999" strokeWidth="1.2"/>
                </Svg>
              </TouchableOpacity>
            </View>
          </View>

          {/* 收款二维码 */}
          <View style={styles.infoRowWithCopy}>
            <Text style={styles.infoLabel}>收款二维码</Text>
            <View style={styles.infoValueContainer}>
              <Text style={styles.linkText}>查看二维码</Text>
              <TouchableOpacity style={styles.copyButton}>
                <Svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <Path d="M4 4H10C10.5523 4 11 4.44772 11 5V11C11 11.5523 10.5523 12 10 12H4C3.44772 12 3 11.5523 3 11V5C3 4.44772 3.44772 4 4 4Z" stroke="#999" strokeWidth="1.2"/>
                  <Path d="M10 3V3C10 2.44772 9.55228 2 9 2H3C2.44772 2 2 2.44772 2 3V9C2 9.55228 2.44772 10 3 10V10" stroke="#999" strokeWidth="1.2"/>
                </Svg>
              </TouchableOpacity>
            </View>
          </View>

          {/* 您的昵称 */}
          <View style={styles.infoRowWithCopy}>
            <Text style={styles.infoLabel}>您的昵称</Text>
            <View style={styles.infoValueContainer}>
              <Text style={styles.infoValue}>{orderData.buyer_nickname}</Text>
              <TouchableOpacity style={styles.copyButton}>
                <Svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <Path d="M4 4H10C10.5523 4 11 4.44772 11 5V11C11 11.5523 10.5523 12 10 12H4C3.44772 12 3 11.5523 3 11V5C3 4.44772 3.44772 4 4 4Z" stroke="#999" strokeWidth="1.2"/>
                  <Path d="M10 3V3C10 2.44772 9.55228 2 9 2H3C2.44772 2 2 2.44772 2 3V9C2 9.55228 2.44772 10 3 10V10" stroke="#999" strokeWidth="1.2"/>
                </Svg>
              </TouchableOpacity>
            </View>
          </View>

          {/* 订单详情链接 */}
          <TouchableOpacity style={styles.orderDetailLink}>
            <Text style={styles.orderDetailLinkText}>订单详情 &gt;</Text>
          </TouchableOpacity>
        </View>

        {/* 提示信息 */}
        <View style={styles.tipContainer}>
          <View style={styles.tipDot} />
          <Text style={styles.tipText}>付款后，点击下方按钮通知卖家。</Text>
        </View>

        {/* 底部占位 */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* 底部按钮 */}
      <View style={[styles.bottomContainer, { paddingBottom: bottomInset }]}>
        <TouchableOpacity style={styles.confirmButton} onPress={handleConfirmPayment}>
          <Text style={styles.confirmButtonText}>我已完成付款，通知卖家</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#fff',
  },
  backButton: {
    padding: 4,
  },
  cancelButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  cancelButtonText: {
    fontSize: 15,
    color: '#000',
  },
  scrollView: {
    flex: 1,
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#000',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
    backgroundColor: '#fff',
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: '#fff',
  },
  countdownLabel: {
    fontSize: 14,
    color: '#666',
  },
  countdownText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#21C161',
    marginLeft: 4,
  },
  sellerCard: {
    backgroundColor: '#fff',
    marginTop: 12,
    marginHorizontal: 16,
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sellerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sellerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 4,
  },
  sellerAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 4,
    backgroundColor: '#E5E5E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sellerAvatarText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  sellerDetails: {
    marginLeft: 12,
    flex: 1,
  },
  sellerName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  orderInfo: {
    fontSize: 12,
    color: '#999',
    lineHeight: 18,
  },
  chatButton: {
    backgroundColor: '#000',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 4,
    marginLeft: 8,
  },
  chatButtonText: {
    fontSize: 13,
    color: '#fff',
    fontWeight: '500',
  },
  paymentCard: {
    backgroundColor: '#fff',
    marginTop: 12,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 8,
  },
  paymentTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  paymentTitleDot: {
    width: 6,
    height: 6,
    backgroundColor: '#000',
    transform: [{ rotate: '45deg' }],
    marginRight: 8,
  },
  paymentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  infoLabel: {
    fontSize: 14,
    color: '#999',
  },
  amountText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  infoRowWithCopy: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  infoValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoValue: {
    fontSize: 14,
    color: '#000',
    marginRight: 8,
  },
  linkText: {
    fontSize: 14,
    color: '#000',
    marginRight: 8,
  },
  copyButton: {
    padding: 4,
  },
  orderDetailLink: {
    paddingVertical: 12,
  },
  orderDetailLinkText: {
    fontSize: 14,
    color: '#999',
  },
  tipContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 16,
    marginHorizontal: 16,
  },
  tipDot: {
    width: 6,
    height: 6,
    backgroundColor: '#000',
    transform: [{ rotate: '45deg' }],
    marginRight: 8,
    marginTop: 6,
  },
  tipText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  bottomContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  confirmButton: {
    backgroundColor: '#21C161',
    borderRadius: 24,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default OrderPaymentDetail;
