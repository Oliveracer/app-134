import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet, SafeAreaView, StatusBar, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useWallet } from '@/contexts/WalletContext';
import { fetchVerificationStatus } from '@/utils/ctoc';

const PublishAdScreen = () => {
  const router = useRouter();
  const { currentAddress } = useWallet();
  const [adType, setAdType] = useState<'buy' | 'sell'>('sell');
  const [price, setPrice] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('支付宝');
  const [timeLimit, setTimeLimit] = useState('15');
  const [remarks, setRemarks] = useState('');

  const handleGoBack = () => {
    router.back();
  };

  // 进入页面时校验是否具备发布权限
  useEffect(() => {
    const checkPermission = async () => {
      try {
        const data = await fetchVerificationStatus(currentAddress);
        if (data.team_leader_status.is_leader) {
          return; // 允许发布
        }
        if (data.team_leader_status.application_status === 'pending') {
          Alert.alert('提示', '请耐心等待审核', [
            { text: '知道了', onPress: () => router.back() }
          ]);
          return;
        }
        Alert.alert('需要认证', '请先认证成为商家，是否前往认证页面？', [
          { text: '取消', style: 'cancel', onPress: () => router.back() },
          { text: '去认证', onPress: () => router.replace('/merchant-application') },
        ]);
      } catch (e: any) {
        console.warn('检查身份状态失败:', e?.message || e);
        Alert.alert('提示', '无法检查身份状态，请稍后重试', [
          { text: '确定', onPress: () => router.back() }
        ]);
      }
    };
    checkPermission();
  }, [currentAddress]);

  const handlePublish = () => {
    if (!price || !minAmount || !maxAmount) {
      Alert.alert('提示', '请填写完整的广告信息');
      return;
    }
    
    // 这里处理发布广告的逻辑
    Alert.alert('成功', '广告发布成功！', [
      { text: '确定', onPress: () => router.back() }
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

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      
      {/* 头部区域 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
          <BackArrowIcon />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>发布广告</Text>
        <TouchableOpacity style={styles.publishButton} onPress={handlePublish}>
          <Text style={styles.publishButtonText}>发布</Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* 广告类型选择 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>广告类型</Text>
          <View style={styles.typeContainer}>
            <TouchableOpacity 
              style={[styles.typeButton, adType === 'sell' && styles.activeTypeButton]}
              onPress={() => setAdType('sell')}
            >
              <Text style={[styles.typeButtonText, adType === 'sell' && styles.activeTypeButtonText]}>出售</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.typeButton, adType === 'buy' && styles.activeTypeButton]}
              onPress={() => setAdType('buy')}
            >
              <Text style={[styles.typeButtonText, adType === 'buy' && styles.activeTypeButtonText]}>购买</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 价格设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>单价 (CNY/USDT)</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={price}
              onChangeText={setPrice}
              placeholder="请输入单价"
              keyboardType="numeric"
            />
          </View>
        </View>

        {/* 交易限额 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>交易限额</Text>
          <View style={styles.amountContainer}>
            <View style={styles.amountInputContainer}>
              <Text style={styles.amountLabel}>最小金额</Text>
              <TextInput
                style={styles.amountInput}
                value={minAmount}
                onChangeText={setMinAmount}
                placeholder="0"
                keyboardType="numeric"
              />
              <Text style={styles.amountUnit}>CNY</Text>
            </View>
            <Text style={styles.amountSeparator}>-</Text>
            <View style={styles.amountInputContainer}>
              <Text style={styles.amountLabel}>最大金额</Text>
              <TextInput
                style={styles.amountInput}
                value={maxAmount}
                onChangeText={setMaxAmount}
                placeholder="0"
                keyboardType="numeric"
              />
              <Text style={styles.amountUnit}>CNY</Text>
            </View>
          </View>
        </View>

        {/* 支付方式 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>支付方式</Text>
          <TouchableOpacity style={styles.paymentSelector}>
            <Text style={styles.paymentText}>{paymentMethod}</Text>
            <Ionicons name="chevron-down" size={20} color="#666" />
          </TouchableOpacity>
        </View>

        {/* 付款时限 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>付款时限</Text>
          <View style={styles.timeLimitContainer}>
            {['15', '30', '45', '60'].map((time) => (
              <TouchableOpacity
                key={time}
                style={[styles.timeLimitButton, timeLimit === time && styles.activeTimeLimitButton]}
                onPress={() => setTimeLimit(time)}
              >
                <Text style={[styles.timeLimitText, timeLimit === time && styles.activeTimeLimitText]}>
                  {time}分钟
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 备注 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>备注 (可选)</Text>
          <TextInput
            style={styles.remarksInput}
            value={remarks}
            onChangeText={setRemarks}
            placeholder="请输入备注信息"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
      </ScrollView>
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 0.5,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0a130f',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 16,
  },
  publishButton: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  publishButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0a130f',
    marginBottom: 12,
  },
  typeContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 8,
    overflow: 'hidden',
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  activeTypeButton: {
    backgroundColor: '#22c55e',
  },
  typeButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  activeTypeButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  inputContainer: {
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
  },
  input: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#0a130f',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  amountInputContainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  amountLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  amountInput: {
    fontSize: 16,
    color: '#0a130f',
    paddingVertical: 4,
  },
  amountUnit: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  amountSeparator: {
    fontSize: 16,
    color: '#666',
    marginHorizontal: 12,
  },
  paymentSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  paymentText: {
    fontSize: 16,
    color: '#0a130f',
  },
  timeLimitContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeLimitButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
  },
  activeTimeLimitButton: {
    backgroundColor: '#22c55e',
    borderColor: '#22c55e',
  },
  timeLimitText: {
    fontSize: 14,
    color: '#666',
  },
  activeTimeLimitText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  remarksInput: {
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#0a130f',
    minHeight: 100,
  },
});

export default PublishAdScreen;
