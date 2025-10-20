import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Circle } from 'react-native-svg';
import { useWallet } from '@/contexts/WalletContext';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import LoadingSpinner from '@/components/LoadingSpinner';
import {
  getMySellOrders,
  getMyBuyOrders,
  updateSellOrderStatus,
  updateBuyOrderStatus,
  editSellOrder,
  editBuyOrder,
  SellOrder,
  BuyOrder,
  OrderStatus,
  EditSellOrderParams,
  EditBuyOrderParams,
} from '@/utils/teamLeaderAds';
import EditAdModal from '@/components/EditAdModal';

type TabType = 'sell' | 'buy';

// 添加广告按钮图标
const AddIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path
      d="M6 12H17M11.5 7V17.5"
      stroke="#0A130F"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </Svg>
);

// 订单历史按钮图标
const OrderHistoryIcon = () => (
  <Svg width="15" height="16" viewBox="0 0 15 16" fill="none">
    <Path
      d="M5 15H1V1H13V6"
      stroke="#0A130F"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <Circle
      cx="10.5"
      cy="11.5"
      r="3.75"
      stroke="black"
      strokeWidth="1.5"
    />
    <Path
      d="M10 10.5V11.7857H11.2857"
      stroke="#0A130F"
      strokeLinecap="square"
    />
  </Svg>
);

export default function MyAdsScreen() {
  const router = useRouter();
  const { address } = useWallet();

  const [activeTab, setActiveTab] = useState<TabType>('sell');
  const [sellOrders, setSellOrders] = useState<SellOrder[]>([]);
  const [buyOrders, setBuyOrders] = useState<BuyOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // 编辑模态框状态
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingOrder, setEditingOrder] = useState<SellOrder | BuyOrder | null>(null);
  const [editingType, setEditingType] = useState<'sell' | 'buy'>('sell');

  // 获取卖单列表
  const fetchSellOrders = useCallback(async () => {
    if (!address) return;

    try {
      const result = await getMySellOrders(address, { status: 'all', limit: 50 });
      setSellOrders(result.data);
    } catch (error) {
      console.error('获取卖单列表失败:', error);
      Alert.alert('错误', error instanceof Error ? error.message : '获取卖单列表失败');
    }
  }, [address]);

  // 获取买单列表
  const fetchBuyOrders = useCallback(async () => {
    if (!address) return;

    try {
      const result = await getMyBuyOrders(address, { status: 'all', limit: 50 });
      setBuyOrders(result.data);
    } catch (error) {
      console.error('获取买单列表失败:', error);
      Alert.alert('错误', error instanceof Error ? error.message : '获取买单列表失败');
    }
  }, [address]);

  // 初始加载
  useEffect(() => {
    if (!address) return;

    const loadData = async () => {
      setLoading(true);
      try {
        if (activeTab === 'sell') {
          await fetchSellOrders();
        } else {
          await fetchBuyOrders();
        }
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [address, activeTab, fetchSellOrders, fetchBuyOrders]);

  // 下拉刷新
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (activeTab === 'sell') {
        await fetchSellOrders();
      } else {
        await fetchBuyOrders();
      }
    } finally {
      setRefreshing(false);
    }
  }, [activeTab, fetchSellOrders, fetchBuyOrders]);

  // 更新订单状态
  const handleUpdateStatus = async (
    orderId: string,
    currentStatus: OrderStatus,
    orderType: 'sell' | 'buy'
  ) => {
    if (!address) return;

    const isPaused = currentStatus === 'paused';
    const newStatus: 'listed' | 'paused' | 'cancelled' = isPaused ? 'listed' : 'paused';
    const action = isPaused ? '上架' : '下架';

    Alert.alert(
      `确认${action}`,
      `确定要${action}此广告吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: async () => {
            try {
              if (orderType === 'sell') {
                await updateSellOrderStatus(address, orderId, newStatus);
                await fetchSellOrders();
              } else {
                await updateBuyOrderStatus(address, orderId, newStatus);
                await fetchBuyOrders();
              }
              Alert.alert('成功', `广告已${action}`);
            } catch (error) {
              Alert.alert('错误', error instanceof Error ? error.message : `${action}失败`);
            }
          },
        },
      ]
    );
  };

  // 删除订单
  const handleDeleteOrder = async (orderId: string, orderType: 'sell' | 'buy') => {
    if (!address) return;

    Alert.alert(
      '确认删除',
      '确定要删除此广告吗？剩余资产将被退回钱包。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              if (orderType === 'sell') {
                await updateSellOrderStatus(address, orderId, 'cancelled', '用户删除');
                await fetchSellOrders();
              } else {
                await updateBuyOrderStatus(address, orderId, 'cancelled', '用户删除');
                await fetchBuyOrders();
              }
              Alert.alert('成功', '广告已删除');
            } catch (error) {
              Alert.alert('错误', error instanceof Error ? error.message : '删除失败');
            }
          },
        },
      ]
    );
  };

  // 打开编辑模态框
  const handleEditOrder = (order: SellOrder | BuyOrder, type: 'sell' | 'buy') => {
    setEditingOrder(order);
    setEditingType(type);
    setEditModalVisible(true);
  };

  // 保存编辑
  const handleSaveEdit = async (params: EditSellOrderParams | EditBuyOrderParams) => {
    if (!address || !editingOrder) return;

    try {
      if (editingType === 'sell') {
        await editSellOrder(address, editingOrder.id, params as EditSellOrderParams);
        await fetchSellOrders();
      } else {
        await editBuyOrder(address, editingOrder.id, params as EditBuyOrderParams);
        await fetchBuyOrders();
      }
      setEditModalVisible(false);
      Alert.alert('成功', '广告已更新');
    } catch (error) {
      Alert.alert('错误', error instanceof Error ? error.message : '更新失败');
    }
  };

  // 渲染状态标签
  const renderStatusBadge = (status: OrderStatus) => {
    const statusConfig: Record<OrderStatus, { label: string; color: string; bg: string }> = {
      listed: { label: '上架中', color: '#1890ff', bg: '#e6f7ff' },
      paused: { label: '已暂停', color: '#fa8c16', bg: '#fff7e6' },
      partially_filled: { label: '部分成交', color: '#52c41a', bg: '#f6ffed' },
      completed: { label: '已完成', color: '#8c8c8c', bg: '#f0f0f0' },
      cancelled: { label: '已取消', color: '#ff4d4f', bg: '#fff1f0' },
      expired: { label: '已过期', color: '#ff4d4f', bg: '#fff1f0' },
    };

    const config = statusConfig[status] || statusConfig.listed;

    return (
      <View style={[styles.statusBadge, { backgroundColor: config.bg }]}>
        <Text style={[styles.statusText, { color: config.color }]}>{config.label}</Text>
      </View>
    );
  };

  // 渲染卖单卡片
  const renderSellOrderCard = (order: SellOrder) => {
    const isActive = order.status === 'listed' || order.status === 'partially_filled';
    const isPaused = order.status === 'paused';
    const canEdit = ['listed', 'paused', 'partially_filled'].includes(order.status);
    const canToggle = ['listed', 'paused', 'partially_filled'].includes(order.status);
    const canDelete = ['listed', 'paused', 'partially_filled'].includes(order.status);
    const hasPendingTrades = parseFloat(order.pending_amount) > 0;

    return (
      <View key={order.id} style={styles.orderCard}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <Text style={styles.orderNo}>{order.order_no}</Text>
            {renderStatusBadge(order.status)}
          </View>
          <Text style={styles.assetBadge}>{order.asset_symbol}</Text>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>单价</Text>
              <Text style={styles.infoValue}>¥{order.price_per_lif}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>总量</Text>
              <Text style={styles.infoValue}>{order.lif_amount} {order.asset_symbol}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>剩余</Text>
              <Text style={styles.infoValue}>{order.remaining_amount}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>交易数</Text>
              <Text style={styles.infoValue}>{order.trade_count}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>限额</Text>
              <Text style={styles.infoValue}>
                ¥{order.min_trade_amount} - ¥{order.max_trade_amount}
              </Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>已售</Text>
              <Text style={styles.infoValue}>{order.sold_amount} {order.asset_symbol}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>已赚</Text>
              <Text style={styles.infoValue}>¥{order.earned_amount}</Text>
            </View>
          </View>

          {hasPendingTrades && (
            <View style={styles.warningBox}>
              <Ionicons name="warning" size={16} color="#fa8c16" />
              <Text style={styles.warningText}>
                有{order.pending_amount}个资产在交易中，暂时无法修改单价和删除
              </Text>
            </View>
          )}

          {order.description && (
            <View style={styles.descriptionBox}>
              <Text style={styles.descriptionText}>{order.description}</Text>
            </View>
          )}
        </View>

        <View style={styles.cardActions}>
          {canEdit && (
            <TouchableOpacity
              style={[styles.actionButton, styles.editButton]}
              onPress={() => handleEditOrder(order, 'sell')}
            >
              <Ionicons name="create-outline" size={16} color="#fff" />
              <Text style={styles.actionButtonText}>编辑</Text>
            </TouchableOpacity>
          )}

          {canToggle && (
            <TouchableOpacity
              style={[
                styles.actionButton,
                isPaused ? styles.resumeButton : styles.pauseButton,
              ]}
              onPress={() => handleUpdateStatus(order.id, order.status, 'sell')}
            >
              <Ionicons
                name={isPaused ? 'play-outline' : 'pause-outline'}
                size={16}
                color="#fff"
              />
              <Text style={styles.actionButtonText}>{isPaused ? '上架' : '下架'}</Text>
            </TouchableOpacity>
          )}

          {canDelete && !hasPendingTrades && (
            <TouchableOpacity
              style={[styles.actionButton, styles.deleteButton]}
              onPress={() => handleDeleteOrder(order.id, 'sell')}
            >
              <Ionicons name="trash-outline" size={16} color="#fff" />
              <Text style={styles.actionButtonText}>删除</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  // 渲染买单卡片
  const renderBuyOrderCard = (order: BuyOrder) => {
    const isActive = order.status === 'listed' || order.status === 'partially_filled';
    const isPaused = order.status === 'paused';
    const canEdit = ['listed', 'paused', 'partially_filled'].includes(order.status);
    const canToggle = ['listed', 'paused', 'partially_filled'].includes(order.status);
    const canDelete = ['listed', 'paused', 'partially_filled'].includes(order.status);
    const hasPendingTrades = parseFloat(order.pending_cny_amount) > 0;

    return (
      <View key={order.id} style={styles.orderCard}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <Text style={styles.orderNo}>{order.order_no}</Text>
            {renderStatusBadge(order.status)}
          </View>
          <Text style={styles.assetBadge}>{order.asset_symbol}</Text>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>收购价</Text>
              <Text style={styles.infoValue}>¥{order.price_per_lif}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>总金额</Text>
              <Text style={styles.infoValue}>¥{order.total_cny_amount}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>剩余</Text>
              <Text style={styles.infoValue}>¥{order.remaining_cny_amount}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>交易数</Text>
              <Text style={styles.infoValue}>{order.trade_count}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>限额</Text>
              <Text style={styles.infoValue}>
                ¥{order.min_trade_amount} - ¥{order.max_lif_amount ? `${order.max_lif_amount} ${order.asset_symbol}` : '不限'}
              </Text>
            </View>
          </View>

          {hasPendingTrades && (
            <View style={styles.warningBox}>
              <Ionicons name="warning" size={16} color="#fa8c16" />
              <Text style={styles.warningText}>
                有¥{order.pending_cny_amount}在交易中，暂时无法修改单价和删除
              </Text>
            </View>
          )}

          {order.description && (
            <View style={styles.descriptionBox}>
              <Text style={styles.descriptionText}>{order.description}</Text>
            </View>
          )}
        </View>

        <View style={styles.cardActions}>
          {canEdit && (
            <TouchableOpacity
              style={[styles.actionButton, styles.editButton]}
              onPress={() => handleEditOrder(order, 'buy')}
            >
              <Ionicons name="create-outline" size={16} color="#fff" />
              <Text style={styles.actionButtonText}>编辑</Text>
            </TouchableOpacity>
          )}

          {canToggle && (
            <TouchableOpacity
              style={[
                styles.actionButton,
                isPaused ? styles.resumeButton : styles.pauseButton,
              ]}
              onPress={() => handleUpdateStatus(order.id, order.status, 'buy')}
            >
              <Ionicons
                name={isPaused ? 'play-outline' : 'pause-outline'}
                size={16}
                color="#fff"
              />
              <Text style={styles.actionButtonText}>{isPaused ? '上架' : '下架'}</Text>
            </TouchableOpacity>
          )}

          {canDelete && !hasPendingTrades && (
            <TouchableOpacity
              style={[styles.actionButton, styles.deleteButton]}
              onPress={() => handleDeleteOrder(order.id, 'buy')}
            >
              <Ionicons name="trash-outline" size={16} color="#fff" />
              <Text style={styles.actionButtonText}>删除</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  if (!address) {
    return (
      <ThemedView style={styles.container}>
        <Stack.Screen options={{ title: '我的广告' }} />
        <View style={styles.emptyContainer}>
          <Ionicons name="wallet-outline" size={64} color="#ccc" />
          <Text style={styles.emptyText}>请先连接钱包</Text>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen
        options={{
          title: '我的广告',
          headerRight: () => (
            <View style={styles.headerButtons}>
              <TouchableOpacity
                onPress={() => router.push('/publish-ad')}
                style={styles.headerButton}
              >
                <AddIcon />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  // TODO: 导航到订单历史页面
                  Alert.alert('提示', '订单历史功能开发中');
                }}
                style={styles.headerButton}
              >
                <OrderHistoryIcon />
              </TouchableOpacity>
            </View>
          ),
        }}
      />

      {/* 标签切换 */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'sell' && styles.activeTab]}
          onPress={() => setActiveTab('sell')}
        >
          <Text style={[styles.tabText, activeTab === 'sell' && styles.activeTabText]}>
            我的卖单
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'buy' && styles.activeTab]}
          onPress={() => setActiveTab('buy')}
        >
          <Text style={[styles.tabText, activeTab === 'buy' && styles.activeTabText]}>
            我的买单
          </Text>
        </TouchableOpacity>
      </View>

      {/* 列表 */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <LoadingSpinner />
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {activeTab === 'sell' ? (
            sellOrders.length > 0 ? (
              sellOrders.map(renderSellOrderCard)
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons name="document-outline" size={64} color="#ccc" />
                <Text style={styles.emptyText}>暂无卖单</Text>
                <TouchableOpacity
                  style={styles.createButton}
                  onPress={() => router.push('/publish-ad')}
                >
                  <Text style={styles.createButtonText}>发布卖单</Text>
                </TouchableOpacity>
              </View>
            )
          ) : buyOrders.length > 0 ? (
            buyOrders.map(renderBuyOrderCard)
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-outline" size={64} color="#ccc" />
              <Text style={styles.emptyText}>暂无买单</Text>
              <TouchableOpacity
                style={styles.createButton}
                onPress={() => router.push('/publish-ad')}
              >
                <Text style={styles.createButtonText}>发布买单</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      )}

      {/* 编辑模态框 */}
      <EditAdModal
        visible={editModalVisible}
        order={editingOrder}
        orderType={editingType}
        onClose={() => setEditModalVisible(false)}
        onSave={handleSaveEdit}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginRight: 8,
  },
  headerButton: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 2,
    borderBottomColor: '#e5e5e5',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#8b5cf6',
  },
  tabText: {
    fontSize: 16,
    color: '#666',
  },
  activeTabText: {
    color: '#8b5cf6',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    color: '#999',
  },
  createButton: {
    marginTop: 20,
    paddingHorizontal: 32,
    paddingVertical: 12,
    backgroundColor: '#8b5cf6',
    borderRadius: 8,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  orderCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderNo: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  assetBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  cardBody: {
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: '#fff7e6',
    borderRadius: 8,
    marginTop: 8,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    color: '#fa8c16',
  },
  descriptionBox: {
    marginTop: 8,
    padding: 12,
    backgroundColor: '#fafafa',
    borderRadius: 8,
  },
  descriptionText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  editButton: {
    backgroundColor: '#1890ff',
  },
  pauseButton: {
    backgroundColor: '#fa8c16',
  },
  resumeButton: {
    backgroundColor: '#52c41a',
  },
  deleteButton: {
    backgroundColor: '#ff4d4f',
  },
});
