import React, { useState, useRef, useEffect } from 'react';
import {
    Modal,
    View,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Alert,
    Animated,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { ThemedText } from './ThemedText';
import { useColorScheme } from '../hooks/useColorScheme';
import { Ionicons } from '@expo/vector-icons';
import { usePaymentPassword } from '../contexts/PaymentPasswordContext';

interface PaymentPasswordVerifyModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: () => void;
    title?: string;
    message?: string;
}

export default function PaymentPasswordVerifyModal({
    visible,
    onClose,
    onSuccess,
    title = '验证支付密码',
    message = '请输入您的支付密码以确认操作'
}: PaymentPasswordVerifyModalProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const { verifyPassword } = usePaymentPassword();

    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [errorCount, setErrorCount] = useState(0);

    // 动画值
    const modalOpacity = useRef(new Animated.Value(0)).current;
    const modalScale = useRef(new Animated.Value(0.9)).current;
    const shakeAnimation = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            showModalAnimation();
            setPassword('');
            setErrorCount(0);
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
        ]).start();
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

    const shakeModal = () => {
        Animated.sequence([
            Animated.timing(shakeAnimation, {
                toValue: 10,
                duration: 100,
                useNativeDriver: true,
            }),
            Animated.timing(shakeAnimation, {
                toValue: -10,
                duration: 100,
                useNativeDriver: true,
            }),
            Animated.timing(shakeAnimation, {
                toValue: 10,
                duration: 100,
                useNativeDriver: true,
            }),
            Animated.timing(shakeAnimation, {
                toValue: -10,
                duration: 100,
                useNativeDriver: true,
            }),
            Animated.timing(shakeAnimation, {
                toValue: 0,
                duration: 100,
                useNativeDriver: true,
            }),
        ]).start();
    };

    const handleVerify = async () => {
        if (loading) return;

        if (!password) {
            Alert.alert('请输入支付密码');
            return;
        }

        setLoading(true);
        try {
            const isValid = await verifyPassword(password);

            if (isValid) {
                // 验证成功
                onSuccess();
                onClose();
            } else {
                // 验证失败
                setErrorCount(prev => prev + 1);
                shakeModal();

                if (errorCount >= 2) {
                    Alert.alert(
                        '验证失败次数过多',
                        '为了您的账户安全，请稍后再试',
                        [{ text: '确定', onPress: onClose }]
                    );
                }
            }
        } catch (error) {
            console.error('验证失败:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setPassword('');
        setErrorCount(0);
        onClose();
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
                                transform: [
                                    { scale: modalScale },
                                    { translateX: shakeAnimation }
                                ]
                            }
                        ]}
                    >
                        {/* 标题栏 */}
                        <View style={styles.header}>
                            <ThemedText style={[styles.title, { color: isDark ? '#fff' : '#333' }]}>
                                {title}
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
                            {message}
                        </ThemedText>

                        {/* 密码输入 */}
                        <View style={styles.inputContainer}>
                            <ThemedText style={[styles.label, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                                支付密码
                            </ThemedText>
                            <View style={[styles.inputWrapper, { backgroundColor: isDark ? '#4A5568' : '#F7FAFC' }]}>
                                <TextInput
                                    style={[styles.input, { color: isDark ? '#fff' : '#333' }]}
                                    value={password}
                                    onChangeText={setPassword}
                                    placeholder="请输入支付密码"
                                    placeholderTextColor={isDark ? '#718096' : '#A0AEC0'}
                                    secureTextEntry={!showPassword}
                                    maxLength={20}
                                    autoFocus={true}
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
                            </View>
                        </View>

                        {/* 错误提示 */}
                        {errorCount > 0 && (
                            <View style={styles.errorContainer}>
                                <Ionicons name="warning" size={16} color="#F56565" />
                                <ThemedText style={styles.errorText}>
                                    密码错误，还剩 {3 - errorCount} 次机会
                                </ThemedText>
                            </View>
                        )}

                        {/* 提示信息 */}
                        <View style={styles.tipsContainer}>
                            <Ionicons name="shield-checkmark" size={16} color="#8b5cf6" />
                            <ThemedText style={[styles.tipsText, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                                支付密码用于验证您的身份，确保资金安全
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
                                onPress={handleVerify}
                                disabled={loading || password.length === 0}
                                style={[
                                    styles.button,
                                    styles.submitButton,
                                    { opacity: (loading || password.length === 0) ? 0.6 : 1 }
                                ]}
                            >
                                <ThemedText style={styles.submitButtonText}>
                                    {loading ? '验证中...' : '确认'}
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
        fontFamily: 'monospace',
        letterSpacing: 1,
    },
    eyeButton: {
        padding: 4,
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: 'rgba(245, 101, 101, 0.1)',
        borderRadius: 8,
    },
    errorText: {
        fontSize: 12,
        marginLeft: 8,
        color: '#F56565',
        flex: 1,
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
