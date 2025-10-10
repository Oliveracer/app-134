import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Modal,
    StatusBar,
    SafeAreaView,
    ScrollView,
    Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ThemedText } from './ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';
import { CHAINS } from '@/constants/rpc';
import { getChainImage } from '@/utils/imageUtils';

const { height: screenHeight } = Dimensions.get('window');

interface ChainSelectionModalProps {
    visible: boolean;
    onClose: () => void;
    selectedChain: string;
    onSelectChain: (chainKey: string) => void;
}

export default function ChainSelectionModal({
    visible,
    onClose,
    selectedChain,
    onSelectChain,
}: ChainSelectionModalProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    // 添加"全部"选项
    const allChainsOption = {
        key: 'all',
        name: '全部',
        icon: 'apps-outline' as const,
    };

    const chainList = [
        allChainsOption,
        ...Object.entries(CHAINS).map(([key, chain]) => ({
            key,
            ...chain,
        }))
    ];

    const handleSelectChain = (chainKey: string) => {
        onSelectChain(chainKey);
        onClose();
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            {/* 半透明背景 */}
            <View style={styles.modalOverlay}>
                <TouchableOpacity
                    style={styles.modalOverlayTouchable}
                    activeOpacity={1}
                    onPress={onClose}
                />

                {/* 底部弹窗内容 */}
                <View style={[
                    styles.modalContent,
                    { backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF' }
                ]}>
                    {/* 拖拽指示器 */}
                    <View style={styles.dragIndicator} />

                    {/* 头部 */}
                    <View style={[styles.header, { borderBottomColor: isDark ? '#333333' : '#E5E7EB' }]}>
                        <View style={styles.headerContent}>
                            <ThemedText style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#000000' }]}>
                                选择主链
                            </ThemedText>
                            <TouchableOpacity
                                style={styles.closeButton}
                                onPress={onClose}
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name="close"
                                    size={24}
                                    color={isDark ? '#FFFFFF' : '#000000'}
                                />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* 链列表 */}
                    <ScrollView
                        style={styles.scrollView}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                    >
                        {chainList.map((chain) => (
                            <TouchableOpacity
                                key={chain.key}
                                style={[
                                    styles.chainItem,
                                    {
                                        backgroundColor: isDark ? '#2D2D2D' : '#FFFFFF',
                                        borderBottomColor: isDark ? '#333333' : '#F3F4F6'
                                    },
                                    selectedChain === chain.key && styles.chainItemSelected
                                ]}
                                onPress={() => handleSelectChain(chain.key)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.chainItemContent}>
                                    {chain.key === 'all' ? (
                                        <View style={[styles.chainIcon, styles.allChainsIcon]}>
                                            <Ionicons
                                                name="apps-outline"
                                                size={24}
                                                color="#8b5cf6"
                                            />
                                        </View>
                                    ) : (
                                        <Image
                                            source={getChainImage(chain.key)}
                                            style={styles.chainIcon}
                                            contentFit="contain"
                                        />
                                    )}
                                    <ThemedText style={[styles.chainName, { color: isDark ? '#FFFFFF' : '#000000' }]}>
                                        {chain.name}
                                    </ThemedText>
                                </View>
                                {selectedChain === chain.key && (
                                    <Ionicons
                                        name="checkmark"
                                        size={20}
                                        color="#4CAF50"
                                    />
                                )}
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalOverlayTouchable: {
        flex: 1,
    },
    modalContent: {
        height: screenHeight * 0.7, // 占据70%的屏幕高度
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: -2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 10,
    },
    dragIndicator: {
        width: 40,
        height: 4,
        backgroundColor: '#D1D5DB',
        borderRadius: 2,
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 8,
    },
    header: {
        borderBottomWidth: 1,
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    closeButton: {
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 20,
    },
    chainItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
    },
    chainItemSelected: {
        backgroundColor: 'rgba(76, 175, 80, 0.1)',
    },
    chainItemContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    chainIcon: {
        width: 32,
        height: 32,
        marginRight: 16,
    },
    allChainsIcon: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    chainName: {
        fontSize: 16,
        fontWeight: '500',
    },
});
