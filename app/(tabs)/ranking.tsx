import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StyleSheet, ScrollView, View, Animated, RefreshControl, Platform, TouchableOpacity } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { ToastManager } from '../../utils/toast';
import { Card } from 'react-native-elements';
import { CustomButton, PrimaryButton, SecondaryButton } from '@/components/CustomButton';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { useColorScheme } from '@/hooks/useColorScheme';
import { PAGE_TITLES, TITLE_HEIGHT_CONFIG } from '@/constants/Titles';
import { useAndroidListAnimation } from '@/utils/androidAnimations';

// 地址信息接口
interface AddressInfo {
  rank: number;
  address: string;
  balance: string;
  balanceInEther: string;
  transactionCount: number;
  isContract: boolean;
}

interface RankingResponse {
  success: boolean;
  data: {
    addresses: AddressInfo[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export default function RankingScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  const [addresses, setAddresses] = useState<AddressInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalAddresses, setTotalAddresses] = useState(0);
  
  // 动画
  const scrollY = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateX = useRef(new Animated.Value(-30)).current;

  // 获取排行榜数据
  const fetchRankingData = async (pageNum: number = 1, isRefresh: boolean = false) => {
    try {
      if (!isRefresh && pageNum === 1) {
        setLoading(true);
      }
      setError(null);

      const response = await fetch(
        `https://life-mainnet.com/api/v1/addresses/ranking?page=${pageNum}&limit=20&order=balance_desc`
      );
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data: RankingResponse = await response.json();
      
      if (data.success) {
        const newAddresses = data.data.addresses;
        
        if (pageNum === 1 || isRefresh) {
          setAddresses(newAddresses);
        } else {
          setAddresses(prev => [...prev, ...newAddresses]);
        }
        
        setTotalAddresses(data.data.pagination.total);
        setHasMore(pageNum < data.data.pagination.totalPages);
        setPage(pageNum);
      } else {
        setError('获取排行榜数据失败');
      }
    } catch (error) {
      console.error('获取排行榜失败:', error);
      setError('网络请求失败，请检查连接');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // 标题动画控制
  const animateTitleIn = useCallback(() => {
    Animated.parallel([
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(titleTranslateX, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, [titleOpacity, titleTranslateX]);

  // 初始加载
  useEffect(() => {
    fetchRankingData();
    // 启动标题动画
    setTimeout(() => {
      animateTitleIn();
    }, 500);
  }, [animateTitleIn]);

  // 下拉刷新
  const handleRefresh = () => {
    setRefreshing(true);
    fetchRankingData(1, true);
  };

  // 加载更多
  const loadMore = () => {
    if (hasMore && !loading) {
      fetchRankingData(page + 1);
    }
  };


  // 格式化地址显示（前6位+后4位）
  const formatAddress = (address: string) => {
    if (!address || address.length < 10) return address;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  // 格式化数字
  const formatNumber = (value: string) => {
    const num = parseFloat(value);
    if (num >= 1000000) {
      return (num / 1000000).toFixed(2) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(2) + 'K';
    } else {
      return num.toFixed(4);
    }
  };

  // 获取排名奖杯颜色
  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1: return '#FFD700'; // 金色
      case 2: return '#C0C0C0'; // 银色  
      case 3: return '#CD7F32'; // 铜色
      default: return isDark ? '#CBD5E0' : '#718096';
    }
  };

  // 获取排名图标
  const getRankIcon = (rank: number) => {
    if (rank <= 3) {
      return 'trophy';
    } else if (rank <= 10) {
      return 'medal';
    } else {
      return 'ribbon';
    }
  };

  // 复制地址到剪贴板
  const copyToClipboard = async (address: string) => {
    try {
      await Clipboard.setStringAsync(address);
      ToastManager.copySuccess('地址已复制');
    } catch (error) {
      ToastManager.copyError();
    }
  };

  return (
    <ThemedView style={styles.container}>
      {/* 顶部渐变Header */}
      <View style={styles.headerContainer}>
        <LinearGradient
          colors={isDark ? ['#2d1b69', '#5b21b6', '#7c3aed'] : ['#4c1d95', '#6b21a8', '#8b5cf6']}
          style={styles.header}
        />
      </View>
      

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        bounces={true}
        bouncesZoom={true}
        alwaysBounceVertical={true}
        scrollEventThrottle={16}
        decelerationRate={Platform.OS === 'ios' ? 0.998 : 'normal'}
        overScrollMode="always"
        contentInsetAdjustmentBehavior="never"
        scrollIndicatorInsets={{ right: 1 }}
        contentInset={{ top: 0, bottom: 80 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={isDark ? '#8b5cf6' : '#6b21a8'}
          />
        }
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
      >
        {/* 排行榜列表 */}
        {loading && addresses.length === 0 ? (
          <Animated.View
            style={{
              transform: [
                {
                  scale: scrollY.interpolate({
                    inputRange: [-50, 0, 50],
                    outputRange: [1.02, 1, 0.98],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            }}
          >
            <Card containerStyle={[styles.loadingCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
              <LoadingSpinner 
                size="large" 
                color="#8b5cf6" 
                variant="modern" 
                showText={true}
                text="正在加载排行榜..." 
              />
            </Card>
          </Animated.View>
        ) : error ? (
          <Animated.View
            style={{
              transform: [
                {
                  scale: scrollY.interpolate({
                    inputRange: [-50, 0, 50],
                    outputRange: [1.02, 1, 0.98],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            }}
          >
            <Card containerStyle={[styles.errorCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle-outline" size={48} color="#F56565" />
                <ThemedText style={styles.errorText}>{error}</ThemedText>
                <PrimaryButton
                  title="重试"
                  onPress={() => fetchRankingData()}
                  backgroundColor="#4299E1"
                  size="medium"
                  borderRadius={25}
                />
              </View>
            </Card>
          </Animated.View>
        ) : (
          <>
            {/* 地址数量信息 */}
            {totalAddresses > 0 && (
              <View style={styles.addressCountContainer}>
                <View style={[styles.addressCountBadge, { backgroundColor: isDark ? '#2D3748' : '#F7FAFC' }]}>
                  <Ionicons name="people-outline" size={16} color="#8b5cf6" />
                  <ThemedText style={[styles.addressCountText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    当前共 
                  </ThemedText>
                  <ThemedText style={[styles.addressCountNumber, { color: '#8b5cf6' }]}>
                    {totalAddresses}
                  </ThemedText>
                  <ThemedText style={[styles.addressCountText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    个地址参与排名
                  </ThemedText>
                </View>
              </View>
            )}
            
            {addresses.map((addressInfo, index) => (
              <Animated.View
                key={`${addressInfo.address}-${index}`}
                style={{
                  transform: [
                    {
                      scale: scrollY.interpolate({
                        inputRange: [-50, 0, 50],
                        outputRange: [1.02, 1, 0.98],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                }}
              >
                <Card containerStyle={[
                  styles.rankingCard, 
                  { 
                    backgroundColor: isDark ? '#2D3748' : '#fff',
                    borderLeftColor: getRankColor(addressInfo.rank),
                    borderLeftWidth: addressInfo.rank <= 3 ? 4 : 2,
                  }
                ]}>
                <View style={styles.rankingRow}>
                  {/* 排名和奖杯 */}
                  <View style={styles.rankSection}>
                    <Ionicons 
                      name={getRankIcon(addressInfo.rank) as any} 
                      size={addressInfo.rank <= 3 ? 24 : 20} 
                      color={getRankColor(addressInfo.rank)} 
                    />
                    <ThemedText style={[
                      styles.rankNumber, 
                      { 
                        color: getRankColor(addressInfo.rank),
                        fontSize: addressInfo.rank <= 3 ? 18 : 16,
                        fontWeight: addressInfo.rank <= 3 ? 'bold' : '600',
                      }
                    ]}>
                      #{addressInfo.rank}
                    </ThemedText>
                  </View>

                  {/* 地址信息 */}
                  <TouchableOpacity 
                    style={styles.addressSection} 
                    onPress={() => copyToClipboard(addressInfo.address)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.addressHeader}>
                      <ThemedText style={[styles.addressText, { color: isDark ? '#fff' : '#333' }]}>
                        {formatAddress(addressInfo.address)}
                      </ThemedText>
                      {addressInfo.isContract && (
                        <View style={[styles.contractBadge, { backgroundColor: '#8b5cf6' }]}>
                          <ThemedText style={styles.contractText}>合约</ThemedText>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>

                  {/* 余额和交易信息 */}
                  <View style={styles.statsSection}>
                    <ThemedText style={[styles.balanceAmount, { color: '#8b5cf6' }]}>
                      {formatNumber(addressInfo.balanceInEther)} LIFE
                    </ThemedText>
                    <ThemedText style={[styles.transactionCount, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                      {addressInfo.transactionCount} 笔交易
                    </ThemedText>
                  </View>
                </View>
                </Card>
              </Animated.View>
            ))}

            {/* 加载更多按钮 */}
            {hasMore && (
              <Animated.View
                style={{
                  transform: [
                    {
                      scale: scrollY.interpolate({
                        inputRange: [-50, 0, 50],
                        outputRange: [1.02, 1, 0.98],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                }}
              >
                <Card containerStyle={[styles.loadMoreCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
                  <PrimaryButton
                    title="加载更多"
                    onPress={loadMore}
                    disabled={loading}
                    loading={loading}
                    backgroundColor="#8b5cf6"
                    style={styles.loadMoreButton}
                  />
                </Card>
              </Animated.View>
            )}
          </>
        )}
      </ScrollView>

    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  header: {
    ...TITLE_HEIGHT_CONFIG,
  },
  content: {
    flex: 1,
    backgroundColor: 'transparent',
    paddingTop: 85,
  },
  loadingCard: {
    borderRadius: 15,
    marginHorizontal: 20,
    marginTop: 20,
    paddingVertical: 40,
    alignItems: 'center',
  },
  errorCard: {
    borderRadius: 15,
    marginHorizontal: 20,
    marginTop: 20,
    paddingVertical: 40,
  },
  errorContainer: {
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#F56565',
    marginVertical: 15,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#4299E1',
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  rankingCard: {
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    marginHorizontal: 20,
    marginBottom: 10,
    paddingVertical: 15,
  },
  rankingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankSection: {
    alignItems: 'center',
    marginRight: 15,
    minWidth: 50,
  },
  rankNumber: {
    marginTop: 4,
    fontFamily: 'monospace',
  },
  addressSection: {
    flex: 1,
    marginRight: 15,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  addressText: {
    fontSize: Platform.select({
      ios: 14,
      android: 12, // 安卓上使用更小的字号
    }),
    fontWeight: Platform.select({
      ios: '400',
      android: '300', // 安卓上使用更细的字重
    }),
    fontFamily: Platform.select({
      ios: 'Courier',
      android: 'monospace',
    }),
    marginRight: 8,
  },
  contractBadge: {
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  contractText: {
    fontSize: 10,
    color: 'white',
    fontWeight: '600',
  },
  statsSection: {
    alignItems: 'flex-end',
  },
  balanceAmount: {
    fontSize: Platform.select({
      ios: 16,
      android: 14,
    }),
    fontWeight: Platform.select({
      ios: 'bold',
      android: '600',
    }),
    fontFamily: 'monospace',
    marginBottom: 2,
  },
  transactionCount: {
    fontSize: 12,
  },
  loadMoreCard: {
    borderRadius: 12,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  loadMoreButton: {
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  loadMoreText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  addressCountContainer: {
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  addressCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#8b5cf6',
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  addressCountText: {
    fontSize: 14,
    fontWeight: '500',
    marginHorizontal: 2,
  },
  addressCountNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    marginHorizontal: 4,
  },
});