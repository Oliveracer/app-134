import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  StyleSheet, 
  View, 
  ScrollView, 
  TextInput, 
  TouchableOpacity, 
  Modal, 
  Animated, 
  RefreshControl,
  ActivityIndicator,
  Keyboard,
  Platform
} from 'react-native';
import { Card } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { getChainImage } from '../../utils/imageUtils';
import { Image } from 'expo-image';
import { useColorScheme } from '@/hooks/useColorScheme';
import { TransactionService, Transaction, TransactionDetail, NetworkStats } from '../../utils/transaction';
import { ToastManager } from '../../utils/toast';
import * as Clipboard from 'expo-clipboard';
import { PAGE_TITLES, TITLE_HEIGHT_CONFIG } from '@/constants/Titles';
import { getCardStyle, getTextStyle, getInputStyle, getMonospaceFont, getScrollViewProps } from '@/utils/platformStyles';
import { formatAddress } from '../../utils/format';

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

export default function BrowserScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  // 状态管理
  const [networkStats, setNetworkStats] = useState<NetworkStats | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [searchText, setSearchText] = useState('');
  
  // 搜索相关
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [searchResults, setSearchResults] = useState<Transaction[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchType, setSearchType] = useState<'address' | 'hash' | null>(null);
  
  // 交易详情
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  
  // 排行榜相关
  const [rankingModalVisible, setRankingModalVisible] = useState(false);
  const [rankingAddresses, setRankingAddresses] = useState<AddressInfo[]>([]);
  const [rankingLoading, setRankingLoading] = useState(false);
  const [rankingPage, setRankingPage] = useState(1);
  const [rankingHasMore, setRankingHasMore] = useState(true);
  const [totalAddresses, setTotalAddresses] = useState(0);
  
  // 动画
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.9)).current;
  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef<ScrollView>(null);
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateX = useRef(new Animated.Value(-30)).current;

  // 获取网络统计信息
  const fetchNetworkStats = async () => {
    try {
      const response = await TransactionService.getNetworkStats();
      if (response.success) {
        setNetworkStats(response.data);
      }
    } catch (error) {
      console.error('获取网络统计失败:', error);
    }
  };

  // 获取交易列表
  const fetchTransactions = useCallback(async (pageNum: number = 1, append: boolean = false) => {
    if (loadingMore && append) return;
    
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    
    try {
      const response = await TransactionService.getAllTransactions(pageNum, 20);
      
      if (response.success) {
        const newTransactions = response.data.transactions;
        
        if (append) {
          setTransactions(prev => [...prev, ...newTransactions]);
        } else {
          setTransactions(newTransactions);
        }
        
        setHasMore(pageNum < response.data.pagination.totalPages);
        setPage(pageNum);
      }
    } catch (error) {
      // 静默处理错误，不显示Toast
      console.log('获取交易列表异常');
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  }, [loadingMore]);

  // 刷新数据
  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchNetworkStats(),
      fetchTransactions(1, false)
    ]);
  };

  // 处理滚动到底部
  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const paddingToBottom = 50;
    
    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom) {
      if (hasMore && !loadingMore && !loading) {
        fetchTransactions(page + 1, true);
      }
    }
  };

  // 获取排行榜数据
  const fetchRankingData = async (pageNum: number = 1, isRefresh: boolean = false) => {
    try {
      if (!isRefresh && pageNum === 1) {
        setRankingLoading(true);
      }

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
          setRankingAddresses(newAddresses);
        } else {
          setRankingAddresses(prev => [...prev, ...newAddresses]);
        }
        
        setTotalAddresses(data.data.pagination.total);
        setRankingHasMore(pageNum < data.data.pagination.totalPages);
        setRankingPage(pageNum);
      } else {
        ToastManager.error({
          title: '获取排行榜失败',
          message: '服务器返回错误',
        });
      }
    } catch (error) {
      console.error('获取排行榜失败:', error);
      ToastManager.error({
        title: '网络请求失败',
        message: '请检查网络连接',
      });
    } finally {
      setRankingLoading(false);
    }
  };

  // 打开排行榜弹窗
  const openRankingModal = () => {
    setRankingModalVisible(true);
    showModalAnimation();
    fetchRankingData(1);
  };

  // 加载更多排行榜数据
  const loadMoreRanking = () => {
    if (rankingHasMore && !rankingLoading) {
      fetchRankingData(rankingPage + 1);
    }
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

  // 搜索功能
  const handleSearch = async () => {
    if (!searchText.trim()) {
      ToastManager.info({
        title: '⚠️ 请输入内容',
        message: '请输入交易哈希或地址',
        duration: 2500,
      });
      return;
    }
    
    Keyboard.dismiss();
    const trimmedSearch = searchText.trim();
    
    // 判断是地址还是交易哈希
    if (trimmedSearch.length === 42 && trimmedSearch.startsWith('0x')) {
      // 地址搜索
      setSearchType('address');
      setSearchModalVisible(true);
      showModalAnimation();
      setSearchLoading(true);
      
      try {
        const response = await TransactionService.getAddressTransactions(trimmedSearch, 1, 50);
        if (response.success) {
          setSearchResults(response.data.transactions);
        }
      } catch (error) {
        console.error('搜索地址交易失败:', error);
        ToastManager.error({
          title: '❌ 搜索失败',
          message: '无法获取地址交易记录',
          duration: 3000,
        });
      } finally {
        setSearchLoading(false);
      }
    } else if (trimmedSearch.length === 66 && trimmedSearch.startsWith('0x')) {
      // 交易哈希搜索
      setSearchType('hash');
      fetchTransactionDetail(trimmedSearch);
    } else {
      ToastManager.error({
        title: '❌ 格式错误',
        message: '请输入有效的地址或交易哈希',
        duration: 3000,
      });
    }
  };

  // 获取交易详情
  const fetchTransactionDetail = async (hash: string) => {
    setLoadingDetail(true);
    setDetailModalVisible(true);
    showModalAnimation();
    
    try {
      const response = await TransactionService.getTransactionDetail(hash);
      
      if (response.success) {
        setSelectedTransaction(response.data);
      } else {
        ToastManager.error({
          title: '❌ 获取失败',
          message: '无法获取交易详情',
          duration: 3000,
        });
        hideModalAnimation(() => {
          setDetailModalVisible(false);
        });
      }
    } catch (error) {
      console.error('获取交易详情失败:', error);
      ToastManager.error({
        title: '❌ 网络错误',
        message: '获取交易详情时发生错误',
        duration: 3000,
      });
      hideModalAnimation(() => {
        setDetailModalVisible(false);
      });
    } finally {
      setLoadingDetail(false);
    }
  };

  // 复制功能
  const copyToClipboard = async (text: string, label: string) => {
    try {
      await Clipboard.setStringAsync(text);
      ToastManager.copySuccess(`${label} 已复制`);
    } catch (error) {
      console.error('复制失败:', error);
      ToastManager.copyError();
    }
  };

  // 格式化地址显示（前12位+后10位）
  const formatAddress = (address: string) => {
    if (!address || address.length < 22) return address;
    return `${address.slice(0, 12)}...${address.slice(-10)}`;
  };

  // 动画控制
  const showModalAnimation = () => {
    modalOpacity.setValue(0);
    modalScale.setValue(0.9);
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 1,
        duration: 150,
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

  const hideModalAnimation = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 0,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(modalScale, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      callback && callback();
    });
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
    fetchNetworkStats();
    fetchTransactions(1, false);
    // 启动标题动画
    setTimeout(() => {
      animateTitleIn();
    }, 500);
  }, [fetchTransactions, animateTitleIn]);

  // 渲染交易项
  const renderTransaction = (transaction: Transaction, onPress: () => void) => (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <Card containerStyle={[styles.transactionCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
        <View style={styles.transactionRow}>
          <View style={styles.transactionLeft}>
            <View style={[
              styles.typeIcon,
              { backgroundColor: 'rgba(102, 126, 234, 0.1)' }
            ]}>
              <Ionicons name="swap-horizontal" size={16} color="#8b5cf6" />
            </View>
            <View style={styles.transactionInfo}>
              <ThemedText style={[styles.transactionHash, { color: isDark ? '#fff' : '#333' }]}>
                {transaction.hash ? `${transaction.hash.slice(0, 6)}...${transaction.hash.slice(-4)}` : ''}
              </ThemedText>
              <ThemedText style={[styles.transactionAddresses, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                {transaction.from ? `${transaction.from.slice(0, 6)}...${transaction.from.slice(-4)}` : ''} → {transaction.to ? `${transaction.to.slice(0, 6)}...${transaction.to.slice(-4)}` : ''}
              </ThemedText>
              <ThemedText style={[styles.transactionTime, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                {TransactionService.formatTimestamp(transaction.timestamp)}
              </ThemedText>
            </View>
          </View>
          <View style={styles.transactionRight}>
            <ThemedText style={[styles.transactionAmount, { color: isDark ? '#fff' : '#333' }]}>
              {TransactionService.formatWeiToEth(transaction.value || '0')} LIF
            </ThemedText>
            <ThemedText style={[styles.blockNumber, { color: isDark ? '#718096' : '#A0AEC0' }]}>
              区块 #{transaction.blockNumber}
            </ThemedText>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );

  return (
    <ThemedView style={styles.container}>
      <View style={styles.headerContainer}>
        <LinearGradient
          colors={isDark ? ['#2d1b69', '#5b21b6', '#7c3aed'] : ['#ffffff', '#ffffff', '#ffffff']}
          style={styles.gradient}
        />
      </View>
      

      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.content}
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
          { 
            useNativeDriver: false,
            listener: handleScroll,
          }
        )}
      >
        {/* 全网信息 */}
        {networkStats && (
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
            <Card containerStyle={[styles.statsCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            <ThemedText style={[styles.statsTitle, { color: isDark ? '#fff' : '#333' }]}>
              全网信息
            </ThemedText>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Image 
                  source={getChainImage('life')}
                  style={styles.statIcon}
                  contentFit="contain"
                />
                <ThemedText style={[styles.statLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  最新区块
                </ThemedText>
                <ThemedText style={[styles.statValue, { color: isDark ? '#fff' : '#333' }]}>
                  {networkStats.latestBlockNumber.toLocaleString()}
                </ThemedText>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="flash-outline" size={24} color="#48BB78" />
                <ThemedText style={[styles.statLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  Gas 费用
                </ThemedText>
                <ThemedText style={[styles.statValue, { color: isDark ? '#fff' : '#333' }]}>
                  {networkStats.latestGasPrice}
                </ThemedText>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="swap-horizontal-outline" size={24} color="#F56565" />
                <ThemedText style={[styles.statLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  总交易数
                </ThemedText>
                <ThemedText style={[styles.statValue, { color: isDark ? '#fff' : '#333' }]}>
                  {networkStats.totalTransactions.toLocaleString()}
                </ThemedText>
              </View>
              <TouchableOpacity style={styles.statItem} onPress={openRankingModal} activeOpacity={0.7}>
                <Ionicons name="people-outline" size={24} color="#9F7AEA" />
                <ThemedText style={[styles.statLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  地址总数
                </ThemedText>
                <ThemedText style={[styles.statValue, { color: isDark ? '#fff' : '#333' }]}>
                  {networkStats.totalAddresses.toLocaleString()}
                </ThemedText>
                <View style={styles.clickHint}>
                  <ThemedText style={[styles.clickHintText, { color: '#8b5cf6' }]}>
                    查看排行榜
                  </ThemedText>
                  <Ionicons name="chevron-forward" size={12} color="#8b5cf6" />
                </View>
              </TouchableOpacity>
            </View>
          </Card>
          </Animated.View>
        )}

        {/* 搜索框 */}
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
          <Card containerStyle={[styles.searchCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
          <View style={styles.searchContainer}>
            <TextInput
              style={[styles.searchInput, { 
                backgroundColor: isDark ? '#1A202C' : '#F7FAFC',
                color: isDark ? '#fff' : '#333',
                borderColor: isDark ? '#4A5568' : '#E2E8F0',
              }]}
              placeholder="搜索交易哈希或地址..."
              placeholderTextColor={isDark ? '#718096' : '#A0AEC0'}
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />
            <TouchableOpacity
              style={[styles.searchButton, { backgroundColor: '#8b5cf6' }]}
              onPress={handleSearch}
              activeOpacity={0.7}
            >
              <Ionicons name="search" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </Card>
        </Animated.View>

        {/* 交易列表标题 */}
        <View style={styles.listHeader}>
          <Ionicons name="list-outline" size={20} color="#8b5cf6" />
          <ThemedText style={[styles.listTitle, { color: isDark ? '#fff' : '#333' }]}>
            最新交易
          </ThemedText>
        </View>

        {/* 交易列表 */}
        {loading && transactions.length === 0 ? (
          <Card containerStyle={[styles.loadingCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            <LoadingSpinner 
              size="medium" 
              color="#8b5cf6" 
              variant="modern" 
              showText={true}
              text="加载交易列表..." 
            />
          </Card>
        ) : (
          <>
            {transactions.map((transaction, index) => (
              <View key={`${transaction.hash}-${index}`}>
                {renderTransaction(transaction, () => fetchTransactionDetail(transaction.hash))}
              </View>
            ))}
            
            {/* 加载更多指示器 */}
            {loadingMore && (
              <View style={styles.loadingMore}>
                <ActivityIndicator size="small" color="#8b5cf6" />
                <ThemedText style={[styles.loadingMoreText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  加载更多...
                </ThemedText>
              </View>
            )}
            
            {!hasMore && transactions.length > 0 && (
              <ThemedText style={[styles.noMoreText, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                没有更多交易了
              </ThemedText>
            )}
          </>
        )}
      </ScrollView>

      {/* 搜索结果模态框 - 地址交易 */}
      <Modal
        visible={searchModalVisible && searchType === 'address'}
        transparent
        animationType="none"
        onRequestClose={() => {
          hideModalAnimation(() => {
            setSearchModalVisible(false);
            setSearchResults([]);
            setSearchType(null);
          });
        }}
      >
        <Animated.View style={[styles.modalOverlay, { opacity: modalOpacity }]}>
          <Animated.View style={[
            styles.searchModalContent,
            {
              backgroundColor: isDark ? '#2D3748' : '#fff',
              transform: [{ scale: modalScale }]
            }
          ]}>
            <View style={styles.modalHeader}>
              <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
                地址交易记录
              </ThemedText>
              <TouchableOpacity
                onPress={() => {
                  hideModalAnimation(() => {
                    setSearchModalVisible(false);
                    setSearchResults([]);
                    setSearchType(null);
                  });
                }}
              >
                <Ionicons name="close" size={24} color={isDark ? '#CBD5E0' : '#718096'} />
              </TouchableOpacity>
            </View>

            <ThemedText style={[styles.searchAddress, { color: isDark ? '#CBD5E0' : '#718096' }]}>
              {searchText}
            </ThemedText>

            {searchLoading ? (
              <View style={styles.searchLoading}>
                <LoadingSpinner size="medium" color="#8b5cf6" variant="pulse" />
              </View>
            ) : (
              <ScrollView style={styles.searchResultsScroll} showsVerticalScrollIndicator={false}>
                {searchResults.length === 0 ? (
                  <ThemedText style={[styles.noResultsText, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                    该地址暂无交易记录
                  </ThemedText>
                ) : (
                  searchResults.map((transaction, index) => (
                    <View key={`search-${transaction.hash}-${index}`}>
                      {renderTransaction(transaction, () => {
                        hideModalAnimation(() => {
                          setSearchModalVisible(false);
                          fetchTransactionDetail(transaction.hash);
                        });
                      })}
                    </View>
                  ))
                )}
              </ScrollView>
            )}
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* 交易详情模态框 */}
      <Modal
        visible={detailModalVisible}
        transparent
        animationType="none"
        onRequestClose={() => {
          hideModalAnimation(() => {
            setDetailModalVisible(false);
            setSelectedTransaction(null);
          });
        }}
      >
        <Animated.View style={[styles.modalOverlay, { opacity: modalOpacity }]}>
          <Animated.View style={[
            styles.detailModalContent,
            {
              backgroundColor: isDark ? '#2D3748' : '#fff',
              transform: [{ scale: modalScale }]
            }
          ]}>
            <View style={styles.modalHeader}>
              <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
                交易详情
              </ThemedText>
              <TouchableOpacity
                onPress={() => {
                  hideModalAnimation(() => {
                    setDetailModalVisible(false);
                    setSelectedTransaction(null);
                  });
                }}
              >
                <Ionicons name="close" size={24} color={isDark ? '#CBD5E0' : '#718096'} />
              </TouchableOpacity>
            </View>

            {loadingDetail ? (
              <View style={styles.detailLoading}>
                <LoadingSpinner size="medium" color="#8b5cf6" variant="pulse" />
              </View>
            ) : selectedTransaction && (
              <ScrollView style={styles.detailScroll} showsVerticalScrollIndicator={false}>
                {/* 交易哈希 */}
                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    交易哈希
                  </ThemedText>
                  <View style={styles.detailValueRow}>
                    <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]} numberOfLines={1}>
                      {formatAddress(selectedTransaction.hash)}
                    </ThemedText>
                    <TouchableOpacity
                      onPress={() => copyToClipboard(selectedTransaction.hash, '交易哈希')}
                      style={styles.copyButton}
                    >
                      <Ionicons name="copy-outline" size={16} color="#8b5cf6" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* 状态 */}
                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    状态
                  </ThemedText>
                  <View style={styles.statusContainer}>
                    <View style={[
                      styles.statusDot,
                      { backgroundColor: selectedTransaction.status === 1 ? '#48BB78' : '#F56565' }
                    ]} />
                    <ThemedText style={[
                      styles.statusText,
                      { color: selectedTransaction.status === 1 ? '#48BB78' : '#F56565' }
                    ]}>
                      {selectedTransaction.status === 1 ? '成功' : '失败'}
                    </ThemedText>
                  </View>
                </View>

                {/* 区块高度 */}
                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    区块高度
                  </ThemedText>
                  <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]}>
                    {selectedTransaction.blockNumber}
                  </ThemedText>
                </View>

                {/* 发送方 */}
                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    发送方
                  </ThemedText>
                  <View style={styles.detailValueRow}>
                    <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]} numberOfLines={1}>
                      {formatAddress(selectedTransaction.from)}
                    </ThemedText>
                    <TouchableOpacity
                      onPress={() => copyToClipboard(selectedTransaction.from, '发送地址')}
                      style={styles.copyButton}
                    >
                      <Ionicons name="copy-outline" size={16} color="#8b5cf6" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* 接收方 */}
                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    接收方
                  </ThemedText>
                  <View style={styles.detailValueRow}>
                    <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]} numberOfLines={1}>
                      {formatAddress(selectedTransaction.to)}
                    </ThemedText>
                    <TouchableOpacity
                      onPress={() => copyToClipboard(selectedTransaction.to, '接收地址')}
                      style={styles.copyButton}
                    >
                      <Ionicons name="copy-outline" size={16} color="#8b5cf6" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* 交易金额 */}
                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    交易金额
                  </ThemedText>
                  <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]}>
                    {TransactionService.formatWeiToEth(selectedTransaction.value)} LIF
                  </ThemedText>
                </View>

                {/* Gas 信息 */}
                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    Gas 价格
                  </ThemedText>
                  <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]}>
                    {selectedTransaction.gasPrice.toLocaleString()} Wei
                  </ThemedText>
                </View>

                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    Gas 限制
                  </ThemedText>
                  <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]}>
                    {selectedTransaction.gasLimit.toLocaleString()}
                  </ThemedText>
                </View>

                {selectedTransaction.gasUsed && (
                  <View style={styles.detailSection}>
                    <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                      Gas 使用量
                    </ThemedText>
                    <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]}>
                      {selectedTransaction.gasUsed.toLocaleString()}
                    </ThemedText>
                  </View>
                )}

                {/* 其他信息 */}
                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    Nonce
                  </ThemedText>
                  <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]}>
                    {selectedTransaction.nonce}
                  </ThemedText>
                </View>

                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    交易时间
                  </ThemedText>
                  <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]}>
                    {TransactionService.formatTimestamp(selectedTransaction.block.timestamp)}
                  </ThemedText>
                </View>

                {selectedTransaction.inputData && selectedTransaction.inputData !== '0x' && (
                  <View style={styles.detailSection}>
                    <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                      输入数据
                    </ThemedText>
                    <ScrollView style={styles.inputDataScroll} horizontal>
                      <ThemedText style={[styles.inputDataText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                        {selectedTransaction.inputData}
                      </ThemedText>
                    </ScrollView>
                  </View>
                )}
              </ScrollView>
            )}
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* 排行榜弹窗 */}
      <Modal
        visible={rankingModalVisible}
        transparent
        animationType="none"
        onRequestClose={() => {
          hideModalAnimation(() => {
            setRankingModalVisible(false);
          });
        }}
      >
        <Animated.View style={[styles.modalOverlay, { opacity: modalOpacity }]}>
          <Animated.View style={[
            styles.rankingModalContent,
            {
              backgroundColor: isDark ? '#2D3748' : '#fff',
              transform: [{ scale: modalScale }]
            }
          ]}>
            <View style={styles.modalHeader}>
              <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
                地址余额排行榜
              </ThemedText>
              <TouchableOpacity
                onPress={() => {
                  hideModalAnimation(() => {
                    setRankingModalVisible(false);
                  });
                }}
              >
                <Ionicons name="close" size={24} color={isDark ? '#CBD5E0' : '#718096'} />
              </TouchableOpacity>
            </View>

            {/* 地址总数信息 */}
            {totalAddresses > 0 && (
              <View style={[styles.addressCountBadge, { backgroundColor: isDark ? '#4A5568' : '#F7FAFC' }]}>
                <Ionicons name="people-outline" size={16} color="#8b5cf6" />
                <ThemedText style={[styles.addressCountText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  当前共 {totalAddresses} 个地址参与排名
                </ThemedText>
              </View>
            )}

            {rankingLoading && rankingAddresses.length === 0 ? (
              <View style={styles.rankingLoading}>
                <LoadingSpinner size="medium" color="#8b5cf6" variant="modern" showText={true} text="正在加载排行榜..." />
              </View>
            ) : (
              <ScrollView 
                style={styles.rankingScroll} 
                showsVerticalScrollIndicator={false}
                onMomentumScrollEnd={(event) => {
                  const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
                  const isCloseToBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - 50;
                  if (isCloseToBottom && rankingHasMore && !rankingLoading) {
                    loadMoreRanking();
                  }
                }}
              >
                {rankingAddresses.map((addressInfo, index) => (
                  <TouchableOpacity
                    key={`${addressInfo.address}-${index}`}
                    activeOpacity={0.7}
                    style={[
                      styles.rankingItem,
                      { 
                        backgroundColor: isDark ? '#1A202C' : '#F7FAFC',
                        borderLeftColor: addressInfo.rank <= 3 ? 
                          (addressInfo.rank === 1 ? '#FFD700' : addressInfo.rank === 2 ? '#C0C0C0' : '#CD7F32') : 
                          '#8b5cf6',
                      }
                    ]}
                    onPress={() => copyToClipboard(addressInfo.address, '地址')}
                  >
                    {/* 排名 */}
                    <View style={styles.rankSection}>
                      <Ionicons 
                        name={addressInfo.rank <= 3 ? 'trophy' : addressInfo.rank <= 10 ? 'medal' : 'ribbon'} 
                        size={addressInfo.rank <= 3 ? 20 : 16} 
                        color={addressInfo.rank === 1 ? '#FFD700' : addressInfo.rank === 2 ? '#C0C0C0' : addressInfo.rank === 3 ? '#CD7F32' : '#8b5cf6'} 
                      />
                      <ThemedText style={[
                        styles.rankNumber, 
                        { 
                          color: addressInfo.rank <= 3 ? 
                            (addressInfo.rank === 1 ? '#FFD700' : addressInfo.rank === 2 ? '#C0C0C0' : '#CD7F32') : 
                            (isDark ? '#CBD5E0' : '#718096'),
                          fontSize: addressInfo.rank <= 3 ? 16 : 14,
                        }
                      ]}>
                        {addressInfo.rank}
                      </ThemedText>
                    </View>

                    {/* 地址信息 */}
                    <View style={styles.addressSection}>
                      <View style={styles.addressRow}>
                        <ThemedText style={[styles.addressText, { color: isDark ? '#fff' : '#333' }]}>
                          {addressInfo.address.slice(0, 6)}...{addressInfo.address.slice(-4)}
                        </ThemedText>
                        {addressInfo.isContract && (
                          <ThemedText style={[styles.contractStar, { color: '#8b5cf6' }]}>*</ThemedText>
                        )}
                      </View>
                      <ThemedText style={[styles.transactionCount, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                        {addressInfo.transactionCount} 笔交易
                      </ThemedText>
                    </View>

                    {/* 余额 */}
                    <View style={styles.balanceSection}>
                      <ThemedText style={[styles.balanceAmount, { color: '#8b5cf6' }]}>
                        {formatNumber(addressInfo.balanceInEther)}
                      </ThemedText>
                      <ThemedText style={[styles.balanceUnit, { color: '#8b5cf6' }]}>
                        LIF
                      </ThemedText>
                    </View>
                  </TouchableOpacity>
                ))}

                {rankingLoading && rankingAddresses.length > 0 && (
                  <View style={styles.loadingMore}>
                    <ActivityIndicator size="small" color="#8b5cf6" />
                    <ThemedText style={[styles.loadingMoreText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                      加载中...
                    </ThemedText>
                  </View>
                )}

                {!rankingHasMore && rankingAddresses.length > 0 && (
                  <ThemedText style={[styles.noMoreText, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                    已加载全部数据
                  </ThemedText>
                )}
                
                {/* 底部间距 */}
                <View style={{ height: 20 }} />
              </ScrollView>
            )}
          </Animated.View>
        </Animated.View>
      </Modal>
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
  gradient: {
    ...TITLE_HEIGHT_CONFIG,
  },
  scrollView: {
    flex: 1,
    marginTop: -20,
  },
  content: {
    paddingTop: 85,
    paddingBottom: 20,
  },
  searchCard: {
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginHorizontal: 20,
    marginBottom: 15,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    height: Platform.select({
      ios: 45,
      android: 48,
    }),
    borderRadius: 10,
    paddingHorizontal: 15,
    fontSize: Platform.select({
      ios: 14,
      android: 13,
    }),
    borderWidth: 1,
    ...Platform.select({
      android: {
        textAlignVertical: 'center',
      },
    }),
  },
  searchButton: {
    width: 45,
    height: 45,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsCard: {
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 15,
    padding: 15,
    borderRadius: 12,
    backgroundColor: 'rgba(102, 126, 234, 0.05)',
  },
  statIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  statLabel: {
    fontSize: 12,
    marginTop: 5,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 2,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 25,
    marginBottom: 10,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  loadingCard: {
    borderRadius: 15,
    marginHorizontal: 20,
    marginBottom: 15,
    paddingVertical: 30,
    alignItems: 'center',
  },
  transactionCard: {
    borderRadius: 12,
    marginHorizontal: 20,
    marginBottom: 10,
    paddingVertical: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  typeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionHash: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  transactionAddresses: {
    fontSize: 12,
    marginTop: 2,
  },
  transactionTime: {
    fontSize: 11,
    marginTop: 2,
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  blockNumber: {
    fontSize: 11,
    marginTop: 2,
  },
  loadingMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingMoreText: {
    fontSize: 14,
    marginLeft: 8,
  },
  noMoreText: {
    textAlign: 'center',
    fontSize: 14,
    paddingVertical: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchModalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 15,
    padding: 20,
  },
  detailModalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 15,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  searchAddress: {
    fontSize: 12,
    fontFamily: 'monospace',
    marginBottom: 15,
  },
  searchLoading: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  searchResultsScroll: {
    maxHeight: 400,
  },
  noResultsText: {
    textAlign: 'center',
    fontSize: 16,
    paddingVertical: 40,
  },
  detailLoading: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  detailScroll: {
    maxHeight: 500,
  },
  detailSection: {
    marginBottom: 15,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 5,
  },
  detailValue: {
    fontSize: 14,
    fontFamily: 'monospace',
    lineHeight: 20,
    flex: 1,
  },
  detailValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  copyButton: {
    padding: 4,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  inputDataScroll: {
    maxHeight: 60,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 6,
    padding: 8,
  },
  inputDataText: {
    fontSize: 12,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
  clickHint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  clickHintText: {
    fontSize: 11,
    fontWeight: '600',
  },
  rankingModalContent: {
    width: '90%',
    maxWidth: 500,
    maxHeight: '85%',
    borderRadius: 15,
    padding: 20,
  },
  addressCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#8b5cf6',
    marginBottom: 15,
    alignSelf: 'center',
  },
  addressCountText: {
    fontSize: 13,
    fontWeight: '500',
    marginLeft: 8,
  },
  rankingLoading: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  rankingScroll: {
    maxHeight: 500,
  },
  rankingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
    borderRadius: 10,
    borderLeftWidth: 3,
  },
  rankSection: {
    alignItems: 'center',
    marginRight: 12,
    minWidth: 45,
  },
  rankNumber: {
    marginTop: 2,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  addressSection: {
    flex: 1,
    marginRight: 12,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  addressText: {
    fontSize: 12,
    fontWeight: '500',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  contractStar: {
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  transactionCount: {
    fontSize: 11,
    marginTop: 2,
  },
  balanceSection: {
    alignItems: 'flex-end',
  },
  balanceAmount: {
    fontSize: 13,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  balanceUnit: {
    fontSize: 11,
    fontWeight: '600',
  },
});