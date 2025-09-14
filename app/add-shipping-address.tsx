import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    StatusBar,
    Dimensions,
    ScrollView,
    TextInput,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { ToastManager } from '@/utils/toast';
import { addShippingAddress, validateShippingAddress, ShippingAddress } from '@/utils/shippingAddress';
import { useWallet } from '@/contexts/WalletContext';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function AddShippingAddressScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const { currentAddress } = useWallet();

    // 从路由参数中获取NFT购买信息
    const nftId = params.nftId as string;
    const nftName = params.nftName as string;
    const purchaseId = params.purchaseId as string;
    const isFromNFTPurchase = Boolean(nftId && purchaseId);

    // 表单状态
    const [address, setAddress] = useState('');
    const [doorNumber, setDoorNumber] = useState('');
    const [recipientName, setRecipientName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [selectedGender, setSelectedGender] = useState<'male' | 'female'>('male');
    const [isLoading, setIsLoading] = useState(false);

    const handleGoBack = () => {
        router.back();
    };

    // 表单验证
    const validateForm = () => {
        // 将先生/女士拼接到收货人姓名后面
        const fullRecipientName = `${recipientName.trim()}${selectedGender === 'male' ? '先生' : '女士'}`;

        const addressData = {
            address,
            house_number: doorNumber,
            recipient_name: fullRecipientName,
            phone_number: phoneNumber,
        };

        const validation = validateShippingAddress(addressData);

        if (!validation.isValid) {
            ToastManager.error({
                title: '表单验证失败',
                message: validation.errors[0], // 显示第一个错误
                duration: 2000,
            });
            return false;
        }

        return true;
    };

    const handleSave = async () => {
        // 检查钱包地址
        if (!currentAddress) {
            ToastManager.error({
                title: '钱包未连接',
                message: '请先连接钱包',
                duration: 2000,
            });
            return;
        }

        // 表单验证
        if (!validateForm()) {
            return;
        }

        setIsLoading(true);

        try {
            // 将先生/女士拼接到收货人姓名后面
            const fullRecipientName = `${recipientName.trim()}${selectedGender === 'male' ? '先生' : '女士'}`;

            // 准备API数据
            const addressData: Omit<ShippingAddress, 'id' | 'created_at' | 'updated_at'> = {
                address: address.trim(),
                house_number: doorNumber.trim(),
                recipient_name: fullRecipientName,
                phone_number: phoneNumber.trim(),
                is_default: false, // 默认不设为默认地址
            };

            console.log('准备提交的地址数据:', addressData);

            // 调用API
            const result = await addShippingAddress(addressData, currentAddress);

            if (result.success) {
                ToastManager.success({
                    title: '新增地址成功',
                    message: '收货地址已保存',
                    duration: 2000,
                });

                // 延迟跳转
                setTimeout(() => {
                    if (isFromNFTPurchase) {
                        // 如果是NFT购买后的跳转，可以跳转到订单详情页面
                        router.replace({
                            pathname: '/(tabs)/nft',
                            params: {
                                tab: 'orders',
                                purchaseId: purchaseId,
                            }
                        });
                    } else {
                        // 否则返回上一页
                        router.back();
                    }
                }, 1500);
            } else {
                ToastManager.error({
                    title: '新增地址失败',
                    message: result.error || '请稍后重试',
                    duration: 3000,
                });
            }
        } catch (error) {
            console.error('保存地址时出错:', error);
            ToastManager.error({
                title: '保存失败',
                message: '网络错误，请检查网络连接',
                duration: 3000,
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddressSelect = () => {
        // 这里可以添加地址选择逻辑
        console.log('选择地址');
    };

    const handleDoorNumberInput = () => {
        // 这里可以添加门牌号输入逻辑
        console.log('输入门牌号');
    };

    const handleRecipientInput = () => {
        // 这里可以添加收货人输入逻辑
        console.log('输入收货人');
    };

    const handlePhoneInput = () => {
        // 这里可以添加手机号输入逻辑
        console.log('输入手机号');
    };

    return (
        <ThemedView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

            {/* 顶部导航栏 */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={handleGoBack}
                    activeOpacity={0.8}
                >
                    <Ionicons name="chevron-back" size={24} color="#1F2937" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>新增收货地址</Text>
                <View style={styles.placeholder} />
            </View>

            {/* 主要内容区域 */}
            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* 地址选择 */}
                <View style={styles.inputSection}>
                    <View style={styles.inputField}>
                        <View style={styles.inputContent}>
                            <Text style={styles.inputLabel}>地址</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="选择详细地址"
                                placeholderTextColor="#9CA3AF"
                                value={address}
                                onChangeText={setAddress}
                            />
                        </View>
                    </View>
                </View>

                {/* 门牌号 */}
                <View style={styles.inputSection}>
                    <View style={styles.inputField}>
                        <View style={styles.inputContent}>
                            <Text style={styles.inputLabel}>门牌号</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="例: 15栋3层301室"
                                placeholderTextColor="#9CA3AF"
                                value={doorNumber}
                                onChangeText={setDoorNumber}
                            />
                        </View>
                    </View>
                </View>

                {/* 收货人 */}
                <View style={styles.inputSection}>
                    <View style={styles.inputField}>
                        <View style={styles.inputContent}>
                            <Text style={styles.inputLabel}>收货人</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="收货人姓名"
                                placeholderTextColor="#9CA3AF"
                                value={recipientName}
                                onChangeText={setRecipientName}
                            />
                        </View>
                    </View>

                    {/* 性别选择 */}
                    <View style={styles.genderSelection}>
                        <TouchableOpacity
                            style={styles.genderOption}
                            onPress={() => setSelectedGender('male')}
                            activeOpacity={0.8}
                        >
                            <View style={[
                                styles.radioButton,
                                selectedGender === 'male' && styles.radioButtonSelected
                            ]}>
                                {selectedGender === 'male' && (
                                    <View style={styles.radioButtonInner} />
                                )}
                            </View>
                            <Text style={styles.genderText}>先生</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.genderOption}
                            onPress={() => setSelectedGender('female')}
                            activeOpacity={0.8}
                        >
                            <View style={[
                                styles.radioButton,
                                selectedGender === 'female' && styles.radioButtonSelected
                            ]}>
                                {selectedGender === 'female' && (
                                    <View style={styles.radioButtonInner} />
                                )}
                            </View>
                            <Text style={styles.genderText}>女士</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* 手机号 */}
                <View style={styles.inputSection}>
                    <View style={styles.inputField}>
                        <View style={styles.inputContent}>
                            <Text style={styles.inputLabel}>手机号</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="收货人手机号"
                                placeholderTextColor="#9CA3AF"
                                value={phoneNumber}
                                onChangeText={setPhoneNumber}
                                keyboardType="phone-pad"
                            />
                        </View>
                    </View>
                </View>
            </ScrollView>

            {/* 底部保存按钮 */}
            <View style={styles.bottomContainer}>
                <TouchableOpacity
                    style={[styles.saveButton, isLoading && styles.saveButtonDisabled]}
                    onPress={handleSave}
                    activeOpacity={0.8}
                    disabled={isLoading}
                >
                    {isLoading ? (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="small" color="#FFFFFF" />
                            <Text style={styles.saveButtonText}>保存中...</Text>
                        </View>
                    ) : (
                        <Text style={styles.saveButtonText}>保存</Text>
                    )}
                </TouchableOpacity>
            </View>
        </ThemedView>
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
        paddingTop: StatusBar.currentHeight || 44,
        paddingBottom: 16,
        backgroundColor: 'transparent',
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1F2937',
    },
    placeholder: {
        width: 40,
    },
    content: {
        flex: 1,
        paddingHorizontal: 16,
    },
    inputSection: {
        marginBottom: 20,
    },
    inputField: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 16,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    inputContent: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    inputLabel: {
        fontSize: 16,
        fontWeight: '500',
        color: '#1F2937',
        marginRight: 12,
        minWidth: 60,
    },
    textInput: {
        flex: 1,
        fontSize: 14,
        color: '#1F2937',
        paddingVertical: 0,
        textAlign: 'left',
    },
    inputPlaceholder: {
        fontSize: 14,
        color: '#9CA3AF',
    },
    genderSelection: {
        flexDirection: 'row',
        marginTop: 12,
        gap: 20,
    },
    genderOption: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    radioButton: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#D1D5DB',
        marginRight: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioButtonSelected: {
        borderColor: '#18AD53',
    },
    radioButtonInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#18AD53',
    },
    genderText: {
        fontSize: 14,
        color: '#1F2937',
    },
    bottomContainer: {
        paddingHorizontal: 16,
        paddingBottom: 20,
        paddingTop: 10,
    },
    saveButton: {
        backgroundColor: '#1F2937',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
    saveButtonDisabled: {
        backgroundColor: '#9CA3AF',
        opacity: 0.7,
    },
    loadingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
