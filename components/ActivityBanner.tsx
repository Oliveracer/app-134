import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Modal,
  Animated,
  Platform,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Linking,
} from 'react-native';
import { Image } from 'expo-image';
import { ThemedText } from '@/components/ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';

import { Ionicons } from '@expo/vector-icons';
import { CustomButton } from '@/components/CustomButton';

import { KycForm } from '@/components/KycForm';
import WalletVerificationModal from '@/components/WalletVerificationModal';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Alert } from 'react-native';

const { width: screenWidth } = Dimensions.get('window');
const BANNER_WIDTH = screenWidth - 24; // 左右各留12px边距
const BANNER_HEIGHT = BANNER_WIDTH / 2.8; // 调整高度比例，让图片更合适
const CARD_SPACING = 0; // 移除卡片间距

interface BannerItem {
  id: string;
  image: string;
  title: string;
  description: string;
  link?: string;
  buttonText?: string;
}

interface ActivityBannerProps {
  banners: BannerItem[];
  autoPlayInterval?: number;
  currentWalletAddress?: string;
  walletName?: string;
  onOpenAccountsModal?: () => void;
}

export const ActivityBanner: React.FC<ActivityBannerProps> = ({
  banners,
  autoPlayInterval = 5000,
  currentWalletAddress = '',
  walletName = '我的钱包',
  onOpenAccountsModal
}) => {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const scrollViewRef = useRef<ScrollView>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedBanner, setSelectedBanner] = useState<BannerItem | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [showKycForm, setShowKycForm] = useState(false);
  const [showWalletVerification, setShowWalletVerification] = useState(false);
  const autoPlayTimer = useRef<NodeJS.Timeout | null>(null);

  // 计算初始滚动位置以确保第一个卡片居中
  const initialScrollX = useRef(0).current;

  // 动画
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.9)).current;

  // 自动轮播
  useEffect(() => {
    if (banners.length > 1 && autoPlayInterval > 0) {
      autoPlayTimer.current = setInterval(() => {
        const nextIndex = (activeIndex + 1) % banners.length;
        scrollToIndex(nextIndex);
      }, autoPlayInterval);

      return () => {
        if (autoPlayTimer.current) {
          clearInterval(autoPlayTimer.current);
        }
      };
    }
  }, [activeIndex, banners.length, autoPlayInterval]);

  const scrollToIndex = (index: number) => {
    if (scrollViewRef.current) {
      // 考虑边距的滚动计算
      const scrollX = index * (BANNER_WIDTH + 24); // BANNER_WIDTH + marginHorizontal * 2
      scrollViewRef.current.scrollTo({
        x: scrollX,
        animated: true,
      });
      setActiveIndex(index);
    }
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    // 考虑边距的索引计算
    const index = Math.round(contentOffsetX / (BANNER_WIDTH + 24));
    if (index !== activeIndex && index >= 0 && index < banners.length) {
      setActiveIndex(index);
    }
  };

  const handleBannerPress = (banner: BannerItem) => {
    // 如果是NFT轮播图，直接跳转到NFT页面
    if (banner.id === 'lif-genesis-nft') {
      router.push('/(tabs)/nft');
      return;
    }

    // 如果是生态文明文旅VIP轮播图，直接跳转到网页页面
    if (banner.id === 'eco-tourism-vip') {
      router.push('/eco-tourism');
      return;
    }

    setSelectedBanner(banner);
    setModalVisible(true);
    showModalAnimation();
    // 如果是KYC活动，默认显示文字介绍
    setShowKycForm(false);
    setShowWalletVerification(false);
  };

  // 处理KYC认证链接跳转
  const handleKycLinkPress = async () => {
    const kycUrl = 'https://lifechain.tech/#/kongtou'; // KYC认证链接
    try {
      const supported = await Linking.canOpenURL(kycUrl);
      if (supported) {
        await Linking.openURL(kycUrl);
        handleModalClose(); // 跳转后关闭弹框
      } else {
        console.error('无法打开链接:', kycUrl);
      }
    } catch (error) {
      console.error('打开链接失败:', error);
    }
  };

  // 复制钱包地址
  const handleCopyWalletAddress = async () => {
    if (currentWalletAddress) {
      try {
        await Clipboard.setStringAsync(currentWalletAddress);
        Alert.alert('复制成功', '钱包地址已复制到剪贴板');
      } catch (error) {
        console.error('复制失败:', error);
        Alert.alert('复制失败', '无法复制钱包地址');
      }
    } else {
      Alert.alert('提示', '钱包地址不可用');
    }
  };

  const showModalAnimation = () => {
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.spring(modalScale, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const hideModalAnimation = (callback: () => void) => {
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(modalScale, {
        toValue: 0.9,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(callback);
  };

  const handleModalClose = () => {
    hideModalAnimation(() => {
      setModalVisible(false);
      setSelectedBanner(null);
      setShowKycForm(false);
      setShowWalletVerification(false);
    });
  };

  const renderDots = () => {
    return (
      <View style={styles.dotsContainer}>
        {banners.map((_, index) => (
          <TouchableOpacity
            key={index}
            onPress={() => scrollToIndex(index)}
            style={styles.dotTouchable}
          >
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: index === activeIndex
                    ? '#1a1a1a'
                    : '#d1d5db',
                  width: index === activeIndex ? 20 : 8,
                },
              ]}
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  if (!banners || banners.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        decelerationRate="fast"
        snapToInterval={BANNER_WIDTH + 24}
        snapToAlignment="start"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingLeft: 0,
            paddingRight: 0,
          }
        ]}
      >
        {banners.map((banner, index) => {

          if (banner.id === 'backup-wallet') {
            // 第一张轮播图：备份钱包
            return (
              <TouchableOpacity
                key={banner.id}
                activeOpacity={0.9}
                onPress={() => handleBannerPress(banner)}
                style={styles.bannerCard}
              >
                <View style={styles.backupWalletCard}>
                  {/* 左侧文字和按钮 */}
                  <View style={styles.backupWalletContent}>
                    <ThemedText style={styles.backupWalletTitle}>
                      备份钱包，确保资产安全
                    </ThemedText>
                    <TouchableOpacity
                      style={styles.backupWalletButton}
                      onPress={() => {
                        if (onOpenAccountsModal) {
                          onOpenAccountsModal();
                        }
                      }}
                    >
                      <ThemedText style={styles.backupWalletButtonText}>
                        立即备份
                      </ThemedText>
                    </TouchableOpacity>
                  </View>

                  {/* 右侧图片 */}
                  <View style={styles.backupWalletImageContainer}>
                    <Image
                      source={require('../assets/img/safe1.png')}
                      style={styles.backupWalletImage}
                      contentFit="contain"
                    />
                  </View>
                </View>
              </TouchableOpacity>
            );
          } else if (banner.id === 'exclusive-benefits') {
            // 第二张轮播图：KYC认证
            return (
              <View
                key={banner.id}
                style={styles.bannerCard}
              >
                <LinearGradient
                  colors={['rgba(12, 12, 9, 1)', 'rgba(33, 68, 125, 1)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.kycCard}
                >
                  {/* 左侧文本内容 */}
                  <View style={styles.kycContent}>
                    <ThemedText style={styles.kycTitle}>专属福利来袭</ThemedText>
                    <ThemedText style={styles.kycSubtitle}>完成KYC认证, 100枚Lif代币直接领!</ThemedText>
                    <ThemedText style={styles.kycDescription}>仅限前80万用户, 先完成先得!</ThemedText>

                    {/* GO按钮 */}
                    <TouchableOpacity
                      style={styles.kycGoButton}
                      activeOpacity={0.8}
                      onPress={() => handleBannerPress(banner)}
                    >
                      <ThemedText style={styles.kycGoButtonText}>GO</ThemedText>
                    </TouchableOpacity>
                  </View>

                  {/* 右侧图片 */}
                  <View style={styles.kycImageContainer}>
                    <Image
                      source={require('../assets/img/lun2.png')}
                      style={styles.kycImage}
                      contentFit="cover"
                    />
                  </View>
                </LinearGradient>
              </View>
            );
          } else if (banner.id === 'lif-genesis-nft') {
            // 第三张轮播图：Lif 创世 NFT
            return (
              <TouchableOpacity
                key={banner.id}
                activeOpacity={0.9}
                onPress={() => handleBannerPress(banner)}
                style={styles.bannerCard}
              >
                <View style={styles.nftCard}>
                  {/* 背景图片 */}
                  <Image
                    source={require('../assets/img/6903.png')}
                    style={styles.nftBackgroundImage}
                    contentFit="cover"
                  />

                  {/* 左侧文字内容 */}
                  <View style={styles.nftContent}>
                    <ThemedText style={styles.nftTitle}>限量版 Lif 创世 NFT</ThemedText>
                    <ThemedText style={styles.nftDescription}>解锁平台特权身份,畅享智能健康与生态优先权</ThemedText>

                    {/* GO按钮 */}
                    <TouchableOpacity
                      style={styles.nftGoButton}
                      activeOpacity={0.8}
                      onPress={() => handleBannerPress(banner)}
                    >
                      <ThemedText style={styles.nftGoButtonText}>GO &gt;</ThemedText>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          } else if (banner.id === 'eco-tourism-vip') {
            // 第四张轮播图：生态文明文旅VIP
            return (
              <TouchableOpacity
                key={banner.id}
                activeOpacity={0.9}
                onPress={() => handleBannerPress(banner)}
                style={styles.bannerCard}
              >
                <View style={styles.ecoTourismCard}>
                  {/* 背景图片 */}
                  <Image
                    source={require('../assets/ice-snow.jpg')}
                    style={styles.ecoTourismBackgroundImage}
                    contentFit="cover"
                  />

                  {/* 居中文字 */}
                  <View style={styles.ecoTourismTextContainer}>
                    <ThemedText style={styles.ecoTourismTitle}>生态文明文旅 NFT</ThemedText>
                  </View>
                </View>
              </TouchableOpacity>
            );
          } else {
            // 默认轮播图
            return (
              <TouchableOpacity
                key={banner.id}
                activeOpacity={0.9}
                onPress={() => handleBannerPress(banner)}
                style={styles.bannerCard}
              >
                <Image
                  source={banner.image}
                  style={[
                    styles.bannerImage,
                    { backgroundColor: isDark ? '#2D3748' : '#f8f9fa' }
                  ]}
                  contentFit="cover"
                  transition={300}
                />
              </TouchableOpacity>
            );
          }
        })}
      </ScrollView>

      {/* 显示页面指示器 */}
      {banners.length > 1 && renderDots()}

      {/* 详情弹窗 */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="none"
        onRequestClose={handleModalClose}
      >
        <Animated.View
          style={[
            styles.modalOverlay,
            { opacity: modalOpacity }
          ]}
        >
          <Animated.View
            style={[
              styles.modalContent,
              {
                backgroundColor: isDark ? '#2D3748' : '#fff',
                transform: [{ scale: modalScale }],
                // 如果是KYC表单，使用更大的尺寸
                ...(showKycForm && selectedBanner?.id === 'kyc-airdrop' ? {
                  width: '95%',
                  maxWidth: 600,
                  maxHeight: '95%',
                  minHeight: 550,
                } : {}),
              },
            ]}
          >
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleModalClose}
            >
              <Ionicons name="close" size={24} color={isDark ? '#fff' : '#333'} />
            </TouchableOpacity>

            {selectedBanner && (
              showKycForm && selectedBanner.id === 'kyc-airdrop' ? (
                <View style={styles.kycFormContainer}>
                  <KycForm
                    onClose={() => {
                      handleModalClose();
                      setShowKycForm(false);
                    }}
                  />
                </View>
              ) : showWalletVerification && selectedBanner.id === 'kyc-airdrop' ? (
                <View style={styles.walletVerificationContainer}>
                  <WalletVerificationModal
                    visible={true}
                    onClose={() => {
                      setShowWalletVerification(false);
                      setShowKycForm(false);
                    }}
                    walletAddress={currentWalletAddress}
                    walletName={walletName}
                  />
                </View>
              ) : (
                <View style={styles.modalTextContent}>


                  {/* 专属福利弹框添加复制钱包地址按钮 */}
                  {selectedBanner.id === 'exclusive-benefits' && (
                    <View style={styles.copyAddressContainer}>
                      <ThemedText style={[styles.copyAddressHint, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                        请复制地址跳转链接领取福利
                      </ThemedText>
                      <CustomButton
                        title="复制钱包地址"
                        onPress={handleCopyWalletAddress}
                        variant="secondary"
                        backgroundColor={isDark ? '#4A5568' : '#F7FAFC'}
                        textColor={isDark ? '#fff' : '#333'}
                        style={styles.copyAddressButton}
                      />
                    </View>
                  )}

                  {selectedBanner.buttonText && (
                    <CustomButton
                      title={selectedBanner.buttonText}
                      onPress={() => {
                        if (selectedBanner.id === 'exclusive-benefits') {
                          // 对于专属福利活动，跳转到KYC认证链接
                          handleKycLinkPress();
                        } else if (selectedBanner.id === 'kyc-airdrop') {
                          // 对于KYC活动，显示钱包验证信息而不是KYC表单
                          setShowWalletVerification(true);
                        } else if (selectedBanner.id === 'nft-launch') {
                          // 对于NFT首发活动，跳转到NFT页面
                          handleModalClose();
                          // 添加小延迟确保模态框完全关闭后再跳转
                          setTimeout(() => {
                            try {
                              router.push('/(tabs)/nft');
                            } catch (error) {
                              console.error('Navigation failed:', error);
                              // 备用跳转方法
                              try {
                                router.replace('/(tabs)/nft');
                              } catch (fallbackError) {
                                console.error('Fallback navigation also failed:', fallbackError);
                              }
                            }
                          }, 100);
                        } else {
                          // 其他活动的处理
                        }
                      }}
                      variant="primary"
                      backgroundColor="#8b5cf6"
                      style={styles.modalButton}
                    />
                  )}
                </View>
              )
            )}
          </Animated.View>
        </Animated.View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: -10,
    marginBottom: 0,
  },
  scrollContent: {
    // paddingHorizontal will be set dynamically
  },
  bannerCard: {
    width: BANNER_WIDTH,
    height: BANNER_HEIGHT,
    marginHorizontal: 12, // 添加12px水平边距，让轮播图居中
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },

  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 0,
    marginTop: 0,
  },
  dotTouchable: {
    padding: 5,
  },
  dot: {
    height: 6,
    borderRadius: 3,
    marginHorizontal: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '92%',
    maxWidth: 500,
    borderRadius: 20,
    overflow: 'hidden',
    maxHeight: '85%',
  },
  kycFormContainer: {
    minHeight: 500,
    maxHeight: 700,
  },
  walletVerificationContainer: {
    minHeight: 500,
    maxHeight: 700,
  },
  closeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTextContent: {
    padding: 35,
  },
  modalTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 20,
    lineHeight: 36,
  },
  modalDescription: {
    fontSize: 17,
    lineHeight: 26,
    marginBottom: 30,
    letterSpacing: 0.3,
  },
  modalButton: {
    marginTop: 20,
    paddingVertical: 12, // 增加垂直内边距
    minHeight: 48, // 确保按钮有足够的高度
  },
  copyAddressContainer: {
    marginTop: 20,
    marginBottom: 10,
  },
  copyAddressHint: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 20,
  },
  copyAddressButton: {
    borderRadius: 8,
  },

  // 备份钱包轮播图样式
  backupWalletCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 104,
    width: '100%',
  },
  backupWalletContent: {
    flex: 1,
    paddingRight: 15,
  },
  backupWalletTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 12,
    lineHeight: 16,
  },
  backupWalletButton: {
    backgroundColor: '#1a1a1a',
    borderRadius: 28,
    paddingHorizontal: 6,
    paddingVertical: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    width: 80,
  },
  backupWalletButtonText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '600',
    marginRight: 3,
  },
  backupWalletImageContainer: {
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backupWalletImage: {
    width: '100%',
    height: '100%',
  },

  // KYC认证轮播图样式
  kycCard: {
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 104,
    width: '100%',
  },
  kycContent: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 12,
    paddingTop: 5,
  },
  kycTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
    lineHeight: 18,
  },
  kycSubtitle: {
    fontSize: 11,
    color: '#FFFFFF',
    marginBottom: 2,
    lineHeight: 15,
  },
  kycDescription: {
    fontSize: 9,
    color: '#FFFFFF',
    marginBottom: 8,
    lineHeight: 13,
  },
  kycGoButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 1,
    alignSelf: 'flex-start',
    minWidth: 40,
    alignItems: 'center',
  },
  kycGoButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000000',
  },
  kycImageContainer: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  kycImage: {
    width: '100%',
    height: '100%',
  },

  // NFT轮播图样式
  nftCard: {
    height: 104,
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  nftBackgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  nftContent: {
    position: 'absolute',
    left: 16,
    top: 16,
    bottom: 16,
    width: '70%',
    justifyContent: 'space-between',
  },
  nftTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 6,
    lineHeight: 18,
  },
  nftDescription: {
    fontSize: 10,
    color: '#B0B0B0',
    lineHeight: 14,
    marginBottom: 12,
  },
  nftGoButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    alignSelf: 'flex-start',
  },
  nftGoButtonText: {
    color: '#000000',
    fontSize: 10,
    fontWeight: '600',
  },

  // 生态文明文旅VIP轮播图样式
  ecoTourismCard: {
    height: 104,
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  ecoTourismBackgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  ecoTourismOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  ecoTourismTextContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ecoTourismTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
});