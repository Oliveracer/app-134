import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  Animated,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useWallet, MnemonicWallet, WalletAccount } from '../contexts/WalletContext';
import { formatAddress } from '../utils/format';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ThemedText } from '@/components/ThemedText';
import { CustomButton } from '@/components/CustomButton';
import { ToastManager } from '../utils/toast';
import * as Clipboard from 'expo-clipboard';
import { deriveAccountFromMnemonic, getNextDerivationIndex } from '../utils/mnemonic';
import { Platform, LayoutAnimation, UIManager } from 'react-native';
import { usePaymentPassword } from '../contexts/PaymentPasswordContext';

// 启用安卓的LayoutAnimation
// 注意：在 React Native 新架构中，这个设置已经不再需要
// if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
//   UIManager.setLayoutAnimationEnabledExperimental(true);
// }

interface AccountsModalProps {
  visible: boolean;
  onClose: () => void;
  onCreatePrivateKeyAccount: () => void;
  onCreateMnemonicWallet: () => void;
  onRequestPasswordVerify?: (operation: 'exportPrivateKey' | 'exportMnemonic' | 'deleteAccount' | 'deleteWallet', data: any) => void;
  fromBackupButton?: boolean;
}

export default function AccountsModal({ visible, onClose, onCreatePrivateKeyAccount, onCreateMnemonicWallet, onRequestPasswordVerify, fromBackupButton = false }: AccountsModalProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const router = useRouter();
  const {
    accounts,
    mnemonicWallets,
    currentAddress,
    setCurrentAddress,
    setWalletMode,
    removeAccount,
    removeMnemonicWallet,
    removeDerivedAccount,
    addDerivedAccount,
    getAccount
  } = useWallet();
  const { isPasswordSet, isPasswordVerified } = usePaymentPassword();
  const [selectedAddress, setSelectedAddress] = useState<string>(currentAddress);
  const [expandedWallets, setExpandedWallets] = useState<Set<string>>(new Set());
  const [exportKeyAnimation] = useState(new Animated.Value(1));
  const [exportKeyScaleAnimation] = useState(new Animated.Value(1));

  // 处理从备份按钮进入时的导出私钥按钮闪烁效果
  useEffect(() => {
    if (fromBackupButton && visible) {
      // 创建更明显的闪烁动画，包含透明度、缩放和颜色变化
      const blinkAnimation = Animated.loop(
        Animated.sequence([
          // 第一组闪烁：透明度 + 缩放
          Animated.parallel([
            Animated.timing(exportKeyAnimation, {
              toValue: 0.1,
              duration: 150,
              useNativeDriver: true,
            }),
            Animated.timing(exportKeyScaleAnimation, {
              toValue: 1.2,
              duration: 150,
              useNativeDriver: true,
            }),
          ]),
          // 恢复
          Animated.parallel([
            Animated.timing(exportKeyAnimation, {
              toValue: 1,
              duration: 150,
              useNativeDriver: true,
            }),
            Animated.timing(exportKeyScaleAnimation, {
              toValue: 1,
              duration: 150,
              useNativeDriver: true,
            }),
          ]),
          // 第二组闪烁
          Animated.parallel([
            Animated.timing(exportKeyAnimation, {
              toValue: 0.1,
              duration: 150,
              useNativeDriver: true,
            }),
            Animated.timing(exportKeyScaleAnimation, {
              toValue: 1.2,
              duration: 150,
              useNativeDriver: true,
            }),
          ]),
          // 恢复
          Animated.parallel([
            Animated.timing(exportKeyAnimation, {
              toValue: 1,
              duration: 150,
              useNativeDriver: true,
            }),
            Animated.timing(exportKeyScaleAnimation, {
              toValue: 1,
              duration: 150,
              useNativeDriver: true,
            }),
          ]),
          // 暂停
          Animated.delay(200),
          // 第三组闪烁
          Animated.parallel([
            Animated.timing(exportKeyAnimation, {
              toValue: 0.1,
              duration: 150,
              useNativeDriver: true,
            }),
            Animated.timing(exportKeyScaleAnimation, {
              toValue: 1.2,
              duration: 150,
              useNativeDriver: true,
            }),
          ]),
          // 最终恢复
          Animated.parallel([
            Animated.timing(exportKeyAnimation, {
              toValue: 1,
              duration: 150,
              useNativeDriver: true,
            }),
            Animated.timing(exportKeyScaleAnimation, {
              toValue: 1,
              duration: 150,
              useNativeDriver: true,
            }),
          ]),
        ]),
        { iterations: 1 } // 只执行一次完整序列
      );

      // 延迟300ms后开始闪烁
      const timer = setTimeout(() => {
        blinkAnimation.start();
      }, 300);

      return () => {
        clearTimeout(timer);
        blinkAnimation.stop();
      };
    }
  }, [fromBackupButton, visible, exportKeyAnimation, exportKeyScaleAnimation]);

  // 动画值 - 与转账弹窗保持一致
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.9)).current;

  // 弹窗动画控制 - 与转账弹窗保持一致
  const showModalAnimation = useCallback(() => {
    // 停止所有正在进行的动画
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
    // 停止所有正在进行的动画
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
      setSelectedAddress(currentAddress);
      // 延迟执行动画，避免与其他动画冲突
      setTimeout(() => {
        showModalAnimation();
      }, 100);
    }
  }, [visible, currentAddress, showModalAnimation]);

  // 获取私钥账户（不包括助记词派生账户）
  const privateKeyAccounts = accounts.filter(acc => acc.type === 'privateKey');

  // 切换助记词钱包展开状态
  const toggleWalletExpansion = (walletId: string) => {
    // 使用平台特定的动画配置
    if (Platform.OS === 'android') {
      LayoutAnimation.configureNext(
        LayoutAnimation.create(
          250,
          LayoutAnimation.Types.easeInEaseOut,
          LayoutAnimation.Properties.opacity
        )
      );
    } else {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }

    setExpandedWallets(prev => {
      const newSet = new Set(prev);
      if (newSet.has(walletId)) {
        newSet.delete(walletId);
      } else {
        newSet.add(walletId);
      }
      return newSet;
    });
  };

  const handleSwitchAccount = async () => {
    if (selectedAddress !== currentAddress) {
      await setCurrentAddress(selectedAddress);
      await setWalletMode('internal');

      // 获取账户名称
      const account = getAccount(selectedAddress);
      const accountName = account?.name || '';

      ToastManager.success({
        title: '账户切换成功',
        message: `已切换到 ${accountName}`,
      });
      hideModalAnimation(() => {
        onClose();
      });
    }
  };


  const handleExportPrivateKey = (account: WalletAccount) => {
    Alert.alert(
      '导出私钥',
      `确定要导出账户 "${account.name}" 的私钥吗？\n\n警告：\n• 私钥将被复制到剪贴板\n• 任何获得私钥的人都可以完全控制您的账户\n• 请确保在安全的环境中操作`,
      [
        {
          text: '取消',
          style: 'cancel',
        },
        {
          text: '导出',
          style: 'destructive',
          onPress: () => {
            // 检查支付密码
            if (!isPasswordSet) {
              Alert.alert(
                '请先设置支付密码',
                '为了保障您的资金安全，请先设置支付密码',
                [
                  { text: '取消', style: 'cancel' },
                  {
                    text: '设置密码',
                    style: 'default',
                    onPress: () => {
                      hideModalAnimation(() => {
                        onClose();
                        router.push('/(tabs)/?openPasswordModal=true');
                      });
                    }
                  }
                ]
              );
              return;
            }

            // 验证支付密码
            if (onRequestPasswordVerify) {
              hideModalAnimation(() => {
                onClose();
                setTimeout(() => {
                  onRequestPasswordVerify('exportPrivateKey', account);
                }, 100);
              });
            }
          },
        },
      ]
    );
  };


  const handleExportMnemonic = (wallet: MnemonicWallet) => {
    Alert.alert(
      '导出助记词',
      `确定要导出钱包 "${wallet.name}" 的助记词吗？\n\n警告：\n• 助记词将被复制到剪贴板\n• 任何获得助记词的人都可以完全控制您的所有派生账户\n• 请确保在安全的环境中操作`,
      [
        {
          text: '取消',
          style: 'cancel',
        },
        {
          text: '导出',
          style: 'destructive',
          onPress: () => {
            // 检查支付密码
            if (!isPasswordSet) {
              Alert.alert(
                '请先设置支付密码',
                '为了保障您的资金安全，请先设置支付密码',
                [
                  { text: '取消', style: 'cancel' },
                  {
                    text: '设置密码',
                    style: 'default',
                    onPress: () => {
                      hideModalAnimation(() => {
                        onClose();
                        router.push('/(tabs)/?openPasswordModal=true');
                      });
                    }
                  }
                ]
              );
              return;
            }

            // 验证支付密码
            if (onRequestPasswordVerify) {
              hideModalAnimation(() => {
                onClose();
                setTimeout(() => {
                  onRequestPasswordVerify('exportMnemonic', wallet);
                }, 100);
              });
            }
          },
        },
      ]
    );
  };


  const handleDeleteAccount = (account: WalletAccount) => {
    if (account.address === currentAddress) {
      ToastManager.error({
        title: '无法删除',
        message: '不能删除当前正在使用的账户',
      });
      return;
    }

    Alert.alert(
      '删除账户',
      `确定要删除账户 "${account.name}" 吗？\n\n地址: ${formatAddress(account.address)}\n\n此操作不可恢复，请确保已备份私钥。`,
      [
        {
          text: '取消',
          style: 'cancel',
        },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => {
            // 检查支付密码
            if (!isPasswordSet) {
              Alert.alert(
                '请先设置支付密码',
                '为了保障您的资金安全，请先设置支付密码',
                [
                  { text: '取消', style: 'cancel' },
                  {
                    text: '设置密码',
                    style: 'default',
                    onPress: () => {
                      hideModalAnimation(() => {
                        onClose();
                        router.push('/(tabs)/?openPasswordModal=true');
                      });
                    }
                  }
                ]
              );
              return;
            }

            // 验证支付密码
            if (onRequestPasswordVerify) {
              hideModalAnimation(() => {
                onClose();
                setTimeout(() => {
                  onRequestPasswordVerify('deleteAccount', account);
                }, 100);
              });
            }
          },
        },
      ]
    );
  };


  const handleDeleteMnemonicWallet = (wallet: MnemonicWallet) => {
    // 检查是否有正在使用的账户
    const hasCurrentAccount = wallet.derivedAccounts.some(acc => acc.address === currentAddress);
    if (hasCurrentAccount) {
      ToastManager.error({
        title: '无法删除',
        message: '该助记词钱包中有正在使用的账户',
      });
      return;
    }

    Alert.alert(
      '删除助记词钱包',
      `确定要删除钱包 "${wallet.name}" 吗？\n\n这将删除该钱包下的所有派生账户（${wallet.derivedAccounts.length}个）\n\n此操作不可恢复，请确保已备份助记词。`,
      [
        {
          text: '取消',
          style: 'cancel',
        },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => {
            // 检查支付密码
            if (!isPasswordSet) {
              Alert.alert(
                '请先设置支付密码',
                '为了保障您的资金安全，请先设置支付密码',
                [
                  { text: '取消', style: 'cancel' },
                  {
                    text: '设置密码',
                    style: 'default',
                    onPress: () => {
                      hideModalAnimation(() => {
                        onClose();
                        router.push('/(tabs)/?openPasswordModal=true');
                      });
                    }
                  }
                ]
              );
              return;
            }

            // 验证支付密码
            if (onRequestPasswordVerify) {
              hideModalAnimation(() => {
                onClose();
                setTimeout(() => {
                  onRequestPasswordVerify('deleteWallet', wallet);
                }, 100);
              });
            }
          },
        },
      ]
    );
  };

  const handleAddDerivedAccount = async (wallet: MnemonicWallet) => {
    try {
      const nextIndex = getNextDerivationIndex(wallet.derivedAccounts);
      const newAccount = deriveAccountFromMnemonic(wallet.mnemonic, nextIndex);

      await addDerivedAccount(wallet.id, {
        type: 'mnemonicDerived',
        address: newAccount.address,
        name: `${wallet.name} #${nextIndex + 1}`,
        privateKey: newAccount.privateKey,
        mnemonicId: wallet.id,
        derivationPath: newAccount.derivationPath,
        index: nextIndex,
        createdAt: Date.now(),
      });

      ToastManager.success({
        title: '派生成功',
        message: `已生成新账户 #${nextIndex + 1}`,
      });
    } catch (error) {
      ToastManager.error({
        title: '派生失败',
        message: error instanceof Error ? error.message : '未知错误',
      });
    }
  };

  const renderAccountItem = (account: WalletAccount, indented: boolean = false) => {
    const isSelected = selectedAddress === account.address;
    const isCurrent = currentAddress === account.address;

    return (
      <TouchableOpacity
        key={account.address}
        style={[
          styles.accountItem,
          indented && styles.indentedAccount,
          { backgroundColor: isCurrent ? (isDark ? '#4C1D95' : '#EDE9FE') : (isDark ? '#2D3748' : '#F7FAFC') },
          isSelected && styles.selectedAccount
        ]}
        onPress={() => setSelectedAddress(account.address)}
        activeOpacity={0.7}
      >
        <View style={styles.accountInfo}>
          <View style={styles.accountHeader}>
            <View style={styles.radioContainer}>
              <View style={[
                styles.radioOuter,
                { borderColor: isSelected ? '#8b5cf6' : (isDark ? '#4A5568' : '#CBD5E0') }
              ]}>
                {isSelected && <View style={styles.radioInner} />}
              </View>
            </View>
            <View style={styles.accountDetails}>
              <ThemedText style={[styles.accountName, { color: isDark ? '#fff' : '#1A202C' }]}>
                {account.name}
              </ThemedText>
              <ThemedText style={[styles.accountAddress, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                {formatAddress(account.address)}
              </ThemedText>
            </View>
          </View>
          <View style={styles.accountActions}>
            <Animated.View
              style={{
                opacity: exportKeyAnimation,
                transform: [{ scale: exportKeyScaleAnimation }]
              }}
            >
              <TouchableOpacity
                style={[
                  styles.actionButton,
                  {
                    backgroundColor: isDark ? '#4A5568' : '#E2E8F0'
                  }
                ]}
                onPress={() => handleExportPrivateKey(account)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="share-outline"
                  size={16}
                  color={isDark ? '#CBD5E0' : '#4A5568'}
                />
              </TouchableOpacity>
            </Animated.View>
            <TouchableOpacity
              style={[
                styles.actionButton,
                {
                  backgroundColor: isCurrent ? (isDark ? '#4A5568' : '#E2E8F0') : (isDark ? '#742A2A' : '#FED7D7'),
                  opacity: isCurrent ? 0.5 : 1,
                }
              ]}
              onPress={() => handleDeleteAccount(account)}
              activeOpacity={isCurrent ? 1 : 0.7}
              disabled={isCurrent}
            >
              <Ionicons
                name="trash-outline"
                size={16}
                color={isCurrent ? (isDark ? '#718096' : '#A0AEC0') : (isDark ? '#FED7D7' : '#C53030')}
              />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderMnemonicWallet = (wallet: MnemonicWallet) => {
    const isExpanded = expandedWallets.has(wallet.id);
    const hasCurrentAccount = wallet.derivedAccounts.some(acc => acc.address === currentAddress);

    return (
      <View key={wallet.id} style={styles.mnemonicWalletContainer}>
        {/* 助记词钱包头部 */}
        <TouchableOpacity
          style={[
            styles.mnemonicWalletHeader,
            { backgroundColor: isDark ? '#2D3748' : '#F7FAFC' }
          ]}
          onPress={() => toggleWalletExpansion(wallet.id)}
          activeOpacity={0.7}
        >
          <View style={styles.walletHeaderLeft}>
            <Ionicons
              name={isExpanded ? "chevron-down" : "chevron-forward"}
              size={20}
              color={isDark ? '#CBD5E0' : '#4A5568'}
            />
            <View style={styles.walletInfo}>
              <ThemedText style={[styles.walletName, { color: isDark ? '#fff' : '#1A202C' }]}>
                {wallet.name}
              </ThemedText>
              <ThemedText style={[styles.walletCount, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                {wallet.derivedAccounts.length} 个账户
              </ThemedText>
            </View>
          </View>
          <View style={styles.walletActions}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: isDark ? '#4A5568' : '#E2E8F0' }]}
              onPress={(e) => {
                e.stopPropagation();
                handleExportMnemonic(wallet);
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="key-outline" size={16} color={isDark ? '#CBD5E0' : '#4A5568'} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionButton,
                {
                  backgroundColor: hasCurrentAccount ? (isDark ? '#4A5568' : '#E2E8F0') : (isDark ? '#742A2A' : '#FED7D7'),
                  opacity: hasCurrentAccount ? 0.5 : 1,
                }
              ]}
              onPress={(e) => {
                e.stopPropagation();
                handleDeleteMnemonicWallet(wallet);
              }}
              activeOpacity={hasCurrentAccount ? 1 : 0.7}
              disabled={hasCurrentAccount}
            >
              <Ionicons
                name="trash-outline"
                size={16}
                color={hasCurrentAccount ? (isDark ? '#718096' : '#A0AEC0') : (isDark ? '#FED7D7' : '#C53030')}
              />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        {/* 展开的派生账户列表 */}
        {isExpanded && (
          <View style={styles.derivedAccountsList}>
            {wallet.derivedAccounts.map(account => renderAccountItem(account, true))}

            {/* 添加新派生账户按钮 */}
            <TouchableOpacity
              style={[
                styles.addDerivedButton,
                { backgroundColor: isDark ? '#4A5568' : '#E2E8F0' }
              ]}
              onPress={() => handleAddDerivedAccount(wallet)}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={20} color="#8b5cf6" />
              <ThemedText style={[styles.addDerivedText, { color: '#8b5cf6' }]}>
                添加派生账户
              </ThemedText>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <>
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
            <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
              内部钱包账户1
            </ThemedText>

            <View style={styles.contentWrapper}>
              <View style={styles.listContainer}>
                {privateKeyAccounts.length === 0 && mnemonicWallets.length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <Ionicons name="wallet-outline" size={48} color={isDark ? '#718096' : '#A0AEC0'} />
                    <ThemedText style={[styles.emptyText, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                      暂无账户
                    </ThemedText>
                    <ThemedText style={[styles.emptySubText, { color: isDark ? '#4A5568' : '#CBD5E0' }]}>
                      点击下方按钮创建您的第一个内部钱包
                    </ThemedText>
                  </View>
                ) : (
                  <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
                    {/* 私钥钱包部分 */}
                    {privateKeyAccounts.length > 0 && (
                      <View style={styles.section}>
                        <ThemedText style={[styles.sectionTitle, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                          私钥钱包
                        </ThemedText>
                        {privateKeyAccounts.map((account, index) => (
                          <View key={account.address}>
                            {renderAccountItem(account)}
                            {index < privateKeyAccounts.length - 1 && <View style={styles.separator} />}
                          </View>
                        ))}
                      </View>
                    )}

                    {/* 分割线 */}
                    {privateKeyAccounts.length > 0 && mnemonicWallets.length > 0 && (
                      <View style={[styles.divider, { backgroundColor: isDark ? '#4A5568' : '#E2E8F0' }]} />
                    )}

                    {/* 助记词钱包部分 */}
                    {mnemonicWallets.length > 0 && (
                      <View style={styles.section}>
                        <ThemedText style={[styles.sectionTitle, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                          助记词钱包
                        </ThemedText>
                        {mnemonicWallets.map((wallet, index) => (
                          <View key={wallet.id}>
                            {renderMnemonicWallet(wallet)}
                            {index < mnemonicWallets.length - 1 && <View style={styles.separator} />}
                          </View>
                        ))}
                      </View>
                    )}
                  </ScrollView>
                )}
              </View>

              <View style={styles.modalButtons}>
                {selectedAddress !== currentAddress && (privateKeyAccounts.length > 0 || mnemonicWallets.length > 0) && (
                  <CustomButton
                    title="切换账户"
                    onPress={handleSwitchAccount}
                    variant="primary"
                    fullWidth={true}
                    style={[styles.modalButton, { backgroundColor: '#8b5cf6' }] as any}
                  />
                )}

                <CustomButton
                  title="创建私钥钱包"
                  onPress={() => {
                    hideModalAnimation(() => {
                      onClose();
                      onCreatePrivateKeyAccount();
                    });
                  }}
                  variant="primary"
                  fullWidth={true}
                  style={[styles.modalButton, { backgroundColor: '#6b21a8' }] as any}
                />

                <CustomButton
                  title="创建助记词钱包"
                  onPress={() => {
                    hideModalAnimation(() => {
                      onClose();
                      onCreateMnemonicWallet();
                    });
                  }}
                  variant="primary"
                  fullWidth={true}
                  style={[styles.modalButton, { backgroundColor: '#6b21a8' }] as any}
                />

                <CustomButton
                  title="关闭"
                  onPress={() => {
                    hideModalAnimation(() => {
                      onClose();
                    });
                  }}
                  variant="secondary"
                  fullWidth={true}
                  style={styles.modalButton}
                />
              </View>
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>
    </>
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
    maxHeight: Platform.OS === 'android' ? '75%' : '85%',
    minHeight: Platform.OS === 'android' ? 550 : 650,
    borderRadius: 15,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  contentWrapper: {
    flex: 1,
    justifyContent: 'space-between',
  },
  listContainer: {
    flex: 1,
    marginBottom: 10,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
    marginLeft: 4,
  },
  divider: {
    height: 1,
    marginVertical: 20,
  },
  accountItem: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  indentedAccount: {
    marginLeft: 20,
  },
  selectedAccount: {
    borderColor: '#8b5cf6',
    borderWidth: 2,
  },
  accountInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  radioContainer: {
    marginRight: 12,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#8b5cf6',
  },
  accountDetails: {
    flex: 1,
  },
  accountName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  accountAddress: {
    fontSize: 14,
    fontFamily: 'monospace',
  },
  accountActions: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 12,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  separator: {
    height: 10,
  },
  mnemonicWalletContainer: {
    marginBottom: 10,
  },
  mnemonicWalletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    padding: 16,
  },
  walletHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  walletInfo: {
    marginLeft: 12,
    flex: 1,
  },
  walletName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  walletCount: {
    fontSize: 14,
  },
  walletActions: {
    flexDirection: 'row',
    gap: 8,
  },
  derivedAccountsList: {
    marginTop: 8,
  },
  addDerivedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    padding: 12,
    marginLeft: 20,
    marginTop: 8,
    gap: 8,
  },
  addDerivedText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubText: {
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.7,
  },
  modalButtons: {
    gap: 10,
    marginTop: 10,
    paddingBottom: 70,
  },
  modalButton: {
    borderRadius: 8,
  },
});