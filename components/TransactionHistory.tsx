import React, { useState, useEffect } from 'react';
import { StyleSheet, View, TouchableOpacity, Modal, ScrollView, Animated, Platform } from 'react-native';
import { Card, Button } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/ThemedText';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { useColorScheme } from '@/hooks/useColorScheme';
import { TransactionService, Transaction, TransactionDetail } from '../utils/transaction';
import { ToastManager } from '../utils/toast';
import * as Clipboard from 'expo-clipboard';
import { AndroidAnimatedListItem } from '@/components/AndroidAnimatedListItem';

interface TransactionHistoryProps {
  address: string;
  isVisible: boolean;
  isLoading?: boolean;
  onRefresh?: () => void;
}

const TransactionHistoryComponent = React.forwardRef<any, TransactionHistoryProps>(
  ({ address, isVisible, isLoading = false, onRefresh }, ref) => {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalTransactions, setTotalTransactions] = useState(0);
  
  // 交易详情模态框
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  
  // 动画
  const modalOpacity = React.useRef(new Animated.Value(0)).current;
  const modalScale = React.useRef(new Animated.Value(0.9)).current;

  // 获取交易历史（简化版，无重试）
  const fetchTransactions = async (pageNum: number = 1, append: boolean = false) => {
    if (loading) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await TransactionService.getAddressTransactions(address, pageNum, 20);
      
      if (response && response.success) {
        const newTransactions = response.data.transactions;
        
        // 如果返回的交易数组为空且是第一页，说明该地址没有交易记录
        if (!append && newTransactions.length === 0) {
          setTransactions([]);
          setTotalTransactions(0);
          setHasMore(false);
          setPage(1);
        } else {
          if (append) {
            setTransactions(prev => [...prev, ...newTransactions]);
          } else {
            setTransactions(newTransactions);
          }
          
          setTotalTransactions(response.data.pagination.total);
          setHasMore(pageNum < response.data.pagination.totalPages);
          setPage(pageNum);
        }
      }
    } catch (error) {
      console.error('获取交易历史失败:', error);
      // 任何错误都显示为空状态
      setTransactions([]);
      setTotalTransactions(0);
      setHasMore(false);
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  // 获取交易详情（带重试机制）
  const fetchTransactionDetail = async (hash: string, retryCount: number = 0) => {
    setLoadingDetail(true);
    
    const maxRetries = 3;
    const retryDelay = 3000; // 3秒
    
    try {
      const response = await TransactionService.getTransactionDetail(hash);
      
      if (response.success) {
        setSelectedTransaction(response.data);
        setDetailModalVisible(true);
        showModalAnimation();
        setLoadingDetail(false);
      } else {
        throw new Error('获取交易详情失败');
      }
    } catch (error) {
      console.error(`获取交易详情失败 (尝试 ${retryCount + 1}/${maxRetries}):`, error);
      
      // 如果还有重试次数，则进行重试
      if (retryCount < maxRetries - 1) {
        ToastManager.info({
          title: '⏳ 正在重试',
          message: `请求失败，${retryDelay/1000}秒后重试... (${retryCount + 1}/${maxRetries})`,
          duration: 2500,
        });
        
        // 延迟后重试
        setTimeout(() => {
          fetchTransactionDetail(hash, retryCount + 1);
        }, retryDelay);
      } else {
        // 所有重试都失败了
        ToastManager.error({
          title: '❌ 获取失败',
          message: '多次尝试后仍无法获取交易详情',
          duration: 3000,
        });
        setLoadingDetail(false);
      }
    }
  };

  // 初始加载
  useEffect(() => {
    if (isVisible && address) {
      fetchTransactions(1, false);
    }
  }, [isVisible, address]);

  // 暴露refresh方法给父组件
  React.useImperativeHandle(ref, () => ({
    refresh: () => {
      if (isVisible && address) {
        fetchTransactions(1, false);
      }
    }
  }), [isVisible, address]);

  // 加载更多
  const loadMore = () => {
    if (hasMore && !loading) {
      fetchTransactions(page + 1, true);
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

  // 模态框动画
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

  if (!isVisible) return null;

  return (
    <View style={styles.container}>
      {/* 分割线 */}
      <View style={[styles.divider, { backgroundColor: isDark ? '#4A5568' : '#E2E8F0' }]} />
      
      {/* 标题栏 */}
      <View style={styles.titleContainer}>
        <Ionicons name="receipt-outline" size={20} color="#667eea" />
        <ThemedText style={[styles.sectionTitle, { color: isDark ? '#fff' : '#333' }]}>
          交易历史
        </ThemedText>
        {totalTransactions > 0 && (
          <ThemedText style={[styles.totalText, { color: isDark ? '#718096' : '#A0AEC0' }]}>
            ({totalTransactions})
          </ThemedText>
        )}
      </View>

      {/* 交易列表 */}
      {loading && transactions.length === 0 ? (
        <Card containerStyle={[styles.loadingCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
          <LoadingSpinner 
            size="medium" 
            color="#667eea" 
            variant="modern" 
            showText={true}
            text="加载交易历史..." 
          />
        </Card>
      ) : error ? (
        <Card containerStyle={[styles.errorCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle-outline" size={48} color="#F56565" />
            <ThemedText style={styles.errorText}>{error}</ThemedText>
            <Button
              title="重试"
              onPress={() => fetchTransactions(1, false)}
              buttonStyle={styles.retryButton}
              titleStyle={styles.retryButtonText}
            />
          </View>
        </Card>
      ) : transactions.length === 0 ? (
        <Card containerStyle={[styles.emptyCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={48} color={isDark ? '#718096' : '#A0AEC0'} />
            <ThemedText style={[styles.emptyText, { color: isDark ? '#718096' : '#A0AEC0' }]}>
              暂无交易记录
            </ThemedText>
          </View>
        </Card>
      ) : (
        <>
          {transactions.map((transaction, index) => (
            <TouchableOpacity 
              key={`${transaction.hash}-${index}`}
              onPress={() => fetchTransactionDetail(transaction.hash)}
              activeOpacity={0.7}
            >
              <Card containerStyle={[styles.transactionCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
                <View style={styles.transactionRow}>
                  <View style={styles.transactionLeft}>
                    <View style={[
                      styles.typeIcon,
                      { 
                        backgroundColor: transaction.type === 'sent' 
                          ? 'rgba(245, 101, 101, 0.1)' 
                          : 'rgba(72, 187, 120, 0.1)' 
                      }
                    ]}>
                      <Ionicons 
                        name={transaction.type === 'sent' ? 'arrow-up' : 'arrow-down'} 
                        size={16} 
                        color={transaction.type === 'sent' ? '#F56565' : '#48BB78'} 
                      />
                    </View>
                    <View style={styles.transactionInfo}>
                      <ThemedText style={[styles.transactionType, { color: isDark ? '#fff' : '#333' }]}>
                        {transaction.type === 'sent' ? '发送' : '接收'}
                      </ThemedText>
                      <ThemedText style={[styles.transactionHash, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                        {TransactionService.formatTxHash(transaction.hash)}
                      </ThemedText>
                      <ThemedText style={[styles.transactionTime, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                        {TransactionService.formatTimestamp(transaction.timestamp)}
                      </ThemedText>
                    </View>
                  </View>
                  <View style={styles.transactionRight}>
                    <ThemedText style={[
                      styles.transactionAmount,
                      { 
                        color: transaction.type === 'sent' ? '#F56565' : '#48BB78'
                      }
                    ]}>
                      {transaction.type === 'sent' ? '-' : '+'}{TransactionService.formatWeiToEth(transaction.value)} LIFE
                    </ThemedText>
                    <ThemedText style={[styles.blockNumber, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                      区块 #{transaction.blockNumber}
                    </ThemedText>
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          ))}

          {/* 加载更多按钮 */}
          {hasMore && (
            <Card containerStyle={[styles.loadMoreCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
              <Button
                title={loading ? "" : "加载更多"}
                onPress={loadMore}
                disabled={loading}
                loading={loading}
                buttonStyle={[styles.loadMoreButton, { backgroundColor: '#667eea' }]}
                titleStyle={styles.loadMoreText}
                icon={loading ? <LoadingSpinner size="small" color="white" variant="dots" /> : undefined}
              />
            </Card>
          )}
        </>
      )}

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
            <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
              交易详情
            </ThemedText>

            {loadingDetail ? (
              <View style={styles.detailLoading}>
                <LoadingSpinner size="medium" color="#667eea" variant="pulse" />
              </View>
            ) : selectedTransaction && (
              <ScrollView style={styles.detailScroll} showsVerticalScrollIndicator={false}>
                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    交易哈希
                  </ThemedText>
                  <View style={styles.detailValueRow}>
                    <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]} numberOfLines={1}>
                      {TransactionService.formatTxHash(selectedTransaction.hash)}
                    </ThemedText>
                    <TouchableOpacity
                      onPress={() => copyToClipboard(selectedTransaction.hash, '交易哈希')}
                      style={styles.copyButton}
                    >
                      <Ionicons name="copy-outline" size={16} color="#667eea" />
                    </TouchableOpacity>
                  </View>
                </View>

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
                      { 
                        color: selectedTransaction.status === 1 ? '#48BB78' : '#F56565'
                      }
                    ]}>
                      {selectedTransaction.status === 1 ? '成功' : '失败'}
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    区块高度
                  </ThemedText>
                  <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]}>
                    {selectedTransaction.blockNumber}
                  </ThemedText>
                </View>

                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    发送方
                  </ThemedText>
                  <View style={styles.detailValueRow}>
                    <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]} numberOfLines={1}>
                      {TransactionService.formatAddress(selectedTransaction.from)}
                    </ThemedText>
                    <TouchableOpacity
                      onPress={() => copyToClipboard(selectedTransaction.from, '发送地址')}
                      style={styles.copyButton}
                    >
                      <Ionicons name="copy-outline" size={16} color="#667eea" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    接收方
                  </ThemedText>
                  <View style={styles.detailValueRow}>
                    <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]} numberOfLines={1}>
                      {TransactionService.formatAddress(selectedTransaction.to)}
                    </ThemedText>
                    <TouchableOpacity
                      onPress={() => copyToClipboard(selectedTransaction.to, '接收地址')}
                      style={styles.copyButton}
                    >
                      <Ionicons name="copy-outline" size={16} color="#667eea" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.detailSection}>
                  <ThemedText style={[styles.detailLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    交易金额
                  </ThemedText>
                  <ThemedText style={[styles.detailValue, { color: isDark ? '#fff' : '#333' }]}>
                    {TransactionService.formatWeiToEth(selectedTransaction.value)} LIFE
                  </ThemedText>
                </View>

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

            <Button
              title="关闭"
              onPress={() => {
                hideModalAnimation(() => {
                  setDetailModalVisible(false);
                  setSelectedTransaction(null);
                });
              }}
              buttonStyle={[styles.closeButton, { backgroundColor: '#667eea' }]}
              titleStyle={{ color: 'white' }}
            />
          </Animated.View>
        </Animated.View>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginTop: 10,
  },
  divider: {
    height: 1,
    marginHorizontal: 20,
    marginVertical: 20,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  totalText: {
    fontSize: 14,
    marginLeft: 6,
  },
  loadingCard: {
    borderRadius: 15,
    marginHorizontal: 20,
    marginBottom: 15,
    paddingVertical: 30,
    alignItems: 'center',
  },
  errorCard: {
    borderRadius: 15,
    marginHorizontal: 20,
    marginBottom: 15,
    paddingVertical: 30,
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
  },
  retryButtonText: {
    fontSize: 14,
  },
  emptyCard: {
    borderRadius: 15,
    marginHorizontal: 20,
    marginBottom: 15,
    paddingVertical: 40,
  },
  emptyContainer: {
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    marginTop: 10,
    fontWeight: '500',
  },
  transactionCard: {
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    marginHorizontal: 20,
    marginBottom: 10,
    paddingVertical: 12,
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
  transactionType: {
    fontSize: 16,
    fontWeight: '600',
  },
  transactionHash: {
    fontSize: 12,
    fontFamily: 'monospace',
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
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  blockNumber: {
    fontSize: 11,
    marginTop: 2,
  },
  loadMoreCard: {
    borderRadius: 12,
    marginHorizontal: 20,
    marginBottom: 15,
  },
  loadMoreButton: {
    borderRadius: 8,
    paddingVertical: 12,
  },
  loadMoreText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailModalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 15,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  detailLoading: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  detailScroll: {
    maxHeight: 400,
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
  closeButton: {
    marginTop: 15,
    borderRadius: 8,
    paddingVertical: 12,
  },
});

TransactionHistoryComponent.displayName = 'TransactionHistory';

export const TransactionHistory = TransactionHistoryComponent;