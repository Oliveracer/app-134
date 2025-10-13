import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Image,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    Alert,
} from 'react-native';
import { useWallet } from '@/contexts/WalletContext';
import { Ionicons } from '@expo/vector-icons';

const API_BASE = 'https://iaskj.work/api';

interface NFT {
    tokenId: string;
    orderNo: string;
    name: string;
    description: string;
    image: string;
    metadata: string;
    contractAddress: string;
    chain: string;
    mintTime: string;
    txHash: string;
    quantity: number;
    attributes?: Array<{ trait_type: string; value: string }>;
}

interface NFTData {
    walletAddress: string;
    total: number;
    orderCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    nfts: NFT[];
}

export default function MyNFTsPage() {
    const { currentAddress } = useWallet();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [nftData, setNftData] = useState<NFTData | null>(null);
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        if (currentAddress) {
            loadNFTs(1);
        }
    }, [currentAddress]);

    const loadNFTs = async (page: number) => {
        try {
            setLoading(page === 1);
            const url = `${API_BASE}/nfts/my-collection?wallet_address=${currentAddress}&page=${page}&page_size=10`;
            console.log('加载我的NFT:', url);

            const response = await fetch(url);
            const data = await response.json();

            console.log('我的NFT API响应:', data);

            if (data.success || data.code === 200) {
                console.log('NFT数据:', data.data);

                // 确保 data.data 包含必要的字段
                const nftData = data.data || {};
                const normalizedData: NFTData = {
                    walletAddress: nftData.walletAddress || currentAddress || '',
                    total: nftData.total || 0,
                    orderCount: nftData.orderCount || 0,
                    page: nftData.page || page,
                    pageSize: nftData.pageSize || 10,
                    totalPages: nftData.totalPages || 1,
                    nfts: Array.isArray(nftData.nfts) ? nftData.nfts : []
                };

                console.log('标准化后的NFT数据:', normalizedData);
                setNftData(normalizedData);
                setCurrentPage(page);
            } else {
                throw new Error(data.message || '获取NFT失败');
            }
        } catch (error: any) {
            console.error('加载NFT失败:', error);
            Alert.alert('错误', error.message || '加载NFT失败');
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadNFTs(1);
        setRefreshing(false);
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

    if (!nftData || nftData.nfts.length === 0) {
        return (
            <View style={styles.emptyContainer}>
                <Ionicons name="diamond-outline" size={64} color="#C7C7CC" />
                <Text style={styles.emptyText}>暂无NFT</Text>
                <Text style={styles.emptySubText}>去商城购买你的第一个NFT吧！</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* 统计信息 */}
            <View style={styles.statsBar}>
                <View style={styles.statItem}>
                    <Text style={styles.statValue}>{nftData.total}</Text>
                    <Text style={styles.statLabel}>NFT总数</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={styles.statValue}>{nftData.orderCount}</Text>
                    <Text style={styles.statLabel}>订单数</Text>
                </View>
            </View>

            <ScrollView
                style={styles.scrollView}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
            >
                {/* NFT列表 */}
                <View style={styles.nftGrid}>
                    {nftData.nfts.map((nft) => (
                        <View key={`${nft.orderNo}-${nft.tokenId}`} style={styles.nftCard}>
                            <Image source={{ uri: nft.image }} style={styles.nftImage} />
                            <View style={styles.nftInfo}>
                                <Text style={styles.nftName}>{nft.name}</Text>
                                <Text style={styles.nftTokenId}>Token ID: #{nft.tokenId}</Text>
                                {nft.quantity > 1 && (
                                    <View style={styles.quantityBadge}>
                                        <Text style={styles.quantityText}>
                                            批量购买 {nft.quantity}个
                                        </Text>
                                    </View>
                                )}
                                <Text style={styles.nftDate}>{formatDate(nft.mintTime)}</Text>
                            </View>
                        </View>
                    ))}
                </View>

                {/* 分页 */}
                {nftData.totalPages > 1 && (
                    <View style={styles.pagination}>
                        <TouchableOpacity
                            style={[
                                styles.pageButton,
                                currentPage === 1 && styles.pageButtonDisabled
                            ]}
                            onPress={() => loadNFTs(currentPage - 1)}
                            disabled={currentPage === 1}
                        >
                            <Ionicons
                                name="chevron-back"
                                size={20}
                                color={currentPage === 1 ? '#C7C7CC' : '#007AFF'}
                            />
                        </TouchableOpacity>

                        <Text style={styles.pageText}>
                            {currentPage} / {nftData.totalPages}
                        </Text>

                        <TouchableOpacity
                            style={[
                                styles.pageButton,
                                currentPage === nftData.totalPages && styles.pageButtonDisabled
                            ]}
                            onPress={() => loadNFTs(currentPage + 1)}
                            disabled={currentPage === nftData.totalPages}
                        >
                            <Ionicons
                                name="chevron-forward"
                                size={20}
                                color={currentPage === nftData.totalPages ? '#C7C7CC' : '#007AFF'}
                            />
                        </TouchableOpacity>
                    </View>
                )}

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
    statsBar: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginVertical: 12,
        borderRadius: 10,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 24,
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
    scrollView: {
        flex: 1,
    },
    nftGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        padding: 8,
    },
    nftCard: {
        width: '48%',
        backgroundColor: '#fff',
        borderRadius: 10,
        margin: '1%',
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    nftImage: {
        width: '100%',
        height: 160,
        resizeMode: 'cover',
    },
    nftInfo: {
        padding: 12,
    },
    nftName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#000',
        marginBottom: 4,
    },
    nftTokenId: {
        fontSize: 12,
        color: '#8E8E93',
        marginBottom: 4,
    },
    quantityBadge: {
        backgroundColor: '#007AFF',
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 2,
        alignSelf: 'flex-start',
        marginVertical: 4,
    },
    quantityText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#fff',
    },
    nftDate: {
        fontSize: 10,
        color: '#C7C7CC',
        marginTop: 4,
    },
    pagination: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: 16,
    },
    pageButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    pageButtonDisabled: {
        backgroundColor: '#F2F2F7',
    },
    pageText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#3C3C43',
        marginHorizontal: 20,
    },
});

