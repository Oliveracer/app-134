import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    Alert,
} from 'react-native';
import { useWallet } from '@/contexts/WalletContext';
import { Ionicons } from '@expo/vector-icons';

const API_BASE = 'https://iaskj.work/api';

interface Order {
    orderNo: string;
    amount: string;
    paymentStatus: string;
    orderStatus: string;
    quantity: number;
    shippingName: string;
    shippingPhone: string;
    shippingAddress: string;
    createdAt: string;
    paymentTxHash?: string;
}

const getStatusText = (status: string): string => {
    const statusMap: Record<string, string> = {
        'created': '待支付',
        'paid': '已支付',
        'processing': '处理中',
        'completed': '已完成',
        'cancelled': '已取消',
        'failed': '失败',
    };
    return statusMap[status] || status;
};

const getStatusColor = (status: string): string => {
    const colorMap: Record<string, string> = {
        'created': '#F59E0B',
        'paid': '#3B82F6',
        'processing': '#10B981',
        'completed': '#10B981',
        'cancelled': '#6B7280',
        'failed': '#EF4444',
    };
    return colorMap[status] || '#6B7280';
};

export default function OrdersPage() {
    const { currentAddress } = useWallet();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [orders, setOrders] = useState<Order[]>([]); // 确保初始值是空数组

    useEffect(() => {
        if (currentAddress) {
            loadOrders();
        } else {
            setLoading(false);
            setOrders([]);
        }
    }, [currentAddress]);

    const loadOrders = async () => {
        try {
            setLoading(true);
            const url = `${API_BASE}/orders?wallet_address=${currentAddress}&page=1&page_size=50`;
            console.log('加载订单:', url);
            console.log('钱包地址:', currentAddress);

            const response = await fetch(url);
            const data = await response.json();

            console.log('订单API响应:', JSON.stringify(data, null, 2));

            if (data.success || data.code === 200) {
                // 处理不同的数据结构 - 参考 testbuy.html 的实现
                let ordersList = [];

                if (Array.isArray(data.data)) {
                    // 如果 data.data 直接是数组
                    ordersList = data.data;
                } else if (data.data && Array.isArray(data.data.items)) {
                    // 如果 data.data.items 是数组（标准格式）
                    ordersList = data.data.items;
                } else if (data.data && Array.isArray(data.data.orders)) {
                    // 如果 data.data.orders 是数组
                    ordersList = data.data.orders;
                } else if (data.data && data.data.list) {
                    // 如果 data.data.list 是数组
                    ordersList = data.data.list;
                }

                // 标准化订单数据字段
                const normalizedOrders = ordersList.map((order: any) => ({
                    orderNo: String(order.order_no || order.orderNo || ''),
                    amount: String(order.amount || order.totalAmount || '0'),
                    paymentStatus: String(order.payment_status || order.paymentStatus || 'pending'),
                    orderStatus: String(order.order_status || order.orderStatus || 'created'),
                    quantity: Number(order.quantity) || 1,
                    shippingName: String(order.shipping_name || order.shippingName || ''),
                    shippingPhone: String(order.shipping_phone || order.shippingPhone || ''),
                    shippingAddress: String(order.shipping_address || order.shippingAddress || ''),
                    createdAt: String(order.created_at || order.createdAt || ''),
                    paymentTxHash: order.payment_tx_hash || order.paymentTxHash || undefined,
                }));

                console.log('解析后的订单列表:', normalizedOrders);
                setOrders(normalizedOrders);
            } else {
                throw new Error(data.message || '获取订单失败');
            }
        } catch (error: any) {
            console.error('加载订单失败:', error);
            // 不显示Alert，只在控制台记录
            console.error('错误详情:', error.message);
            setOrders([]); // 设置为空数组，避免 undefined
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadOrders();
        setRefreshing(false);
    };

    const handleCancelOrder = async (orderNo: string) => {
        Alert.alert(
            '取消订单',
            '确定要取消这个订单吗？',
            [
                { text: '不取消', style: 'cancel' },
                {
                    text: '确定取消',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const response = await fetch(
                                `${API_BASE}/orders/${orderNo}/cancel`,
                                {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                        wallet_address: currentAddress,
                                    }),
                                }
                            );
                            const data = await response.json();

                            if (data.success || data.code === 200) {
                                Alert.alert('成功', '订单已取消');
                                await loadOrders(); // 重新加载订单列表
                            } else {
                                throw new Error(data.message || '取消订单失败');
                            }
                        } catch (error: any) {
                            console.error('取消订单失败:', error);
                            Alert.alert('错误', error.message || '取消订单失败');
                        }
                    },
                },
            ]
        );
    };

    const formatDate = (isoString: string) => {
        const date = new Date(isoString);
        return date.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    if (!currentAddress) {
        return (
            <View style={styles.emptyContainer}>
                <Ionicons name="wallet-outline" size={64} color="#C7C7CC" />
                <Text style={styles.emptyText}>请先连接钱包</Text>
            </View>
        );
    }

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>加载中...</Text>
            </View>
        );
    }

    if (orders.length === 0) {
        return (
            <View style={styles.emptyContainer}>
                <Ionicons name="receipt-outline" size={64} color="#C7C7CC" />
                <Text style={styles.emptyText}>暂无订单</Text>
                <Text style={styles.emptySubText}>去商城购买NFT吧！</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView
                style={styles.scrollView}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
            >
                {orders.map((order) => {
                    const statusText = getStatusText(order.orderStatus);
                    const statusColor = getStatusColor(order.orderStatus);
                    const canCancel = order.orderStatus === 'created' && order.paymentStatus !== 'confirmed';

                    return (
                        <View key={order.orderNo} style={styles.orderCard}>
                            {/* 订单头部 */}
                            <View style={styles.orderHeader}>
                                <Text style={styles.orderNo} numberOfLines={1}>
                                    {order.orderNo.slice(0, 20)}...
                                </Text>
                                <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
                                    <Text style={styles.statusText}>{statusText}</Text>
                                </View>
                            </View>

                            {/* 订单详情 */}
                            <View style={styles.orderBody}>
                                <View style={styles.orderRow}>
                                    <Text style={styles.orderLabel}>购买数量</Text>
                                    <Text style={styles.orderValue}>{order.quantity || 1} 个</Text>
                                </View>
                                <View style={styles.orderRow}>
                                    <Text style={styles.orderLabel}>支付金额</Text>
                                    <Text style={styles.orderPrice}>{order.amount || '0'} USDT</Text>
                                </View>
                                <View style={styles.orderRow}>
                                    <Text style={styles.orderLabel}>收货人</Text>
                                    <Text style={styles.orderValue}>
                                        {order.shippingName || '-'} {order.shippingPhone || '-'}
                                    </Text>
                                </View>
                                <View style={styles.orderRow}>
                                    <Text style={styles.orderLabel}>收货地址</Text>
                                    <Text style={styles.orderAddress} numberOfLines={2}>
                                        {order.shippingAddress || '-'}
                                    </Text>
                                </View>
                                <View style={styles.orderRow}>
                                    <Text style={styles.orderLabel}>下单时间</Text>
                                    <Text style={styles.orderDate}>
                                        {order.createdAt ? formatDate(order.createdAt) : '-'}
                                    </Text>
                                </View>

                                {order.paymentTxHash && (
                                    <View style={styles.txHashRow}>
                                        <Text style={styles.txHashLabel}>交易哈希:</Text>
                                        <Text style={styles.txHash} numberOfLines={1}>
                                            {order.paymentTxHash.slice(0, 10)}...{order.paymentTxHash.slice(-8)}
                                        </Text>
                                    </View>
                                )}
                            </View>

                            {/* 取消订单按钮 */}
                            {canCancel && (
                                <View style={styles.orderActions}>
                                    <TouchableOpacity
                                        style={styles.cancelButton}
                                        onPress={() => handleCancelOrder(order.orderNo)}
                                    >
                                        <Ionicons name="close-circle-outline" size={18} color="#EF4444" />
                                        <Text style={styles.cancelButtonText}>取消订单</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    );
                })}

                <View style={{ height: 20 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F2F2F7',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F2F2F7',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: '#8E8E93',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F2F2F7',
        padding: 20,
    },
    emptyText: {
        marginTop: 16,
        fontSize: 18,
        fontWeight: '600',
        color: '#3C3C43',
    },
    emptySubText: {
        marginTop: 8,
        fontSize: 14,
        color: '#8E8E93',
    },
    scrollView: {
        flex: 1,
    },
    orderCard: {
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginTop: 12,
        borderRadius: 10,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    orderHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 12,
        backgroundColor: '#F9F9F9',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E5EA',
    },
    orderNo: {
        flex: 1,
        fontSize: 12,
        color: '#8E8E93',
        marginRight: 8,
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#fff',
    },
    orderBody: {
        padding: 12,
    },
    orderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginVertical: 6,
    },
    orderLabel: {
        fontSize: 14,
        color: '#8E8E93',
        width: 70,
    },
    orderValue: {
        flex: 1,
        fontSize: 14,
        color: '#3C3C43',
        textAlign: 'right',
    },
    orderPrice: {
        flex: 1,
        fontSize: 16,
        fontWeight: '700',
        color: '#FF3B30',
        textAlign: 'right',
    },
    orderAddress: {
        flex: 1,
        fontSize: 13,
        color: '#3C3C43',
        textAlign: 'right',
    },
    orderDate: {
        flex: 1,
        fontSize: 12,
        color: '#8E8E93',
        textAlign: 'right',
    },
    txHashRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
    },
    txHashLabel: {
        fontSize: 12,
        color: '#8E8E93',
        marginRight: 8,
    },
    txHash: {
        flex: 1,
        fontSize: 11,
        fontFamily: 'Courier',
        color: '#007AFF',
    },
    orderActions: {
        padding: 12,
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
    },
    cancelButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FEE2E2',
        borderRadius: 8,
        padding: 10,
        gap: 6,
    },
    cancelButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#EF4444',
    },
});

