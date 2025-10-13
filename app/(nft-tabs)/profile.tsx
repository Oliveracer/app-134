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
    Clipboard,
    Image,
} from 'react-native';
import { router } from 'expo-router';
import { useWallet } from '@/contexts/WalletContext';
import { Ionicons } from '@expo/vector-icons';

const API_BASE = 'https://iaskj.work/api';

interface UserProfile {
    walletAddress: string;
    inviteCode: string;
    avatar: string;
    referrerAddress: string | null;
    referrerInviteCode: string | null;
    isTotalCodeUser: boolean;
    referralSummary: {
        directCount: number;
        umbrellaCount: number;
        totalCommission: string;
    };
}

export default function ProfilePage() {
    const { currentAddress, walletConnected } = useWallet();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [profile, setProfile] = useState<UserProfile | null>(null);

    useEffect(() => {
        if (currentAddress) {
            loadProfile();
        }
    }, [currentAddress]);

    // 组件挂载时立即加载
    useEffect(() => {
        if (currentAddress) {
            loadProfile();
        }
    }, []);

    const loadProfile = async () => {
        try {
            setLoading(true);
            const response = await fetch(
                `${API_BASE}/users/profile?wallet_address=${currentAddress}`
            );
            const data = await response.json();

            if (data.success) {
                setProfile(data.data);
            } else {
                throw new Error(data.message || '获取用户信息失败');
            }
        } catch (error: any) {
            console.error('加载用户信息失败:', error);
            Alert.alert('错误', error.message || '加载用户信息失败');
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadProfile();
        setRefreshing(false);
    };

    const copyToClipboard = (text: string, label: string) => {
        Clipboard.setString(text);
        Alert.alert('复制成功', `${label}已复制到剪贴板`);
    };

    const handleManageAddresses = () => {
        router.push('/manage-shipping-addresses');
    };

    // 移除钱包连接检查，直接显示加载或数据

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>加载中...</Text>
            </View>
        );
    }

    if (!profile) {
        return (
            <View style={styles.emptyContainer}>
                <Ionicons name="alert-circle-outline" size={64} color="#C7C7CC" />
                <Text style={styles.emptyText}>加载失败</Text>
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
                {/* 用户信息卡片 */}
                <View style={styles.profileCard}>
                    <View style={styles.avatarContainer}>
                        {profile.avatar ? (
                            <Image
                                source={{ uri: profile.avatar }}
                                style={styles.avatarImage}
                            />
                        ) : (
                            <Ionicons name="person-circle" size={80} color="#007AFF" />
                        )}
                    </View>

                    <TouchableOpacity
                        style={styles.addressRow}
                        onPress={() => copyToClipboard(profile.walletAddress, '钱包地址')}
                    >
                        <Text style={styles.addressLabel}>钱包地址</Text>
                        <View style={styles.addressValue}>
                            <Text style={styles.address}>
                                {profile.walletAddress.slice(0, 6)}...{profile.walletAddress.slice(-4)}
                            </Text>
                            <Ionicons name="copy-outline" size={16} color="#007AFF" />
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.inviteRow}
                        onPress={() => copyToClipboard(profile.inviteCode, '邀请码')}
                    >
                        <Text style={styles.inviteLabel}>我的邀请码</Text>
                        <View style={styles.inviteValue}>
                            <Text style={styles.inviteCode}>{profile.inviteCode}</Text>
                            <Ionicons name="copy-outline" size={16} color="#007AFF" />
                        </View>
                    </TouchableOpacity>
                </View>

                {/* 推荐统计 */}
                <View style={styles.statsCard}>
                    <Text style={styles.cardTitle}>推荐统计</Text>

                    <View style={styles.statsGrid}>
                        <View style={styles.statBox}>
                            <Text style={styles.statValue}>{profile.referralSummary.directCount}</Text>
                            <Text style={styles.statLabel}>直推人数</Text>
                        </View>

                        <View style={styles.statDivider} />

                        <View style={styles.statBox}>
                            <Text style={styles.statValue}>{profile.referralSummary.umbrellaCount}</Text>
                            <Text style={styles.statLabel}>团队人数</Text>
                        </View>
                    </View>

                    <View style={styles.commissionBox}>
                        <Text style={styles.commissionLabel}>累计佣金</Text>
                        <Text style={styles.commissionValue}>
                            {parseFloat(profile.referralSummary.totalCommission).toFixed(2)} USDT
                        </Text>
                    </View>
                </View>

                {/* 功能菜单 */}
                <View style={styles.menuCard}>
                    <TouchableOpacity
                        style={styles.menuItem}
                        onPress={handleManageAddresses}
                    >
                        <View style={styles.menuLeft}>
                            <Ionicons name="location" size={22} color="#007AFF" />
                            <Text style={styles.menuText}>收货地址管理</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
                    </TouchableOpacity>

                    <View style={styles.menuDivider} />

                    <TouchableOpacity
                        style={styles.menuItem}
                        onPress={() => {
                            Alert.alert(
                                '推荐关系',
                                profile.referrerInviteCode
                                    ? `您的推荐人邀请码: ${profile.referrerInviteCode}`
                                    : '您是直接用户（无推荐人）'
                            );
                        }}
                    >
                        <View style={styles.menuLeft}>
                            <Ionicons name="people" size={22} color="#34C759" />
                            <Text style={styles.menuText}>推荐关系</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
                    </TouchableOpacity>
                </View>

                {/* 推荐人信息（如果有） */}
                {profile.referrerInviteCode && (
                    <View style={styles.referrerCard}>
                        <Text style={styles.referrerTitle}>推荐人信息</Text>
                        <View style={styles.referrerRow}>
                            <Text style={styles.referrerLabel}>邀请码</Text>
                            <Text style={styles.referrerValue}>{profile.referrerInviteCode}</Text>
                        </View>
                        {profile.referrerAddress && (
                            <View style={styles.referrerRow}>
                                <Text style={styles.referrerLabel}>地址</Text>
                                <Text style={styles.referrerValue}>
                                    {profile.referrerAddress.slice(0, 10)}...{profile.referrerAddress.slice(-8)}
                                </Text>
                            </View>
                        )}
                    </View>
                )}

                <View style={{ height: 40 }} />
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
    scrollView: {
        flex: 1,
    },
    profileCard: {
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginTop: 16,
        borderRadius: 12,
        padding: 20,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    avatarContainer: {
        marginBottom: 16,
        width: 80,
        height: 80,
        borderRadius: 40,
        overflow: 'hidden',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
        borderRadius: 40,
    },
    addressRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
    },
    addressLabel: {
        fontSize: 14,
        color: '#8E8E93',
    },
    addressValue: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    address: {
        fontSize: 14,
        fontWeight: '500',
        color: '#3C3C43',
        marginRight: 8,
    },
    inviteRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
    },
    inviteLabel: {
        fontSize: 14,
        color: '#8E8E93',
    },
    inviteValue: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    inviteCode: {
        fontSize: 16,
        fontWeight: '700',
        color: '#007AFF',
        marginRight: 8,
    },
    statsCard: {
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginTop: 12,
        borderRadius: 12,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
        marginBottom: 16,
    },
    statsGrid: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    statBox: {
        flex: 1,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 28,
        fontWeight: '700',
        color: '#007AFF',
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 12,
        color: '#8E8E93',
    },
    statDivider: {
        width: 1,
        backgroundColor: '#E5E5EA',
        marginHorizontal: 16,
    },
    commissionBox: {
        backgroundColor: '#F9F9F9',
        borderRadius: 8,
        padding: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    commissionLabel: {
        fontSize: 14,
        color: '#8E8E93',
    },
    commissionValue: {
        fontSize: 20,
        fontWeight: '700',
        color: '#34C759',
    },
    menuCard: {
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginTop: 12,
        borderRadius: 12,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    menuItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
    },
    menuLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    menuText: {
        fontSize: 15,
        color: '#000',
        marginLeft: 12,
    },
    menuDivider: {
        height: 1,
        backgroundColor: '#E5E5EA',
        marginLeft: 50,
    },
    referrerCard: {
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginTop: 12,
        borderRadius: 12,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    referrerTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#000',
        marginBottom: 12,
    },
    referrerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginVertical: 6,
    },
    referrerLabel: {
        fontSize: 13,
        color: '#8E8E93',
    },
    referrerValue: {
        fontSize: 13,
        fontWeight: '500',
        color: '#3C3C43',
    },
});

