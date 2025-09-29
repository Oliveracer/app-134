import React, { useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    SafeAreaView,
    StatusBar,
    Platform,
    Alert,
    Image,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';

interface NFTDetailPageProps {
    nftData?: {
        id: string;
        name: string;
        price: string;
        image_url?: string;
        sale_info: {
            is_active: boolean;
            has_supply: boolean;
        };
    };
}

export default function NFTDetailPage({ nftData }: NFTDetailPageProps) {
    const router = useRouter();
    const params = useLocalSearchParams();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';


    // 从路由参数获取NFT数据
    const nftFromParams = params.nftId ? {
        id: params.nftId as string,
        name: params.nftName as string || '创世生命徽章',
        price: params.nftPrice as string || '100.000',
        image_url: params.nftImageUrl as string || '',
        sale_info: {
            is_active: params.isActive === 'true',
            has_supply: params.hasSupply === 'true',
        },
    } : null;

    // 默认NFT数据（创世生命徽章）
    const defaultNFTData = {
        id: 'genesis-life-badge',
        name: '创世生命徽章',
        price: '100.000',
        image_url: '',
        sale_info: {
            is_active: true,
            has_supply: true,
        },
    };

    const nft = nftData || nftFromParams || defaultNFTData;

    const handleBuyNow = () => {
        // 直接跳转到NFT页面并触发购买流程
        router.push({
            pathname: '/(tabs)/nft',
            params: {
                action: 'purchase',
                nftId: nft.id,
                nftName: nft.name,
                nftPrice: nft.price,
                nftImageUrl: nft.image_url,
                isActive: nft.sale_info.is_active.toString(),
                hasSupply: nft.sale_info.has_supply.toString(),
            }
        });
    };

    const handleGoBack = () => {
        router.back();
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={24} color="#000000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>NFT</Text>
                <View style={styles.headerSpacer} />
            </View>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                {/* NFT Visual Section */}
                <View style={styles.nftVisualSection}>
                    <View style={styles.nftIconContainer}>
                        {/* NFT图标 */}
                        <View style={styles.nftIconWrapper}>
                            <Image
                                source={require('@/assets/img/6823.png')}
                                style={styles.nftIconImage}
                                resizeMode="contain"
                            />
                        </View>
                        {/* 展台 */}
                        <Image
                            source={require('@/assets/img/6824.png')}
                            style={styles.platformImage}
                            resizeMode="contain"
                        />
                    </View>
                </View>

                {/* NFT Information Section */}
                <View style={styles.nftInfoSection}>
                    <ThemedText style={styles.nftTitle}>{nft.name}</ThemedText>

                    <View style={styles.limitedTagContainer}>
                        <View style={styles.limitedTagWrapper}>
                            <LinearGradient
                                colors={['rgba(143, 242, 118, 1)', 'rgba(62, 255, 196, 1)']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.limitedTagLeft}
                            >
                                <ThemedText style={styles.limitedTagText}>限量</ThemedText>
                            </LinearGradient>
                            <View style={styles.limitedTagRight}>
                                <ThemedText style={styles.quantityText}>300份</ThemedText>
                            </View>
                        </View>
                    </View>

                    <ThemedText style={styles.benefitsHeading}>NFT的权益</ThemedText>

                    {/* Benefits List */}
                    <View style={styles.benefitsList}>
                        <View style={styles.benefitItem}>
                            <View style={styles.benefitIcon}>
                                <Ionicons name="checkmark" size={12} color="#18AD53" />
                            </View>
                            <ThemedText style={styles.benefitText}>免费领取智能健康挖矿手表</ThemedText>
                        </View>

                        <View style={styles.benefitItem}>
                            <View style={styles.benefitIcon}>
                                <Ionicons name="checkmark" size={12} color="#18AD53" />
                            </View>
                            <ThemedText style={styles.benefitText}>享平台VIP身份标识</ThemedText>
                        </View>

                        <View style={styles.benefitItem}>
                            <View style={styles.benefitIcon}>
                                <Ionicons name="checkmark" size={12} color="#18AD53" />
                            </View>
                            <ThemedText style={styles.benefitText}>优先参与C2C交易</ThemedText>
                        </View>

                        <View style={styles.benefitItem}>
                            <View style={styles.benefitIcon}>
                                <Ionicons name="checkmark" size={12} color="#18AD53" />
                            </View>
                            <ThemedText style={styles.benefitText}>优先参与平台后续生态活动</ThemedText>
                        </View>

                        <View style={styles.benefitItem}>
                            <View style={styles.benefitIcon}>
                                <Ionicons name="checkmark" size={12} color="#18AD53" />
                            </View>
                            <ThemedText style={styles.benefitText}>享平台更多功能使用权限及优惠</ThemedText>
                        </View>
                    </View>
                </View>
            </ScrollView>

            {/* Buy Now Button */}
            <View style={styles.bottomContainer}>
                <TouchableOpacity style={styles.buyButton} onPress={handleBuyNow}>
                    <ThemedText style={styles.buyButtonText}>立即购买</ThemedText>
                </TouchableOpacity>
            </View>

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 8,
        paddingTop: Platform.OS === 'ios' ? 50 : 20,
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000000',
    },
    headerSpacer: {
        width: 40,
    },
    scrollView: {
        flex: 1,
    },
    nftVisualSection: {
        height: 200,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 30,
        backgroundColor: '#FFFFFF',
    },
    nftIconContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    platformImage: {
        width: 280,
        height: 100,
        marginTop: 10,
    },
    nftIconWrapper: {
        width: 120,
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
    },
    nftIconImage: {
        width: 100,
        height: 100,
    },
    nftInfoSection: {
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    nftTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 12,
        color: '#1A202C',
    },
    limitedTagContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    limitedTagWrapper: {
        flexDirection: 'row',
        borderRadius: 6,
        overflow: 'hidden',
    },
    limitedTagLeft: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        justifyContent: 'center',
        alignItems: 'center',
    },
    limitedTagRight: {
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 12,
        paddingVertical: 4,
        justifyContent: 'center',
        alignItems: 'center',
    },
    limitedTagText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '600',
    },
    quantityText: {
        fontSize: 12,
        color: '#374151',
        fontWeight: '600',
    },
    benefitsHeading: {
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 16,
        color: '#1A202C',
    },
    benefitsList: {
        gap: 12,
        alignItems: 'center',
    },
    benefitItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'center',
        width: '100%',
        paddingHorizontal: 20,
    },
    benefitIcon: {
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: '#F0FDF4',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        marginTop: 2,
    },
    benefitText: {
        fontSize: 14,
        color: '#6B7280',
        flex: 1,
        textAlign: 'left',
    },
    bottomContainer: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        paddingBottom: Platform.OS === 'ios' ? 34 : 16,
        backgroundColor: '#FFFFFF',
    },
    buyButton: {
        backgroundColor: '#1A1A1A',
        borderRadius: 20,
        paddingVertical: 10,
        paddingHorizontal: 75,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 4,
        marginBottom: 40,
    },
    buyButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
});
