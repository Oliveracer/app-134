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
import { router } from 'expo-router';
import { useWallet } from '@/contexts/WalletContext';
import { Ionicons } from '@expo/vector-icons';

const API_BASE = 'https://iaskj.work/api';

interface NFTProduct {
    id: number;
    name: string;
    description: string;
    image: string;
    price: string;
    currency: string;
    isOnSale: boolean;
    available: boolean;
    rewards: {
        nft?: { type: string; contractAddress: string };
        isa?: { amount: string; symbol: string };
        lif?: { amount: string; symbol: string };
    };
    supply: {
        total: number;
        sold: number;
        remaining: number;
    };
}

export default function NFTMallPage() {
    const { currentAddress } = useWallet();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [products, setProducts] = useState<NFTProduct[]>([]);

    useEffect(() => {
        loadProducts();
    }, []);

    const loadProducts = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE}/nfts/products`);
            const data = await response.json();
            if (data.success) {
                // 将单个产品包装成数组，以支持未来的多产品列表
                setProducts([data.data.product]);
            } else {
                throw new Error(data.message || '获取产品信息失败');
            }
        } catch (error: any) {
            console.error('加载产品失败:', error);
            Alert.alert('错误', error.message || '加载产品信息失败');
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadProducts();
        setRefreshing(false);
    };

    const handleProductClick = (product: NFTProduct) => {
        // 跳转到产品详情页
        router.push({
            pathname: '/travel-nft',
            params: {
                from: 'nft-mall',
                productId: product.id.toString()
            }
        });
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>加载商品中...</Text>
            </View>
        );
    }

    if (products.length === 0) {
        return (
            <View style={styles.emptyContainer}>
                <Ionicons name="cart-outline" size={64} color="#C7C7CC" />
                <Text style={styles.emptyText}>暂无商品</Text>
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
                {/* 双列瀑布流布局 */}
                <View style={styles.productsGrid}>
                    {products.map((product) => (
                        <TouchableOpacity
                            key={product.id}
                            style={styles.productCard}
                            onPress={() => handleProductClick(product)}
                            activeOpacity={0.8}
                        >
                            {/* 产品图片 */}
                            <Image source={{ uri: product.image }} style={styles.productImage} />

                            {/* 售罄标记 */}
                            {!product.available && (
                                <View style={styles.soldOutBadge}>
                                    <Text style={styles.soldOutText}>已售罄</Text>
                                </View>
                            )}

                            {/* 产品信息 */}
                            <View style={styles.productInfo}>
                                <Text style={styles.productName} numberOfLines={2}>
                                    {product.name}
                                </Text>

                                <View style={styles.priceRow}>
                                    <Image
                                        source={require('@/assets/pic/usdt.png')}
                                        style={styles.usdtIcon}
                                    />
                                    <Text style={styles.priceValue}>
                                        {parseFloat(product.price).toFixed(2)}
                                    </Text>
                                    <Text style={styles.currencyText}>{product.currency}</Text>
                                </View>

                                <View style={styles.stockRow}>
                                    <Ionicons name="cube-outline" size={14} color="#8E8E93" />
                                    <Text style={styles.stockText}>
                                        剩余 {product.supply.remaining}
                                    </Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>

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
    },
    emptyText: {
        marginTop: 16,
        fontSize: 16,
        color: '#8E8E93',
    },
    scrollView: {
        flex: 1,
    },
    productsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        padding: 8,
    },
    productCard: {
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
    productImage: {
        width: '100%',
        height: 180,
        resizeMode: 'cover',
    },
    soldOutBadge: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    soldOutText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#fff',
    },
    productInfo: {
        padding: 12,
    },
    productName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#000',
        marginBottom: 8,
        minHeight: 38,
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
        gap: 4,
        flexWrap: 'wrap',
    },
    usdtIcon: {
        width: 16,
        height: 16,
        resizeMode: 'contain',
    },
    priceValue: {
        fontSize: 15,
        fontWeight: '700',
        color: '#34C759',
        flexShrink: 0,
    },
    currencyText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#34C759',
        marginLeft: 2,
    },
    stockRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    stockText: {
        fontSize: 12,
        color: '#8E8E93',
        marginLeft: 4,
    },
});

