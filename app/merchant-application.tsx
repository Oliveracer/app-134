import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Alert,
  ActivityIndicator,
  ImageBackground,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Svg, Path, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWallet } from '@/contexts/WalletContext';
import {
  fetchVerificationStatus,
  VerificationStatus,
  ApiError,
} from '@/utils/ctoc';
import {
  scaleFontSize,
  scaleSpacing,
  scaleWidth,
  scaleHeight,
} from '@/utils/responsiveLayout';

const MerchantApplicationScreen = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentAddress } = useWallet();

  const [loading, setLoading] = useState(true);
  const [verificationData, setVerificationData] = useState<VerificationStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 加载认证状态
  const loadVerificationStatus = useCallback(async (showLoading = true) => {
    if (!currentAddress) {
      setError('请先连接钱包');
      setLoading(false);
      return;
    }

    try {
      if (showLoading) {
        setLoading(true);
      }
      setError(null);

      const data = await fetchVerificationStatus(currentAddress);
      setVerificationData(data);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '加载失败，请稍后重试';
      setError(message);
      console.error('Failed to load verification status:', err);
    } finally {
      setLoading(false);
    }
  }, [currentAddress]);

  // 初始加载
  useEffect(() => {
    loadVerificationStatus();
  }, [loadVerificationStatus]);

  // 处理返回
  const handleGoBack = () => {
    router.back();
  };

  // 处理身份信息上传按钮点击
  const handleIdentityInfoPress = () => {
    router.push('/identity-verification');
  };

  // 处理余额充值按钮点击
  const handleBalancePress = () => {
    if (!verificationData?.balance_check?.sufficient) {
      Alert.alert(
        '提示',
        `当前余额不足，需要至少 ${verificationData?.balance_check?.required_balance || '10000'} LIF`,
        [{ text: '确定' }]
      );
    }
  };

  // 处理NFT购买按钮点击
  const handleNftPress = () => {
    if (!verificationData?.nft_check?.owned) {
      Alert.alert('提示', '请前往NFT市场购买指定NFT', [
        { text: '取消', style: 'cancel' },
        { text: '前往', onPress: () => router.push('/(tabs)/nft') },
      ]);
    }
  };

  // 处理提交申请按钮点击
  const handleSubmitApplication = () => {
    if (!verificationData?.can_apply) {
      Alert.alert('提示', '请先完成所有认证条件');
      return;
    }

    const { team_leader_status } = verificationData;

    if (team_leader_status.is_leader) {
      Alert.alert('提示', '您已经是商家，可以直接发布广告');
      return;
    }

    if (team_leader_status.application_status === 'pending') {
      Alert.alert('提示', '您的申请正在审核中，请耐心等待');
      return;
    }

    if (team_leader_status.application_status === 'rejected') {
      const remark = team_leader_status.last_application?.review_remark;
      Alert.alert(
        '申请被拒绝',
        remark ? `拒绝原因：${remark}\n\n您可以修改信息后重新申请。` : '您的上次申请被拒绝，您可以修改信息后重新申请。',
        [{ text: '确定' }]
      );
      return;
    }

    Alert.alert('提示', '提交申请功能开发中');
  };

  const BackArrowIcon = () => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 18L9 12L15 6"
        stroke="#0A130F"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );

  const ShieldIcon = () => (
    <Svg width="69" height="78" viewBox="0 0 69 78" fill="none">
      <Defs>
        <SvgLinearGradient id="paint0_linear" x1="2.29818" y1="17.8117" x2="42.5164" y2="76.9899" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#8AEFB2" />
          <Stop offset="1" stopColor="#C8FEE0" />
        </SvgLinearGradient>
        <SvgLinearGradient id="paint1_linear" x1="26.4288" y1="4.59637" x2="45.9633" y2="74.6909" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#A2F9C4" />
          <Stop offset="1" stopColor="#E5FFF3" />
        </SvgLinearGradient>
        <SvgLinearGradient id="paint2_linear" x1="29.3007" y1="12.0649" x2="49.9843" y2="63.774" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#9EF5BE" />
          <Stop offset="1" stopColor="#D0FFE4" />
        </SvgLinearGradient>
        <SvgLinearGradient id="paint3_linear" x1="25.278" y1="34.472" x2="38.7798" y2="43.6647" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#87EFB2" />
          <Stop offset="1" stopColor="#B5FAD0" />
        </SvgLinearGradient>
        <SvgLinearGradient id="paint4_linear" x1="52.2816" y1="40.7919" x2="24.1289" y2="31.0246" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#B8FDD1" />
          <Stop offset="0.788462" stopColor="#E6FEEF" />
          <Stop offset="1" stopColor="white" />
        </SvgLinearGradient>
      </Defs>
      <Path
        d="M8.03726 56.0444C15.5127 70.0954 34.6714 74.5453 43.6655 77.5645C50.5546 72.4696 60.9609 64.162 66.5945 54.0081C70.193 47.5222 67.733 38.1894 66.5945 33.3245C63.1499 18.6059 62.4328 12.7873 60.9018 9.76808C53.0942 10.221 39.2555 5.70402 32.7491 2.87354C28.6157 8.30806 10.3336 10.5679 2.29636 12.4549L0 18.1159C1.14818 22.6447 2.13039 28.8208 3.44454 36.231C4.6884 43.2448 5.47262 51.2238 8.03726 56.0444Z"
        fill="url(#paint0_linear)"
      />
      <Path
        d="M13.2142 56.88C22.407 68.9455 38.6857 71.6267 47.687 74.6909C52.8579 70.6691 60.9015 65.4982 66.647 58.0291C70.2483 51.4464 68.9355 38.2612 67.7961 33.3237C64.3488 18.3855 62.4336 11.1079 60.9015 8.04364C53.0877 8.50328 38.1112 2.87273 31.5997 0C27.463 5.51564 10.3415 10.7249 2.29785 12.64L3.44694 18.96C4.59603 23.5564 5.57902 29.2502 6.89422 36.7709C8.13907 43.8894 9.86879 52.4891 13.2142 56.88Z"
        fill="url(#paint1_linear)"
      />
      <Path
        d="M17.7856 50.9143C23.3534 60.0394 37.7225 65.3624 44.7678 67.7958C50.1643 63.6895 59.2424 59.098 63.6554 50.9143C66.4743 45.6869 65.4467 36.1288 64.5548 32.2078C61.8566 20.3451 60.3576 14.5658 59.1584 12.1325C53.0424 12.4975 41.3201 8.02616 36.2235 5.74487C32.9856 10.1249 19.5844 14.2617 13.2886 15.7825L11.4897 20.3451C12.3892 23.9951 13.1586 28.9729 14.188 34.9453C15.1623 40.5982 15.5114 47.1871 17.7856 50.9143Z"
        fill="url(#paint2_linear)"
      />
      <Path
        d="M24.1289 33.8974L38.4925 43.6647L53.4307 24.1301"
        stroke="url(#paint3_linear)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <Path
        d="M24.1289 32.7482L38.4925 42.5155L53.4307 22.981"
        stroke="url(#paint4_linear)"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </Svg>
  );

  const CheckCircleIcon = ({ completed }: { completed: boolean }) => (
    <Svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <Path
        d="M10 0C4.47273 0 0 4.47273 0 10C0 15.5273 4.47273 20 10 20C15.5273 20 20 15.5273 20 10C20 4.47273 15.5273 0 10 0ZM15.0909 8.30909L9.63636 13.7636C9.52727 13.8727 9.38182 13.9455 9.21818 13.9455C9.01818 13.9818 8.81818 13.9273 8.67273 13.7818L5.23636 10.3273C5.18018 10.2712 5.13561 10.2046 5.10519 10.1313C5.07478 10.058 5.05912 9.97937 5.05912 9.9C5.05912 9.82063 5.07478 9.74203 5.10519 9.66871C5.13561 9.5954 5.18018 9.5288 5.23636 9.47273L5.52727 9.18182C5.76364 8.94545 6.14545 8.94545 6.38182 9.18182L9.14545 11.9455L13.9273 7.16364C14.1636 6.92727 14.5455 6.92727 14.7818 7.16364L15.0909 7.45455C15.3273 7.69091 15.3273 8.07273 15.0909 8.30909Z"
        fill={completed ? '#0A130F' : '#D9D9D9'}
      />
    </Svg>
  );

  // 渲染步骤项
  const renderStepItem = (
    title: string,
    subtitle: string,
    completed: boolean,
    onPress?: () => void
  ) => (
    <TouchableOpacity
      style={styles.stepItem}
      onPress={onPress}
      disabled={!onPress || loading}
      activeOpacity={0.7}
    >
      <View style={styles.stepHeader}>
        <CheckCircleIcon completed={completed} />
        <Text style={styles.stepTitle}>{title}</Text>
      </View>
      <View style={styles.stepAction}>
        <Text style={styles.stepSubtitle}>{subtitle}</Text>
      </View>
    </TouchableOpacity>
  );

  // 渲染加载状态
  if (loading) {
    return (
      <View style={styles.container}>
        <ImageBackground
          source={require('../assets/images/Rectangle 5260.png')}
          style={styles.backgroundImage}
          resizeMode="cover"
        />
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#22C55E" />
            <Text style={styles.loadingText}>加载中...</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // 渲染错误状态
  if (error) {
    return (
      <View style={styles.container}>
        <ImageBackground
          source={require('../assets/images/Rectangle 5260.png')}
          style={styles.backgroundImage}
          resizeMode="cover"
        />
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
              <BackArrowIcon />
            </TouchableOpacity>
          </View>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={() => loadVerificationStatus()}>
              <Text style={styles.retryButtonText}>重试</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // 主内容
  const identityInfo = verificationData?.identity_info;
  const balanceCheck = verificationData?.balance_check;
  const nftCheck = verificationData?.nft_check;
  const canApply = verificationData?.can_apply || false;
  const teamLeaderStatus = verificationData?.team_leader_status;

  const identityCompleted = identityInfo?.uploaded || false;
  const balanceCompleted = balanceCheck?.sufficient || false;
  const nftCompleted = nftCheck?.owned || false;

  return (
    <View style={styles.container}>
      {/* 背景图片 */}
      <ImageBackground
        source={require('../assets/images/Rectangle 5260.png')}
        style={styles.backgroundImage}
        resizeMode="cover"
      />

      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

        {/* 头部返回按钮 */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
            <BackArrowIcon />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.contentContainer,
            { paddingBottom: (insets?.bottom || 0) + 100 },
          ]}
        >
          {/* 盾牌图标 */}
          <View style={styles.shieldContainer}>
            <ShieldIcon />
          </View>

          {/* 标题 */}
          <Text style={styles.pageTitle}>如何成为认证商家</Text>

          {/* 步骤列表 */}
          <View style={styles.stepsContainer}>
            {renderStepItem(
              '上传身份凭证',
              identityCompleted ? '已完成' : '去认证 >',
              identityCompleted,
              !identityCompleted ? handleIdentityInfoPress : undefined
            )}

            {renderStepItem(
              `持有 ${balanceCheck?.required_balance || '10,000'}个Life`,
              balanceCompleted ? '已完成' : '资金账户充值 >',
              balanceCompleted,
              !balanceCompleted ? handleBalancePress : undefined
            )}

            {renderStepItem(
              '持有创世NFT',
              nftCompleted ? '已完成' : '去购买 >',
              nftCompleted,
              !nftCompleted ? handleNftPress : undefined
            )}
          </View>
        </ScrollView>

        {/* 底部提交按钮 */}
        <View style={[styles.bottomContainer, { paddingBottom: 16 + (insets?.bottom || 0) }]}>
          <TouchableOpacity
            style={[
              styles.submitButton,
              (!canApply || teamLeaderStatus?.is_leader) && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmitApplication}
            disabled={!canApply || teamLeaderStatus?.is_leader}
          >
            <Text style={styles.submitButtonText}>
              {teamLeaderStatus?.is_leader
                ? '已认证'
                : teamLeaderStatus?.application_status === 'pending'
                ? '审核中'
                : '立即申请'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: scaleHeight(250),
    width: '100%',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: scaleSpacing(16),
    paddingTop: scaleSpacing(8),
    paddingBottom: scaleSpacing(8),
    zIndex: 10,
  },
  backButton: {
    width: scaleWidth(44),
    height: scaleWidth(44),
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: scaleSpacing(-10),
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: scaleSpacing(16),
  },
  shieldContainer: {
    alignItems: 'center',
    marginTop: scaleSpacing(20),
    marginBottom: scaleSpacing(24),
  },
  pageTitle: {
    fontSize: scaleFontSize(20),
    fontWeight: '700',
    color: '#0A130F',
    textAlign: 'center',
    marginBottom: scaleSpacing(32),
  },
  stepsContainer: {
    gap: scaleSpacing(12),
  },
  stepItem: {
    backgroundColor: '#F5F5F5',
    borderRadius: scaleSpacing(12),
    padding: scaleSpacing(16),
    gap: scaleSpacing(12),
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepTitle: {
    fontSize: scaleFontSize(15),
    fontWeight: '500',
    color: '#0A130F',
    marginLeft: scaleSpacing(12),
  },
  stepAction: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: scaleSpacing(32),
  },
  stepSubtitle: {
    fontSize: scaleFontSize(14),
    fontWeight: '400',
    color: '#22C55E',
    alignSelf: 'flex-start',
  },
  bottomContainer: {
    paddingHorizontal: scaleSpacing(16),
    paddingTop: scaleSpacing(12),
    backgroundColor: 'transparent',
  },
  submitButton: {
    backgroundColor: '#0A130F',
    borderRadius: scaleSpacing(25),
    paddingVertical: scaleSpacing(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  submitButtonText: {
    fontSize: scaleFontSize(16),
    fontWeight: '600',
    color: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: scaleSpacing(12),
    fontSize: scaleFontSize(14),
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scaleSpacing(40),
  },
  errorText: {
    fontSize: scaleFontSize(14),
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: scaleSpacing(20),
  },
  retryButton: {
    backgroundColor: '#22C55E',
    paddingHorizontal: scaleSpacing(30),
    paddingVertical: scaleSpacing(12),
    borderRadius: scaleSpacing(20),
  },
  retryButtonText: {
    fontSize: scaleFontSize(14),
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default MerchantApplicationScreen;
