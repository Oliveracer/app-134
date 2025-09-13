import React from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { ThemedText } from '@/components/ThemedText';
import { Ionicons } from '@expo/vector-icons';

interface BackupWalletBannerProps {
    onPress?: () => void;
}

export const BackupWalletBanner: React.FC<BackupWalletBannerProps> = ({ onPress }) => {
    // 备份钱包轮播图组件
    return (
        <TouchableOpacity
            activeOpacity={0.9}
            onPress={onPress}
            style={styles.carouselCard}
        >
            {/* 左侧文字和按钮 */}
            <View style={styles.carouselContent}>
                <ThemedText style={styles.carouselTitle}>
                    备份钱包，确保资产安全
                </ThemedText>
                <TouchableOpacity style={styles.backupButton}>
                    <ThemedText style={styles.backupButtonText}>
                        立即备份
                    </ThemedText>
                    <Ionicons name="chevron-forward" size={11} color="#fff" />
                </TouchableOpacity>
            </View>

            {/* 右侧图片 */}
            <View style={styles.carouselImageContainer}>
                <Image
                    source={require('../assets/img/safe1.png')}
                    style={styles.carouselImage}
                    contentFit="contain"
                />
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    carouselCard: {
        backgroundColor: '#f8f9fa',
        borderRadius: 16,
        paddingHorizontal: 20,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 104,
        width: '100%',
    },
    carouselContent: {
        flex: 1,
        paddingRight: 15,
    },
    carouselTitle: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#1a1a1a',
        marginBottom: 12,
        lineHeight: 16,
    },
    backupButton: {
        backgroundColor: '#1a1a1a',
        borderRadius: 28,
        paddingHorizontal: 6,
        paddingVertical: 5,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        width: 80,
    },
    backupButtonText: {
        color: '#fff',
        fontSize: 9,
        fontWeight: '600',
        marginRight: 3,
    },
    carouselImageContainer: {
        width: 100,
        height: 100,
        justifyContent: 'center',
        alignItems: 'center',
    },
    carouselImage: {
        width: '100%',
        height: '100%',
    },
});