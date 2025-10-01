import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar, Platform, Image, Alert, ScrollView, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useWallet } from '@/contexts/WalletContext';
import { fetchVerificationStatus, VerificationStatus } from '@/utils/ctoc';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MerchantApplicationScreen = () => {
  const router = useRouter();
  const { currentAddress } = useWallet();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  // 条件完成状态
  const [completionStatus, setCompletionStatus] = useState({
    identityVerification: false, // 上传身份认证
    holdLife: false,             // 持有10,000个Life
    holdNFT: true                // 持有创世NFT (默认已完成)
  });

  useEffect(() => {
    // 隐藏浏览器地址栏和导航栏（仅在Web环境中执行）
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined') {
      const style = document.createElement('style');
      try {
        style.textContent = `
          /* 隐藏Expo开发工具和导航栏 */
          [data-expo-dev-tools-bar],
          [data-expo-dev-tools],
          [class*="expo-dev"],
          [class*="DevTools"],
          [id*="expo"],
          [data-testid*="expo"],
          header[role="banner"],
          nav[role="navigation"] {
            display: none !important;
            visibility: hidden !important;
            height: 0 !important;
            overflow: hidden !important;
          }

          /* 强制全屏 */
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            height: 100vh !important;
            overflow-x: hidden !important;
          }

          /* 隐藏顶部区域 */
          body > div:first-child {
            margin-top: -60px !important;
            padding-top: 0 !important;
          }
        `;

        if (document.head) {
          document.head.appendChild(style);
        }

        return () => {
          try {
            if (document.head && document.head.contains(style)) {
              document.head.removeChild(style);
            }
          } catch (e) {
            console.log('Cleanup error:', e);
          }
        };
      } catch (error) {
        console.log('Style injection error:', error);
        return () => {};
      }
    } else {
      // 非Web环境，返回空的清理函数
      return () => {};
    }
  }, []);

  const handleGoBack = () => {
    router.back();
  };



  const [canApply, setCanApply] = useState(false);
  const [statusDetail, setStatusDetail] = useState<VerificationStatus | null>(null);

  const loadStatus = async () => {
    try {
      const data = await fetchVerificationStatus(currentAddress);
      setStatusDetail(data);
      setCompletionStatus({
        identityVerification: !!data.identity_info?.uploaded,
        holdLife: !!data.balance_check?.sufficient,
        holdNFT: !!data.nft_check?.owned,
      });
      setCanApply(!!data.can_apply);
    } catch (e: any) {
      console.warn('加载认证状态失败:', e?.message || e);
      Alert.alert('提示', '无法获取认证状态，请稍后重试');
    }
  };

  useEffect(() => {
    loadStatus();
  }, [currentAddress]);

  const handleApply = () => {
    if (!canApply) return;
    // TODO: 提交申请逻辑（占位）
    Alert.alert('已提交', '您的申请已提交，请等待审核');
  };

  const BackArrowIcon = () => (
    <Svg width="28" height="30" viewBox="0 0 23 24" fill="none">
      <Path
        d="M13.2309 19.803L5.24253 12.3146C5.23203 12.3041 5.2208 12.2938 5.2103 12.2823C5.20672 12.2793 5.20361 12.2762 5.20054 12.2726C5.19858 12.2708 5.19701 12.2689 5.19566 12.2667C5.10429 12.1687 5.0411 12.0472 5.01306 11.9162C5.01005 11.9054 5.00818 11.8951 5.0072 11.8839C5.00663 11.8823 5.00663 11.8797 5.0072 11.8781C5.0072 11.8681 5.0043 11.8588 5.0033 11.8488C5.00279 11.8458 5.00279 11.843 5.0033 11.84L5.00037 11.8136V11.8009C4.99988 11.7938 4.99988 11.7866 5.00037 11.7795V11.7443C4.9999 11.7371 4.9999 11.73 5.00037 11.7228V11.7101L5.0033 11.6847C5.00279 11.6814 5.00279 11.6783 5.0033 11.675C5.0033 11.665 5.0032 11.6557 5.0072 11.6457C5.00673 11.6441 5.00673 11.6424 5.0072 11.6408C5.00826 11.63 5.01013 11.619 5.01306 11.6086V11.6056C5.04145 11.474 5.10456 11.3523 5.19566 11.2531C5.19566 11.2531 5.19854 11.2502 5.20054 11.2492L5.21616 11.2336L5.23081 11.219L13.2299 3.7198C13.301 3.64868 13.3857 3.59251 13.4789 3.55478C13.5721 3.51706 13.6713 3.49845 13.7719 3.5001C13.8724 3.50176 13.9719 3.52377 14.0638 3.56455C14.1558 3.60532 14.2382 3.66396 14.307 3.73738C14.3757 3.8108 14.4295 3.89781 14.4642 3.99223C14.4988 4.08666 14.5141 4.18668 14.5091 4.28712C14.5041 4.38757 14.4787 4.4866 14.4349 4.57713C14.3911 4.66767 14.3299 4.74815 14.2542 4.81441L6.83903 11.7638L14.2542 18.7123C14.3299 18.7785 14.3911 18.86 14.4349 18.9505C14.4787 19.0411 14.5041 19.1391 14.5091 19.2396C14.5141 19.34 14.4988 19.441 14.4642 19.5354C14.4295 19.6299 14.3757 19.7159 14.307 19.7893C14.2382 19.8627 14.1558 19.9214 14.0638 19.9621C13.9719 20.0029 13.8724 20.0249 13.7719 20.0266C13.6713 20.0282 13.5721 20.0096 13.4789 19.9719C13.3857 19.9342 13.301 19.878 13.2299 19.8069L13.2309 19.803Z"
        fill="#0A130F"
      />
    </Svg>
  );

  const ShieldIcon = () => (
    <Svg width="69" height="78" viewBox="0 0 69 78" fill="none">
      <Path d="M8.03726 56.0444C15.5127 70.0954 34.6714 74.5453 43.6655 77.5645C50.5546 72.4696 60.9609 64.162 66.5945 54.0081C70.193 47.5222 67.733 38.1894 66.5945 33.3245C63.1499 18.6059 62.4328 12.7873 60.9018 9.76808C53.0942 10.221 39.2555 5.70402 32.7491 2.87354C28.6157 8.30806 10.3336 10.5679 2.29636 12.4549L0 18.1159C1.14818 22.6447 2.13039 28.8208 3.44454 36.231C4.6884 43.2448 5.47262 51.2238 8.03726 56.0444Z" fill="url(#paint0_linear_679_844)"/>
      <Path d="M13.2142 56.88C22.407 68.9455 38.6857 71.6267 47.687 74.6909C52.8579 70.6691 60.9015 65.4982 66.647 58.0291C70.2483 51.4464 68.9355 38.2612 67.7961 33.3237C64.3488 18.3855 62.4336 11.1079 60.9015 8.04364C53.0877 8.50328 38.1112 2.87273 31.5997 0C27.463 5.51564 10.3415 10.7249 2.29785 12.64L3.44694 18.96C4.59603 23.5564 5.57902 29.2502 6.89422 36.7709C8.13907 43.8894 9.86879 52.4891 13.2142 56.88Z" fill="url(#paint1_linear_679_844)"/>
      <Path d="M17.7856 50.9143C23.3534 60.0394 37.7225 65.3624 44.7678 67.7958C50.1643 63.6895 59.2424 59.098 63.6554 50.9143C66.4743 45.6869 65.4467 36.1288 64.5548 32.2078C61.8566 20.3451 60.3576 14.5658 59.1584 12.1325C53.0424 12.4975 41.3201 8.02616 36.2235 5.74487C32.9856 10.1249 19.5844 14.2617 13.2886 15.7825L11.4897 20.3451C12.3892 23.9951 13.1586 28.9729 14.188 34.9453C15.1623 40.5982 15.5114 47.1871 17.7856 50.9143Z" fill="url(#paint2_linear_679_844)"/>
      <Path d="M24.1289 33.8974L38.4925 43.6647L53.4307 24.1301" stroke="url(#paint3_linear_679_844)" strokeWidth="4" strokeLinecap="round"/>
      <Path d="M24.1289 32.7482L38.4925 42.5155L53.4307 22.981" stroke="url(#paint4_linear_679_844)" strokeWidth="4" strokeLinecap="round"/>
      <Defs>
        <LinearGradient id="paint0_linear_679_844" x1="2.29818" y1="17.8117" x2="42.5164" y2="76.9899" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#8AEFB2"/>
          <Stop offset="1" stopColor="#C8FEE0"/>
        </LinearGradient>
        <LinearGradient id="paint1_linear_679_844" x1="26.4288" y1="4.59637" x2="45.9633" y2="74.6909" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#A2F9C4"/>
          <Stop offset="1" stopColor="#E5FFF3"/>
        </LinearGradient>
        <LinearGradient id="paint2_linear_679_844" x1="29.3007" y1="12.0649" x2="49.9843" y2="63.774" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#9EF5BE"/>
          <Stop offset="1" stopColor="#D0FFE4"/>
        </LinearGradient>
        <LinearGradient id="paint3_linear_679_844" x1="25.278" y1="34.472" x2="38.7798" y2="43.6647" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#87EFB2"/>
          <Stop offset="1" stopColor="#B5FAD0"/>
        </LinearGradient>
        <LinearGradient id="paint4_linear_679_844" x1="52.2816" y1="40.7919" x2="24.1289" y2="31.0246" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#B8FDD1"/>
          <Stop offset="0.788462" stopColor="#E6FEEF"/>
          <Stop offset="1" stopColor="white"/>
        </LinearGradient>
      </Defs>
    </Svg>
  );


  // 完成状态的绿色对勾图标
  const CompletedIcon = () => (
    <Svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <Path d="M10 0C4.47273 0 0 4.47273 0 10C0 15.5273 4.47273 20 10 20C15.5273 20 20 15.5273 20 10C20 4.47273 15.5273 0 10 0ZM15.0909 8.30909L9.63636 13.7636C9.52727 13.8727 9.38182 13.9455 9.21818 13.9455C9.01818 13.9818 8.81818 13.9273 8.67273 13.7818L5.23636 10.3273C5.18018 10.2712 5.13561 10.2046 5.10519 10.1313C5.07478 10.058 5.05912 9.97937 5.05912 9.9C5.05912 9.82063 5.07478 9.74203 5.10519 9.66871C5.13561 9.5954 5.18018 9.5288 5.23636 9.47273L5.52727 9.18182C5.76364 8.94545 6.14545 8.94545 6.38182 9.18182L9.14545 11.9455L13.9273 7.16364C14.1636 6.92727 14.5455 6.92727 14.7818 7.16364L15.0909 7.45455C15.3273 7.69091 15.3273 8.07273 15.0909 8.30909Z" fill="#0A130F"/>
    </Svg>
  );

  // 未完成状态的灰色对勾图标
  const PendingIcon = () => (
    <Svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <Path d="M10 0C4.47273 0 0 4.47273 0 10C0 15.5273 4.47273 20 10 20C15.5273 20 20 15.5273 20 10C20 4.47273 15.5273 0 10 0ZM15.0909 8.30909L9.63636 13.7636C9.52727 13.8727 9.38182 13.9455 9.21818 13.9455C9.01818 13.9818 8.81818 13.9273 8.67273 13.7818L5.23636 10.3273C5.18018 10.2712 5.13561 10.2046 5.10519 10.1313C5.07478 10.058 5.05912 9.97937 5.05912 9.9C5.05912 9.82063 5.07478 9.74203 5.10519 9.66871C5.13561 9.5954 5.18018 9.5288 5.23636 9.47273L5.52727 9.18182C5.76364 8.94545 6.14545 8.94545 6.38182 9.18182L9.14545 11.9455L13.9273 7.16364C14.1636 6.92727 14.5455 6.92727 14.7818 7.16364L15.0909 7.45455C15.3273 7.69091 15.3273 8.07273 15.0909 8.30909Z" fill="#D9D9D9"/>
    </Svg>
  );

  return (
    <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

        {/* 背景图片 */}
        <View style={[styles.backgroundContainer, { height: Math.min(260, Math.max(160, height * 0.24)) }]}>
          <Image
            source={require('../assets/images/Rectangle 5260.png')}
            style={styles.backgroundImage}
            resizeMode="cover"
          />
        </View>

      {/* 头部返回按钮 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
          <BackArrowIcon />
        </TouchableOpacity>
      </View>

      {/* 主要内容 */}
      <ScrollView style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.contentContainer, { paddingBottom: (insets?.bottom || 0) + 100 }]}
      >
        {/* 盾牌图标 */}
        <View style={styles.iconContainer}>
          <ShieldIcon />
        </View>

        {/* 标题 */}
        <Text style={styles.title}>如何成为认证商家</Text>

        {/* 步骤列表 */}
        <View style={[styles.stepsList, { maxWidth: Math.min(640, width - 40) }]}> 
          {/* 步骤1 */}
          <View style={styles.stepItem}>
            {completionStatus.identityVerification ? <CompletedIcon /> : <PendingIcon />}
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>上传身份认证</Text>
              <Text style={styles.stepSubtitle}>
                {completionStatus.identityVerification ? '已上传身份信息' : '未上传身份信息'}
              </Text>
              {completionStatus.identityVerification ? (
                <TouchableOpacity onPress={() => router.push('/identity-verification')}>
                  <Text style={styles.stepAction}>修改身份信息 ›</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity onPress={() => router.push('/identity-verification')}>
                  <Text style={styles.stepAction}>去认证 ›</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* 步骤2 */}
          <View style={styles.stepItem}>
            {completionStatus.holdLife ? <CompletedIcon /> : <PendingIcon />}
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>持有 10,000个Life</Text>
              <Text style={styles.stepSubtitle}>
                {completionStatus.holdLife
                  ? `余额充足 (${statusDetail?.balance_check?.current_balance ?? '--'} LIF)`
                  : `余额不足 (当前${statusDetail?.balance_check?.current_balance ?? '--'}, 需要${statusDetail?.balance_check?.required_balance ?? '--'})`}
              </Text>
              {/* <TouchableOpacity onPress={() => router.push('/(tabs)/index')}>
                <Text style={styles.stepAction}>资金账户充值 ›</Text>
              </TouchableOpacity> */}
            </View>
          </View>

          {/* 步骤3 */}
          <View style={styles.stepItem}>
            {completionStatus.holdNFT ? <CompletedIcon /> : <PendingIcon />}
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>持有创世NFT</Text>
              <Text style={styles.stepSubtitle}>
                {completionStatus.holdNFT ? '已持有指定NFT' : '未持有指定NFT'}
              </Text>
              {completionStatus.holdNFT ? null : (
                <TouchableOpacity onPress={() => router.push('/nft-detail')}>
                  <Text style={styles.stepAction}>去购买 ›</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* 底部按钮 */}
      <View style={[styles.bottomContainer, { paddingBottom: 20 + (insets?.bottom || 0) }]}>
        <View style={[styles.bottomInner, { maxWidth: Math.min(640, width - 40) }]}>
        <TouchableOpacity
          style={[styles.applyButton, !canApply && styles.applyButtonDisabled]}
          onPress={handleApply}
          disabled={!canApply}
        >
          <Text style={styles.applyButtonText}>立即申请</Text>
        </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 20,
    zIndex: 1,
  },
  backButton: {
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 140, // 预留空间避免被底部按钮遮挡
    zIndex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#0a130f',
    marginBottom: 24,
    textAlign: 'center',
  },
  stepsList: {
    width: '100%',
    paddingHorizontal: 10,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: '#ffffff',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  stepContent: {
    flex: 1,
    marginLeft: 15,
  },
  stepTitle: {
    fontSize: 16,
    color: '#0a130f',
    fontWeight: '500',
    marginBottom: 5,
  },
  stepAction: {
    fontSize: 14,
    color: '#22c55e',
    fontWeight: '500',
  },
  stepSubtitle: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 6,
  },
  stepCompleted: {
    fontSize: 14,
    color: '#666666',
  },
  bottomContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#eaeaea',
  },
  bottomInner: {
    width: '100%',
    alignSelf: 'center',
  },
  applyButton: {
    backgroundColor: '#000000',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 6,
  },
  applyButtonDisabled: {
    backgroundColor: '#C9C9C9',
  },
  applyButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  backgroundContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 200,
    zIndex: 0,
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
});

export default MerchantApplicationScreen;


