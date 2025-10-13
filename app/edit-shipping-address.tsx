import React, { useState, useEffect, useRef } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    StatusBar,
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
import { validateShippingAddress } from '@/utils/shippingAddress';
import { useWallet } from '@/contexts/WalletContext';

const API_BASE = 'https://iaskj.work/api';

export default function EditShippingAddressScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const { currentAddress } = useWallet();

    // 使用 ref 标记是否已初始化，防止重复设置导致输入被覆盖
    const isInitialized = useRef(false);

    // 从路由参数中获取地址信息
    const addressId = params.id as string;
    const [address, setAddress] = useState('');
    const [doorNumber, setDoorNumber] = useState('');
    const [recipientName, setRecipientName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [selectedGender, setSelectedGender] = useState<'male' | 'female'>('male');
    const [country, setCountry] = useState('');
    const [province, setProvince] = useState('');
    const [city, setCity] = useState('');
    const [district, setDistrict] = useState('');
    const [postalCode, setPostalCode] = useState('');
    const [remark, setRemark] = useState('');
    const [isDefault, setIsDefault] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        // 只在首次加载时初始化数据
        if (isInitialized.current) {
            return;
        }

        isInitialized.current = true;

        // 解析收货人姓名和性别
        const fullName = (params.recipientName as string) || '';
        if (fullName.endsWith('先生')) {
            setRecipientName(fullName.slice(0, -2));
            setSelectedGender('male');
        } else if (fullName.endsWith('女士')) {
            setRecipientName(fullName.slice(0, -2));
            setSelectedGender('female');
        } else {
            setRecipientName(fullName);
        }

        // 解析地址详情（如果包含门牌号，需要分离）
        const addressDetail = (params.addressDetail as string) || '';
        // 简单处理：假设最后一个空格后是门牌号
        const parts = addressDetail.split(' ');
        if (parts.length > 1) {
            setDoorNumber(parts[parts.length - 1]);
            setAddress(parts.slice(0, -1).join(' '));
        } else {
            setAddress(addressDetail);
        }

        // 设置其他字段
        setPhoneNumber((params.phoneNumber as string) || '');
        setCountry((params.country as string) || '');
        setProvince((params.province as string) || '');
        setCity((params.city as string) || '');
        setDistrict((params.district as string) || '');
        setPostalCode((params.postalCode as string) || '');
        setRemark((params.remark as string) || '');
        setIsDefault((params.isDefault as string) === '1');
    }, [params]);

    const handleGoBack = () => {
        router.back();
    };

    // 表单验证
    const validateForm = () => {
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
                message: validation.errors[0],
                duration: 2000,
            });
            return false;
        }

        return true;
    };

    const handleSave = async () => {
        if (!currentAddress) {
            ToastManager.error({
                title: '钱包未连接',
                message: '请先连接钱包',
                duration: 2000,
            });
            return;
        }

        if (!validateForm()) {
            return;
        }

        setIsLoading(true);

        try {
            const fullRecipientName = `${recipientName.trim()}${selectedGender === 'male' ? '先生' : '女士'}`;
            const fullAddress = doorNumber ? `${address.trim()} ${doorNumber.trim()}` : address.trim();

            // 准备更新数据
            const updateData = {
                wallet_address: currentAddress,
                recipient_name: fullRecipientName,
                phone_number: phoneNumber.trim(),
                address_detail: fullAddress,
                country: country.trim() || undefined,
                province: province.trim() || undefined,
                city: city.trim() || undefined,
                district: district.trim() || undefined,
                postal_code: postalCode.trim() || undefined,
                remark: remark.trim() || undefined,
                is_default: isDefault,
            };

            console.log('准备更新的地址数据:', updateData);

            // 调用更新API
            const response = await fetch(`${API_BASE}/shipping-addresses/${addressId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updateData),
            });

            const result = await response.json();

            if (result.success || result.code === 200) {
                ToastManager.success({
                    title: '更新成功',
                    message: '收货地址已更新',
                    duration: 2000,
                });

                setTimeout(() => {
                    router.back();
                }, 1500);
            } else {
                throw new Error(result.message || '更新失败');
            }
        } catch (error: any) {
            console.error('更新地址时出错:', error);
            ToastManager.error({
                title: '更新失败',
                message: error.message || '网络错误，请检查网络连接',
                duration: 3000,
            });
        } finally {
            setIsLoading(false);
        }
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
                <Text style={styles.headerTitle}>编辑收货地址</Text>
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

                {/* 邮编（可选） */}
                <View style={styles.inputSection}>
                    <View style={styles.inputField}>
                        <View style={styles.inputContent}>
                            <Text style={styles.inputLabel}>邮编</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="邮政编码（可选）"
                                placeholderTextColor="#9CA3AF"
                                value={postalCode}
                                onChangeText={setPostalCode}
                                keyboardType="numeric"
                            />
                        </View>
                    </View>
                </View>

                {/* 备注（可选） */}
                <View style={styles.inputSection}>
                    <View style={styles.inputField}>
                        <View style={styles.inputContent}>
                            <Text style={styles.inputLabel}>备注</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="备注信息（可选）"
                                placeholderTextColor="#9CA3AF"
                                value={remark}
                                onChangeText={setRemark}
                                multiline
                            />
                        </View>
                    </View>
                </View>

                {/* 设为默认地址 */}
                <View style={styles.inputSection}>
                    <View style={styles.defaultCard}>
                        <TouchableOpacity
                            style={styles.defaultOption}
                            onPress={() => setIsDefault(!isDefault)}
                            activeOpacity={0.8}
                        >
                            <View style={[
                                styles.checkbox,
                                isDefault && styles.checkboxSelected
                            ]}>
                                {isDefault && (
                                    <Ionicons name="checkmark" size={16} color="#fff" />
                                )}
                            </View>
                            <Text style={styles.defaultText}>设为默认地址</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* 底部留白，防止被保存按钮遮挡 */}
                <View style={{ height: 100 }} />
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
    defaultCard: {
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
    defaultOption: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    checkbox: {
        width: 20,
        height: 20,
        borderRadius: 4,
        borderWidth: 2,
        borderColor: '#D1D5DB',
        marginRight: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxSelected: {
        borderColor: '#18AD53',
        backgroundColor: '#18AD53',
    },
    defaultText: {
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

