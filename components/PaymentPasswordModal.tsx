import React, { useState, useRef, useEffect } from 'react';
import {
    Modal,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Alert,
    Animated,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';
import { useColorScheme } from '../hooks/useColorScheme';
import { Ionicons } from '@expo/vector-icons';
import { usePaymentPassword } from '../contexts/PaymentPasswordContext';

interface PaymentPasswordModalProps {
    visible: boolean;
    onClose: () => void;
    mode: 'setup' | 'change';
    onSuccess?: () => void;
}

export default function PaymentPasswordModal({
    visible,
    onClose,
    mode,
    onSuccess
}: PaymentPasswordModalProps) {
    
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const { setPassword: setPaymentPassword, changePassword, isPasswordSet } = usePaymentPassword();

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [oldPassword, setOldPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [showOldPassword, setShowOldPassword] = useState(false);

    // 动画值
    const modalOpacity = useRef(new Animated.Value(0)).current;
    const modalScale = useRef(new Animated.Value(0.9)).current;

    useEffect(() => {
        if (visible) {
            showModalAnimation();
        } else {
            hideModalAnimation();
        }
    }, [visible]);

    const showModalAnimation = () => {
        modalOpacity.setValue(0);
        modalScale.setValue(0.9);
        Animated.parallel([
            Animated.timing(modalOpacity, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.spring(modalScale, {
                toValue: 1,
                tension: 100,
                friction: 8,
                useNativeDriver: true,
            }),
        ]).start(() => {
        });
    };

    const hideModalAnimation = () => {
        Animated.parallel([
            Animated.timing(modalOpacity, {
                toValue: 0,
                duration: 150,
                useNativeDriver: true,
            }),
            Animated.timing(modalScale, {
                toValue: 0.9,
                duration: 150,
                useNativeDriver: true,
            }),
        ]).start();
    };

    // 实时密码强度检查
    const getPasswordStrength = (pwd: string) => {
        if (pwd.length === 0) return { level: 0, text: '', color: '#CBD5E0' };

        let score = 0;
        if (pwd.length >= 6) score++;
        if (/\d/.test(pwd)) score++;
        if (/[a-zA-Z]/.test(pwd)) score++;
        if (pwd.length >= 8) score++;
        if (/[^a-zA-Z0-9]/.test(pwd)) score++;

        const levels = [
            { level: 1, text: '很弱', color: '#F56565' },
            { level: 2, text: '弱', color: '#ED8936' },
            { level: 3, text: '一般', color: '#ECC94B' },
            { level: 4, text: '强', color: '#48BB78' },
            { level: 5, text: '很强', color: '#38A169' }
        ];

        return levels[Math.min(score - 1, 4)] || levels[0];
    };

    const passwordStrength = getPasswordStrength(password);

    const handleSubmit = async () => {
        if (loading) return;

        // 验证输入
        if (mode === 'change' && !oldPassword) {
            Alert.alert('请输入当前密码');
            return;
        }

        if (!password) {
            Alert.alert('请输入新密码');
            return;
        }

        if (password !== confirmPassword) {
            Alert.alert('密码不一致', '两次输入的密码不一致');
            return;
        }

        setLoading(true);
        try {
            let success = false;

            if (mode === 'setup') {
                success = await setPaymentPassword(password);
            } else {
                success = await changePassword(oldPassword, password);
            }

            if (success) {
                Alert.alert(
                    '成功',
                    mode === 'setup' ? '支付密码设置成功' : '支付密码修改成功',
                    [
                        {
                            text: '确定',
                            onPress: () => {
                                resetForm();
                                onClose();
                                onSuccess?.();
                            }
                        }
                    ]
                );
            }
        } catch (error) {
            console.error('操作失败:', error);
            Alert.alert('操作失败', error.message || '设置密码时发生错误');
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setPassword('');
        setConfirmPassword('');
        setOldPassword('');
        setShowPassword(false);
        setShowConfirmPassword(false);
        setShowOldPassword(false);
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    const getTitle = () => {
        if (mode === 'setup') {
            return isPasswordSet ? '修改支付密码' : '设置支付密码';
        }
        return '修改支付密码';
    };

    const getSubmitText = () => {
        if (loading) return '处理中...';
        if (mode === 'setup') {
            return isPasswordSet ? '修改密码' : '设置密码';
        }
        return '修改密码';
    };

    
    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={handleClose}
        >
            <Animated.View style={[styles.overlay, { opacity: modalOpacity }]}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.keyboardAvoidingView}
                >
                    <Animated.View
                        style={[
                            styles.modal,
                            {
                                backgroundColor: isDark ? '#2D3748' : '#fff',
                                transform: [{ scale: modalScale }]
                            }
                        ]}
                    >
                        {/* 标题栏 */}
                        <View style={styles.header}>
                            <ThemedText style={[styles.title, { color: isDark ? '#fff' : '#333' }]}>
                                {getTitle()}
                            </ThemedText>
                            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                                <Ionicons
                                    name="close"
                                    size={24}
                                    color={isDark ? '#CBD5E0' : '#718096'}
                                />
                            </TouchableOpacity>
                        </View>

                        {/* 说明文字 */}
                        <ThemedText style={[styles.description, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                            {mode === 'setup' && !isPasswordSet
                                ? '为了保障您的资金安全，请设置6位以上密码，必须同时包含数字和字母'
                                : '请输入当前密码和新密码'
                            }
                        </ThemedText>

                        {/* 当前密码输入（仅修改模式显示） */}
                        {mode === 'change' && (
                            <View style={styles.inputContainer}>
                                <ThemedText style={[styles.label, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                                    当前密码
                                </ThemedText>
                                <View style={[styles.inputWrapper, { backgroundColor: isDark ? '#4A5568' : '#F7FAFC' }]}>
                                    <TextInput
                                        style={[styles.input, { color: isDark ? '#fff' : '#333' }]}
                                        value={oldPassword}
                                        onChangeText={setOldPassword}
                                        placeholder="请输入当前密码"
                                        placeholderTextColor={isDark ? '#718096' : '#A0AEC0'}
                                        secureTextEntry={!showOldPassword}
                                        maxLength={20}
                                    />
                                    <TouchableOpacity
                                        onPress={() => setShowOldPassword(!showOldPassword)}
                                        style={styles.eyeButton}
                                    >
                                        <Ionicons
                                            name={showOldPassword ? "eye-off" : "eye"}
                                            size={20}
                                            color={isDark ? '#CBD5E0' : '#718096'}
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        {/* 新密码输入 */}
                        <View style={styles.inputContainer}>
                            <ThemedText style={[styles.label, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                                {mode === 'setup' ? '支付密码' : '新密码'}
                            </ThemedText>
                            <TouchableOpacity 
                                style={[styles.inputWrapper, { backgroundColor: isDark ? '#4A5568' : '#F7FAFC' }]}
                                activeOpacity={1}
                            >
                                <TextInput
                                    style={[styles.input, { color: isDark ? '#fff' : '#333' }]}
                                    value={password}
                                    onChangeText={setPassword}
                                    placeholder={`请输入${mode === 'setup' ? '支付密码' : '新密码'}`}
                                    placeholderTextColor={isDark ? '#718096' : '#A0AEC0'}
                                    secureTextEntry={!showPassword}
                                    maxLength={20}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    keyboardType="default"
                                    editable={true}
                                />
                                <TouchableOpacity
                                    onPress={() => setShowPassword(!showPassword)}
                                    style={styles.eyeButton}
                                >
                                    <Ionicons
                                        name={showPassword ? "eye-off" : "eye"}
                                        size={20}
                                        color={isDark ? '#CBD5E0' : '#718096'}
                                    />
                                </TouchableOpacity>
                            </TouchableOpacity>

                            {/* 密码强度指示器 */}
                            {password.length > 0 && (
                                <View style={styles.strengthContainer}>
                                    <View style={styles.strengthBar}>
                                        <View
                                            style={[
                                                styles.strengthFill,
                                                {
                                                    width: `${(passwordStrength.level / 5) * 100}%`,
                                                    backgroundColor: passwordStrength.color
                                                }
                                            ]}
                                        />
                                    </View>
                                    <ThemedText style={[styles.strengthText, { color: passwordStrength.color }]}>
                                        {passwordStrength.text}
                                    </ThemedText>
                                </View>
                            )}
                        </View>

                        {/* 确认密码输入 */}
                        <View style={styles.inputContainer}>
                            <ThemedText style={[styles.label, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                                确认密码
                            </ThemedText>
                            <View style={[styles.inputWrapper, { backgroundColor: isDark ? '#4A5568' : '#F7FAFC' }]}>
                                <TextInput
                                    style={[styles.input, { color: isDark ? '#fff' : '#333' }]}
                                    value={confirmPassword}
                                    onChangeText={setConfirmPassword}
                                    placeholder="请再次输入密码"
                                    placeholderTextColor={isDark ? '#718096' : '#A0AEC0'}
                                    secureTextEntry={!showConfirmPassword}
                                    maxLength={20}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    keyboardType="default"
                                    editable={true}
                                />
                                <TouchableOpacity
                                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                                    style={styles.eyeButton}
                                >
                                    <Ionicons
                                        name={showConfirmPassword ? "eye-off" : "eye"}
                                        size={20}
                                        color={isDark ? '#CBD5E0' : '#718096'}
                                    />
                                </TouchableOpacity>
                            </View>

                            {/* 密码匹配提示 */}
                            {confirmPassword.length > 0 && (
                                <View style={styles.matchContainer}>
                                    <Ionicons
                                        name={password === confirmPassword ? "checkmark-circle" : "close-circle"}
                                        size={16}
                                        color={password === confirmPassword ? "#48BB78" : "#F56565"}
                                    />
                                    <ThemedText style={[
                                        styles.matchText,
                                        { color: password === confirmPassword ? "#48BB78" : "#F56565" }
                                    ]}>
                                        {password === confirmPassword ? "密码匹配" : "密码不匹配"}
                                    </ThemedText>
                                </View>
                            )}
                        </View>

                        {/* 提示信息 */}
                        <View style={styles.tipsContainer}>
                            <Ionicons name="information-circle" size={16} color="#8b5cf6" />
                            <ThemedText style={[styles.tipsText, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                                支付密码用于转账验证，请妥善保管
                            </ThemedText>
                        </View>

                        {/* 按钮 */}
                        <View style={styles.buttonContainer}>
                            <TouchableOpacity
                                onPress={handleClose}
                                style={[styles.button, styles.cancelButton, { borderColor: isDark ? '#4A5568' : '#E2E8F0' }]}
                            >
                                <ThemedText style={[styles.buttonText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                                    取消
                                </ThemedText>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={handleSubmit}
                                disabled={loading || password !== confirmPassword || password.length === 0}
                                style={[
                                    styles.button,
                                    styles.submitButton,
                                    {
                                        opacity: (loading || password !== confirmPassword || password.length === 0) ? 0.6 : 1
                                    }
                                ]}
                            >
                                <ThemedText style={styles.submitButtonText}>
                                    {getSubmitText()}
                                </ThemedText>
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                </KeyboardAvoidingView>
            </Animated.View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    keyboardAvoidingView: {
        width: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modal: {
        width: '90%',
        maxWidth: 400,
        borderRadius: 20,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 10,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    closeButton: {
        padding: 4,
    },
    description: {
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 24,
        textAlign: 'center',
    },
    inputContainer: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    input: {
        flex: 1,
        fontSize: 16,
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
        letterSpacing: 1,
        padding: 0,
        margin: 0,
    },
    eyeButton: {
        padding: 4,
    },
    strengthContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        gap: 8,
    },
    strengthBar: {
        flex: 1,
        height: 4,
        backgroundColor: '#E2E8F0',
        borderRadius: 2,
        overflow: 'hidden',
    },
    strengthFill: {
        height: '100%',
        borderRadius: 2,
    },
    strengthText: {
        fontSize: 12,
        fontWeight: '600',
        minWidth: 40,
    },
    matchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        gap: 6,
    },
    matchText: {
        fontSize: 12,
        fontWeight: '500',
    },
    tipsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        borderRadius: 8,
    },
    tipsText: {
        fontSize: 12,
        marginLeft: 8,
        flex: 1,
    },
    buttonContainer: {
        flexDirection: 'row',
        gap: 12,
    },
    button: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButton: {
        borderWidth: 1,
        backgroundColor: 'transparent',
    },
    submitButton: {
        backgroundColor: '#8b5cf6',
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    submitButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: 'white',
    },
});
