import React, { useRef, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  View,
  TouchableOpacity,
  Modal,
  Animated,
  Linking,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ThemedText } from '@/components/ThemedText';
import { CustomButton } from '@/components/CustomButton';
import { ToastManager } from '@/utils/toast';
import * as Clipboard from 'expo-clipboard';
import { formatAddress } from '@/utils/format';

interface WalletVerificationModalProps {
  visible: boolean;
  onClose: () => void;
  walletAddress: string;
  walletName: string;
}

export default function WalletVerificationModal({
  visible,
  onClose,
  walletAddress,
  walletName
}: WalletVerificationModalProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  // 验证链接
  const verificationLink = 'http://153.92.209.123:7641/#/kongtou';

  // 动画值
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.9)).current;

  // 弹窗动画控制
  const showModalAnimation = useCallback(() => {
    modalOpacity.stopAnimation();
    modalScale.stopAnimation();

    modalOpacity.setValue(0);
    modalScale.setValue(0.9);
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.spring(modalScale, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [modalOpacity, modalScale]);

  const hideModalAnimation = useCallback((callback?: () => void) => {
    modalOpacity.stopAnimation();
    modalScale.stopAnimation();

    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 0,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(modalScale, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      callback && callback();
    });
  }, [modalOpacity, modalScale]);

  useEffect(() => {
    if (visible) {
      setTimeout(() => {
        showModalAnimation();
      }, 100);
    }
  }, [visible, showModalAnimation]);

  // 复制钱包地址
  const handleCopyAddress = async () => {
    if (!walletAddress) {
      ToastManager.error({
        title: '无法复制',
        message: '钱包未连接，无法复制地址',
      });
      return;
    }

    try {
      await Clipboard.setStringAsync(walletAddress);
      ToastManager.success({
        title: '地址已复制',
        message: '钱包地址已复制到剪贴板',
      });
    } catch (error) {
      ToastManager.error({
        title: '复制失败',
        message: '无法复制地址到剪贴板',
      });
    }
  };

  // 跳转到验证链接
  const handleOpenVerificationLink = async () => {
    try {
      const supported = await Linking.canOpenURL(verificationLink);
      if (supported) {
        await Linking.openURL(verificationLink);
      } else {
        ToastManager.error({
          title: '无法打开链接',
          message: '请手动复制链接到浏览器中打开',
        });
      }
    } catch (error) {
      ToastManager.error({
        title: '打开失败',
        message: '无法打开验证链接',
      });
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={() => {
        hideModalAnimation(() => {
          onClose();
        });
      }}
    >
      <Animated.View style={[styles.modalOverlay, { opacity: modalOpacity }]}>
        <Animated.View style={[
          styles.modalContent,
          {
            backgroundColor: isDark ? '#2D3748' : '#fff',
            transform: [{ scale: modalScale }]
          }
        ]}>

          <View style={styles.headerSection}>
            <View style={[styles.iconContainer, { backgroundColor: isDark ? '#4A5568' : '#F7FAFC' }]}>
              <Ionicons name="shield-checkmark" size={22} color="#8b5cf6" />
            </View>
            <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
              KYC身份验证
            </ThemedText>
            <ThemedText style={[styles.description, { color: isDark ? '#CBD5E0' : '#718096' }]}>
              请复制您的钱包地址，然后点击下方链接完成身份验证
            </ThemedText>
          </View>

          <View style={styles.contentContainer}>
            {/* 钱包地址部分 */}
            <View style={styles.addressSection}>
              <View style={styles.addressHeader}>
                <View style={styles.addressLabelContainer}>
                  <Ionicons name="wallet-outline" size={16} color="#8b5cf6" />
                  <ThemedText style={[styles.addressLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    钱包地址
                  </ThemedText>
                </View>
                <TouchableOpacity
                  style={[
                    styles.copyButton,
                    {
                      backgroundColor: walletAddress ? '#8b5cf6' : (isDark ? '#2D3748' : '#CBD5E0'),
                      opacity: walletAddress ? 1 : 0.5
                    }
                  ]}
                  onPress={handleCopyAddress}
                  activeOpacity={walletAddress ? 0.7 : 1}
                  disabled={!walletAddress}
                >
                  <Ionicons name="copy-outline" size={16} color="white" />
                  <ThemedText style={[styles.copyButtonText, { color: 'white' }]}>
                    复制
                  </ThemedText>
                </TouchableOpacity>
              </View>
              <View style={[styles.addressContainer, { backgroundColor: isDark ? '#4A5568' : '#F7FAFC' }]}>
                <ThemedText style={[styles.addressText, { color: isDark ? '#fff' : '#1A202C' }]}>
                  {walletAddress ? formatAddress(walletAddress) : '钱包未连接'}
                </ThemedText>
              </View>
            </View>

            {/* 验证链接部分 */}
            <View style={styles.linkSection}>
              <View style={styles.linkHeader}>
                <Ionicons name="link-outline" size={16} color="#8b5cf6" />
                <ThemedText style={[styles.linkLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  验证链接
                </ThemedText>
              </View>
              <TouchableOpacity
                style={[styles.linkButton, { backgroundColor: '#8b5cf6' }]}
                onPress={handleOpenVerificationLink}
                activeOpacity={0.7}
              >
                <Ionicons name="open-outline" size={18} color="white" />
                <ThemedText style={[styles.linkButtonText, { color: 'white' }]}>
                  打开验证页面
                </ThemedText>
              </TouchableOpacity>
            </View>

            {/* 提示信息 */}
            <View style={[styles.tipContainer, { backgroundColor: isDark ? '#4A5568' : '#F7FAFC' }]}>
              <Ionicons name="shield-checkmark-outline" size={18} color="#8b5cf6" />
              <ThemedText style={[styles.tipText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                完成KYC验证后，您将获得空投资格和额外奖励
              </ThemedText>
            </View>
          </View>

          <View style={styles.modalButtons}>
            <CustomButton
              title="完成"
              onPress={() => {
                hideModalAnimation(() => {
                  onClose();
                });
              }}
              variant="primary"
              fullWidth={true}
              style={{
                ...styles.modalButton,
                backgroundColor: '#8b5cf6',
              }}
            />
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 500,
    borderRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 6,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
  contentContainer: {
    marginBottom: 20,
  },
  addressSection: {
    marginBottom: 16,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  addressLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addressLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  copyButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  addressContainer: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#8b5cf6',
    borderStyle: 'dashed',
  },
  addressText: {
    fontSize: 14,
    fontFamily: 'monospace',
    textAlign: 'center',
    lineHeight: 20,
  },
  linkSection: {
    marginBottom: 16,
  },
  linkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  linkLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  linkButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  tipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: '#8b5cf6',
    borderStyle: 'solid',
  },
  tipText: {
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  modalButtons: {
    marginTop: 20,
  },
  modalButton: {
    borderRadius: 10,
    paddingVertical: 14,
    minHeight: 48,
  },
});
