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
    Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useWallet } from '@/contexts/WalletContext';
import { Ionicons } from '@expo/vector-icons';

const API_BASE = 'https://iaskj.work/api';

interface ShippingAddress {
    id: number;
    walletAddress: string;
    recipientName: string;
    phoneNumber: string;
    country?: string;
    province?: string;
    city?: string;
    district?: string;
    addressDetail: string;
    postalCode?: string;
    remark?: string;
    isDefault: boolean;
    createdAt: string;
    updatedAt: string;
}

export default function ManageShippingAddressesPage() {
    const { currentAddress } = useWallet();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [addresses, setAddresses] = useState<ShippingAddress[]>([]);

    useEffect(() => {
        if (currentAddress) {
            loadAddresses();
        }
    }, [currentAddress]);

    const loadAddresses = async () => {
        try {
            setLoading(true);
            const response = await fetch(
                `${API_BASE}/shipping-addresses?wallet_address=${currentAddress}`
            );
            const data = await response.json();

            if (data.success) {
                setAddresses(data.data || []);
            } else {
                throw new Error(data.message || '获取收货地址失败');
            }
        } catch (error: any) {
            console.error('加载收货地址失败:', error);
            Alert.alert('错误', error.message || '加载收货地址失败');
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadAddresses();
        setRefreshing(false);
    };

    const handleSetDefault = async (addressId: number) => {
        try {
            const response = await fetch(`${API_BASE}/shipping-addresses/${addressId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    wallet_address: currentAddress,
                    is_default: true,
                }),
            });

            const data = await response.json();
            if (data.success) {
                Alert.alert('成功', '已设为默认地址');
                loadAddresses();
            } else {
                throw new Error(data.message || '设置默认地址失败');
            }
        } catch (error: any) {
            console.error('设置默认地址失败:', error);
            Alert.alert('错误', error.message || '设置默认地址失败');
        }
    };

    const handleDelete = (addressId: number) => {
        Alert.alert(
            '确认删除',
            '确定要删除这个收货地址吗？',
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '删除',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const response = await fetch(
                                `${API_BASE}/shipping-addresses/${addressId}?wallet_address=${currentAddress}`,
                                { method: 'DELETE' }
                            );

                            const data = await response.json();
                            if (data.success) {
                                Alert.alert('成功', '地址已删除');
                                loadAddresses();
                            } else {
                                throw new Error(data.message || '删除地址失败');
                            }
                        } catch (error: any) {
                            console.error('删除地址失败:', error);
                            Alert.alert('错误', error.message || '删除地址失败');
                        }
                    },
                },
            ]
        );
    };

    const handleAddNew = () => {
        router.push('/add-shipping-address');
    };

    const handleEdit = (address: ShippingAddress) => {
        router.push({
            pathname: '/edit-shipping-address',
            params: {
                id: address.id,
                recipientName: address.recipientName,
                phoneNumber: address.phoneNumber,
                country: address.country || '',
                province: address.province || '',
                city: address.city || '',
                district: address.district || '',
                addressDetail: address.addressDetail,
                postalCode: address.postalCode || '',
                remark: address.remark || '',
                isDefault: address.isDefault ? '1' : '0',
            },
        });
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>加载中...</Text>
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
                {addresses.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="location-outline" size={64} color="#C7C7CC" />
                        <Text style={styles.emptyText}>暂无收货地址</Text>
                        <TouchableOpacity style={styles.addFirstButton} onPress={handleAddNew}>
                            <Text style={styles.addFirstButtonText}>添加收货地址</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={styles.addressList}>
                        {addresses.map((address) => (
                            <View key={address.id} style={styles.addressCard}>
                                {/* 收货人信息 */}
                                <View style={styles.addressHeader}>
                                    <View style={styles.nameWithBadge}>
                                        <Text style={styles.recipientName}>{address.recipientName}</Text>
                                        {address.isDefault && (
                                            <View style={styles.defaultBadge}>
                                                <Text style={styles.defaultBadgeText}>默认</Text>
                                            </View>
                                        )}
                                    </View>
                                    <Text style={styles.phoneNumber}>{address.phoneNumber}</Text>
                                </View>

                                {/* 地址详情 */}
                                <Text style={styles.addressDetail}>
                                    {address.country && `${address.country} `}
                                    {address.province && `${address.province} `}
                                    {address.city && `${address.city} `}
                                    {address.district && `${address.district} `}
                                    {address.addressDetail}
                                </Text>

                                {address.postalCode && (
                                    <Text style={styles.postalCode}>邮编: {address.postalCode}</Text>
                                )}

                                {address.remark && (
                                    <Text style={styles.remark}>备注: {address.remark}</Text>
                                )}

                                {/* 操作按钮 */}
                                <View style={styles.addressActions}>
                                    <TouchableOpacity
                                        style={styles.actionButton}
                                        onPress={() => handleEdit(address)}
                                    >
                                        <Ionicons name="create-outline" size={16} color="#007AFF" />
                                        <Text style={styles.actionButtonText}>编辑</Text>
                                    </TouchableOpacity>

                                    {!address.isDefault && (
                                        <TouchableOpacity
                                            style={styles.actionButton}
                                            onPress={() => handleSetDefault(address.id)}
                                        >
                                            <Ionicons name="star-outline" size={16} color="#007AFF" />
                                            <Text style={styles.actionButtonText}>设为默认</Text>
                                        </TouchableOpacity>
                                    )}

                                    <TouchableOpacity
                                        style={[styles.actionButton, styles.deleteButton]}
                                        onPress={() => handleDelete(address.id)}
                                    >
                                        <Ionicons name="trash-outline" size={16} color="#FF3B30" />
                                        <Text style={[styles.actionButtonText, styles.deleteButtonText]}>
                                            删除
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))}
                    </View>
                )}

                <View style={{ height: 20 }} />
            </ScrollView>

            {/* 底部添加按钮 */}
            {addresses.length > 0 && (
                <View style={styles.bottomBar}>
                    <TouchableOpacity style={styles.addNewButton} onPress={handleAddNew}>
                        <Ionicons name="add-circle-outline" size={20} color="#fff" />
                        <Text style={styles.addNewButtonText}>添加新地址</Text>
                    </TouchableOpacity>
                </View>
            )}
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
    scrollView: {
        flex: 1,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 100,
    },
    emptyText: {
        marginTop: 16,
        fontSize: 16,
        color: '#8E8E93',
    },
    addFirstButton: {
        marginTop: 24,
        backgroundColor: '#007AFF',
        paddingHorizontal: 32,
        paddingVertical: 12,
        borderRadius: 8,
    },
    addFirstButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    addressList: {
        padding: 16,
    },
    addressCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    addressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    nameWithBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: 12,
    },
    recipientName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
        marginRight: 8,
    },
    defaultBadge: {
        backgroundColor: '#FF9500',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    defaultBadgeText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#fff',
    },
    phoneNumber: {
        fontSize: 14,
        color: '#8E8E93',
    },
    addressDetail: {
        fontSize: 14,
        color: '#3C3C43',
        lineHeight: 20,
        marginBottom: 8,
    },
    postalCode: {
        fontSize: 12,
        color: '#8E8E93',
        marginBottom: 4,
    },
    remark: {
        fontSize: 12,
        color: '#8E8E93',
        marginBottom: 12,
    },
    addressActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: '#F2F2F7',
        marginLeft: 8,
    },
    actionButtonText: {
        fontSize: 13,
        color: '#007AFF',
        marginLeft: 4,
    },
    deleteButton: {
        backgroundColor: '#FFF0F0',
    },
    deleteButtonText: {
        color: '#FF3B30',
    },
    bottomBar: {
        backgroundColor: '#fff',
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
    },
    addNewButton: {
        backgroundColor: '#007AFF',
        borderRadius: 8,
        paddingVertical: 14,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    addNewButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
        marginLeft: 6,
    },
});

