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
} from 'react-native';
import { Image } from 'expo-image';
import { ThemedText } from '@/components/ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';

import { Ionicons } from '@expo/vector-icons';
import { CustomButton } from '@/components/CustomButton';

import { KycForm } from '@/components/KycForm';
import WalletVerificationModal from '@/components/WalletVerificationModal';
import { router } from 'expo-router';

const { width: screenWidth } = Dimensions.get('window');
const BANNER_WIDTH = screenWidth - 40; // 左右各留20px边距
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
}

export const ActivityBanner: React.FC<ActivityBannerProps> = ({
  banners,
  autoPlayInterval = 5000,
  currentWalletAddress = '',
  walletName = '我的钱包'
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
      scrollViewRef.current.scrollTo({
        x: index * BANNER_WIDTH,
        animated: true,
      });
      setActiveIndex(index);
    }
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / BANNER_WIDTH);
    if (index !== activeIndex && index >= 0 && index < banners.length) {
      setActiveIndex(index);
    }
  };

  const handleBannerPress = (banner: BannerItem) => {
    setSelectedBanner(banner);
    setModalVisible(true);
    showModalAnimation();
    // 如果是KYC活动，默认显示文字介绍
    setShowKycForm(false);
    setShowWalletVerification(false);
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
                    ? '#8b5cf6'
                    : isDark ? '#4A5568' : '#CBD5E0',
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
        snapToInterval={BANNER_WIDTH}
        snapToAlignment="start"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingLeft: 0,
            paddingRight: 0,
          }
        ]}
      >
        {banners.map((banner, index) => (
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
        ))}
      </ScrollView>

      {/* 显示页面指示器 */}
      {/* {banners.length > 1 && renderDots()} */}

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
                  <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
                    {selectedBanner.title}
                  </ThemedText>
                  <ThemedText style={[styles.modalDescription, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    {selectedBanner.description}
                  </ThemedText>
                  {selectedBanner.buttonText && (
                    <CustomButton
                      title={selectedBanner.buttonText}
                      onPress={() => {
                        console.log('Button pressed for banner ID:', selectedBanner.id);
                        if (selectedBanner.id === 'kyc-airdrop') {
                          // 对于KYC活动，显示钱包验证信息而不是KYC表单
                          console.log('Showing wallet verification for KYC');
                          setShowWalletVerification(true);
                        } else if (selectedBanner.id === 'nft-launch') {
                          // 对于NFT首发活动，跳转到NFT页面
                          console.log('Navigating to NFT page');
                          handleModalClose();
                          // 添加小延迟确保模态框完全关闭后再跳转
                          setTimeout(() => {
                            try {
                              router.push('/(tabs)/nft');
                              console.log('Navigation successful');
                            } catch (error) {
                              console.error('Navigation failed:', error);
                              // 备用跳转方法
                              try {
                                router.replace('/(tabs)/nft');
                                console.log('Fallback navigation successful');
                              } catch (fallbackError) {
                                console.error('Fallback navigation also failed:', fallbackError);
                              }
                            }
                          }, 100);
                        } else {
                          // 其他活动的处理
                          console.log('Button pressed for:', selectedBanner.link);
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
    marginVertical: 15,
  },
  scrollContent: {
    // paddingHorizontal will be set dynamically
  },
  bannerCard: {
    width: BANNER_WIDTH,
    height: BANNER_HEIGHT,
    marginHorizontal: 0, // 移除水平边距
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
    paddingVertical: 15,
    marginTop: 5,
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
});