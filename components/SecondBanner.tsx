import React from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    Dimensions,
} from 'react-native';
import { Image } from 'expo-image';

const { width: screenWidth } = Dimensions.get('window');
const BANNER_WIDTH = screenWidth - 24; // 左右各留12px边距，与ActivityBanner保持一致
const BANNER_HEIGHT = 104; // 固定高度104px
const BANNER_RADIUS = 10; // 圆角10px

interface SecondBannerProps {
    onPress?: () => void;
}

export const SecondBanner: React.FC<SecondBannerProps> = ({ onPress }) => {
    // KYC认证专属福利轮播图组件
    return (
        <TouchableOpacity
            activeOpacity={0.9}
            onPress={onPress}
            style={styles.container}
        >
            {/* 左侧文本内容 */}
            <View style={styles.textContainer}>
                <Text style={styles.title}>专属福利来袭</Text>
                <Text style={styles.subtitle}>完成KYC认证, 100枚Lif代币直接领!</Text>
                <Text style={styles.description}>仅限前80万用户, 先完成先得!</Text>

                {/* GO按钮 */}
                <TouchableOpacity style={styles.goButton} activeOpacity={0.8}>
                    <Text style={styles.goButtonText}>GO</Text>
                </TouchableOpacity>
            </View>

            {/* 右侧图片 */}
            <View style={styles.imageContainer}>
                <Image
                    source={require('../assets/img/lun2.png')}
                    style={styles.rightImage}
                    contentFit="contain"
                />
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        width: '100%',
        height: BANNER_HEIGHT,
        borderRadius: BANNER_RADIUS,
        overflow: 'hidden',
        backgroundColor: '#1a1a1a', // 使用深色背景替代渐变
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    textContainer: {
        flex: 1,
        justifyContent: 'center',
        paddingRight: 12,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#FFFFFF',
        marginBottom: 4,
        lineHeight: 22,
    },
    subtitle: {
        fontSize: 12,
        color: '#FFFFFF',
        marginBottom: 2,
        lineHeight: 16,
    },
    description: {
        fontSize: 10,
        color: '#FFFFFF',
        marginBottom: 8,
        lineHeight: 14,
    },
    goButton: {
        backgroundColor: '#FFFFFF',
        borderRadius: 6,
        paddingHorizontal: 12,
        paddingVertical: 4,
        alignSelf: 'flex-start',
        minWidth: 40,
        alignItems: 'center',
    },
    goButtonText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#000000',
    },
    imageContainer: {
        width: 80,
        height: 80,
        justifyContent: 'center',
        alignItems: 'center',
    },
    rightImage: {
        width: '100%',
        height: '100%',
    },
});
