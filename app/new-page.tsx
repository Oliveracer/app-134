import React, { useState } from 'react';
import { View, StyleSheet, Dimensions, ScrollView, TouchableOpacity, FlatList } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path } from 'react-native-svg';
import BottomNavigation from '@/components/BottomNavigation';

const { width, height } = Dimensions.get('window');

const ClockIcon = () => (
    <Svg width="20" height="20" viewBox="0 0 16 16" fill="none">
        <Path d="M7 3L10 3" stroke="#919191" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx="8" cy="8" r="3.6" stroke="#919191" strokeWidth="0.8" />
        <Path d="M10.5 5L11.5 4" stroke="#919191" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M8 6V8L9 9" stroke="#919191" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

export default function C2CPage() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [activeTab, setActiveTab] = useState<'buy' | 'sell'>('sell');

    // 模拟数据
    const sellOffers = [
        {
            id: '1',
            username: 'User-01a11',
            volume: '6366',
            successRate: '100.00%',
            price: '¥7.08',
            currency: 'Lif',
            limit: '160-11099 Lif',
            available: '¥152',
            paymentMethod: '支付宝',
            validity: '15分钟'
        },
        {
            id: '2',
            username: 'User-02b22',
            volume: '5421',
            successRate: '98.50%',
            price: '¥7.12',
            currency: 'Lif',
            limit: '200-8000 Lif',
            available: '¥200',
            paymentMethod: '微信支付',
            validity: '20分钟'
        },
        {
            id: '3',
            username: 'User-03c33',
            volume: '7890',
            successRate: '99.20%',
            price: '¥7.05',
            currency: 'Lif',
            limit: '100-12000 Lif',
            available: '¥180',
            paymentMethod: '银行卡',
            validity: '10分钟'
        }
    ];

    const renderSellOffer = ({ item }: { item: any }) => (
        <View style={styles.offerCard}>
            {/* 第一行：头像+昵称（左） + 钟表图标+时间（右） */}
            <View style={styles.row1}>
                <View style={styles.userInfo}>
                    <View style={styles.avatar} />
                    <ThemedText style={styles.username}>{item.username}</ThemedText>
                </View>
                <View style={styles.timeInfo}>
                    <ClockIcon />
                    <ThemedText style={styles.timeText}>{item.validity}</ThemedText>
                </View>
            </View>

            {/* 第二行：成交量+数据+百分比 */}
            <View style={styles.row2}>
                <ThemedText style={styles.volumeText}>
                    成交量 <ThemedText style={styles.volumeData}>{item.volume}</ThemedText> <ThemedText style={styles.volumePercent}>{item.successRate}</ThemedText>
                </ThemedText>
            </View>

            {/* 第三行：价格信息 */}
            <View style={styles.row3}>
                <ThemedText style={styles.priceSymbol}>¥</ThemedText>
                <ThemedText style={styles.priceValue}>{item.price.split('¥')[1]}</ThemedText>
                <ThemedText style={styles.priceSlash}>/</ThemedText>
                <ThemedText style={styles.priceUnit}>{item.currency}</ThemedText>
            </View>

            {/* 第四行：限额信息 */}
            <View style={styles.row4}>
                <ThemedText style={styles.limitText}>
                    限额 <ThemedText style={styles.limitData}>{item.limit.split(' ')[0]}</ThemedText> <ThemedText style={styles.limitUnit}>{item.currency}</ThemedText>
                </ThemedText>
            </View>

            {/* 第五行：可用金额+支付方式（左） + 卖出按钮（右） */}
            <View style={styles.row5}>
                <View style={styles.leftSection}>
                    <View style={styles.availableSection}>
                        <ThemedText style={styles.availableText}>
                            可用 <ThemedText style={styles.availableSymbol}>¥</ThemedText><ThemedText style={styles.availableData}>{item.available.split('¥')[1]}</ThemedText>
                        </ThemedText>
                    </View>
                    <View style={styles.paymentSection}>
                        <View style={styles.paymentIndicator} />
                        <ThemedText style={styles.paymentText}>{item.paymentMethod}</ThemedText>
                    </View>
                </View>
                <TouchableOpacity style={styles.sellButton}>
                    <ThemedText style={styles.sellButtonText}>卖出</ThemedText>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <ThemedView style={styles.container}>
            {/* 顶部导航栏 */}
            <View style={styles.topNav}>
                <TouchableOpacity style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#000" />
                </TouchableOpacity>
                <ThemedText style={styles.navTitle}>C2C</ThemedText>
            </View>

            {/* 买入/卖出切换 */}
            <View style={styles.toggleContainer}>
                <TouchableOpacity
                    style={[styles.toggleButton, activeTab === 'buy' && styles.toggleButtonActive]}
                    onPress={() => setActiveTab('buy')}
                >
                    <ThemedText style={[styles.toggleText, activeTab === 'buy' && styles.toggleTextActive]}>
                        买入
                    </ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.toggleButton, activeTab === 'sell' && styles.toggleButtonActive]}
                    onPress={() => setActiveTab('sell')}
                >
                    <ThemedText style={[styles.toggleText, activeTab === 'sell' && styles.toggleTextActive]}>
                        卖出
                    </ThemedText>
                </TouchableOpacity>
            </View>

            {/* 筛选栏 */}
            <View style={styles.filterBar}>
                <TouchableOpacity style={styles.filterItem}>
                    <ThemedText style={styles.filterText}>支付方式</ThemedText>
                    <Ionicons name="chevron-down" size={16} color="#666" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.filterItem}>
                    <ThemedText style={styles.filterText}>金额</ThemedText>
                    <Ionicons name="chevron-down" size={16} color="#666" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.filterIcon}>
                    <Ionicons name="funnel-outline" size={20} color="#666" />
                </TouchableOpacity>
            </View>

            {/* 交易列表 */}
            <FlatList
                data={sellOffers}
                renderItem={renderSellOffer}
                keyExtractor={(item) => item.id}
                style={styles.offerList}
                showsVerticalScrollIndicator={false}
            />

            <BottomNavigation activeTab="c2c" />
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },

    // 顶部导航栏
    topNav: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 44,
        paddingBottom: 16,
        backgroundColor: '#FFFFFF',
    },

    backButton: {
        marginRight: 16,
    },

    navTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#000000',
    },

    // 买入/卖出切换
    toggleContainer: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        marginHorizontal: 16,
        marginBottom: 1, // 减少10px
        padding: 2,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        width: '33.33%', // 只占屏幕长度的三分之一
        alignSelf: 'flex-start', // 改为居左对齐
    },

    toggleButton: {
        flex: 1,
        paddingVertical: 3, // 减小5px
        alignItems: 'center',
        borderRadius: 18,
    },

    toggleButtonActive: {
        backgroundColor: '#000000',
    },

    toggleText: {
        fontSize: 14,
        fontWeight: '400',
        color: '#808080',
    },

    toggleTextActive: {
        color: '#FFFFFF',
    },

    // 筛选栏
    filterBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },

    filterItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 24,
    },

    filterText: {
        fontSize: 14,
        color: '#666666',
        marginRight: 4,
    },

    filterIcon: {
        marginLeft: 'auto',
    },

    // 交易列表
    offerList: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },

    offerCard: {
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 16,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },

    // 第一行样式
    row1: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5, // 减少3px
    },

    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    avatar: {
        width: 15,
        height: 15,
        borderRadius: 5,
        backgroundColor: '#8B4513',
        marginRight: 8,
    },

    username: {
        fontSize: 14,
        fontWeight: '400',
        color: '#000000',
    },

    timeInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    timeText: {
        fontSize: 13,
        fontWeight: '400',
        color: '#666666',
        marginLeft: 4,
    },

    // 第二行样式
    row2: {
        marginBottom: 5, // 减少3px
    },

    volumeText: {
        fontSize: 13,
        fontWeight: '400',
        color: '#666666',
    },

    volumeData: {
        fontSize: 13,
        fontWeight: '400',
        color: '#666666',
    },

    volumePercent: {
        fontSize: 13,
        fontWeight: '400',
        color: '#666666',
    },

    // 第三行样式
    row3: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginBottom: 5, // 减少3px
    },

    priceSymbol: {
        fontSize: 15,
        fontWeight: '400',
        color: '#000000',
    },

    priceValue: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#000000',
    },

    priceSlash: {
        fontSize: 15,
        fontWeight: '400',
        color: '#666666',
    },

    priceUnit: {
        fontSize: 15,
        fontWeight: '400',
        color: '#666666',
    },

    // 第四行样式
    row4: {
        marginBottom: 5, // 减少3px
    },

    limitText: {
        fontSize: 13,
        fontWeight: '400',
        color: '#666666',
    },

    limitData: {
        fontSize: 15,
        fontWeight: '400',
        color: '#000000',
    },

    limitUnit: {
        fontSize: 13,
        fontWeight: '400',
        color: '#666666',
    },

    // 第五行样式
    row5: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5, // 减少3px
    },

    leftSection: {
        flex: 1,
    },

    availableSection: {
        marginBottom: 4,
    },

    availableText: {
        fontSize: 13,
        fontWeight: '400',
        color: '#666666',
    },

    availableSymbol: {
        fontSize: 15,
        fontWeight: '400',
        color: '#000000',
    },

    availableData: {
        fontSize: 15,
        fontWeight: '400',
        color: '#000000',
    },

    paymentSection: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    paymentIndicator: {
        width: 4,
        height: 16,
        backgroundColor: '#4CAF50',
        marginRight: 8,
        borderRadius: 2,
    },

    paymentText: {
        fontSize: 13,
        fontWeight: '400',
        color: '#666666',
    },

    sellButton: {
        backgroundColor: '#FF6B81',
        paddingHorizontal: 24,
        paddingVertical: 3, // 加3px
        borderRadius: 20,
    },

    sellButtonText: {
        fontSize: 15,
        fontWeight: '400',
        color: '#FFFFFF',
    },
});
