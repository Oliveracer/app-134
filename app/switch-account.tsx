import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    StatusBar,
    Dimensions,
    Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useWallet, MnemonicWallet, WalletAccount, MnemonicDerivedAccount } from '../contexts/WalletContext';
import { formatAddress } from '../utils/format';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ThemedText } from '@/components/ThemedText';
import { ToastManager } from '../utils/toast';
import * as Clipboard from 'expo-clipboard';
import { deriveAccountFromMnemonic, getNextDerivationIndex } from '../utils/mnemonic';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function SwitchAccountScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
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
    } = useWallet();

    const [selectedAddress, setSelectedAddress] = useState<string>(currentAddress);
    const [expandedWallets, setExpandedWallets] = useState<Set<string>>(new Set());

    // 过滤出私钥账户
    const privateKeyAccounts = accounts.filter(acc => acc.type === 'privateKey');

    useEffect(() => {
        setSelectedAddress(currentAddress);
    }, [currentAddress]);

    const handleGoBack = () => {
        router.back();
    };

    const handleSwitchAccount = async () => {
        if (selectedAddress !== currentAddress) {
            await setCurrentAddress(selectedAddress);
            await setWalletMode('internal');
            ToastManager.success({ title: '账户切换成功' });
            router.replace('/(tabs)/');
        }
    };

    const handleDeleteAccount = (account: WalletAccount) => {
        Alert.alert(
            '删除账户',
            `确定要删除账户 "${account.name}" 吗？此操作不可撤销。`,
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '删除',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await removeAccount(account.address);
                            ToastManager.success({ title: '账户删除成功' });
                        } catch (error) {
                            ToastManager.error({ title: '删除失败', message: error instanceof Error ? error.message : '未知错误' });
                        }
                    },
                },
            ]
        );
    };

    const handleDeleteMnemonicWallet = (wallet: MnemonicWallet) => {
        Alert.alert(
            '删除助记词钱包',
            `确定要删除助记词钱包 "${wallet.name}" 吗？此操作不可撤销。`,
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '删除',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await removeMnemonicWallet(wallet.id);
                            ToastManager.success({ title: '助记词钱包删除成功' });
                        } catch (error) {
                            ToastManager.error({ title: '删除失败', message: error instanceof Error ? error.message : '未知错误' });
                        }
                    },
                },
            ]
        );
    };

    const handleDeleteDerivedAccount = (walletId: string, account: MnemonicDerivedAccount) => {
        Alert.alert(
            '删除派生账户',
            `确定要删除派生账户 "${account.name}" 吗？此操作不可撤销。`,
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '删除',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await removeDerivedAccount(walletId, account.address);
                            ToastManager.success({ title: '派生账户删除成功' });
                        } catch (error) {
                            ToastManager.error({ title: '删除失败', message: error instanceof Error ? error.message : '未知错误' });
                        }
                    },
                },
            ]
        );
    };

    const handleAddDerivedAccount = async (wallet: MnemonicWallet) => {
        try {
            const nextIndex = getNextDerivationIndex(wallet.derivedAccounts);
            const derivedAccount = await deriveAccountFromMnemonic(wallet.mnemonic, nextIndex);

            await addDerivedAccount(wallet.id, {
                type: 'mnemonicDerived',
                address: derivedAccount.address,
                name: `${wallet.name} #${nextIndex + 1}`,
                mnemonicId: wallet.id,
                derivationPath: derivedAccount.derivationPath,
                index: nextIndex,
                privateKey: derivedAccount.privateKey,
                createdAt: Date.now(),
            });

            ToastManager.success({ title: '派生账户创建成功' });
        } catch (error) {
            ToastManager.error({ title: '创建失败', message: error instanceof Error ? error.message : '未知错误' });
        }
    };

    const handleCopyAddress = async (address: string) => {
        await Clipboard.setString(address);
        ToastManager.success({ title: '地址已复制' });
    };

    const toggleWalletExpansion = (walletId: string) => {
        const newExpanded = new Set(expandedWallets);
        if (newExpanded.has(walletId)) {
            newExpanded.delete(walletId);
        } else {
            newExpanded.add(walletId);
        }
        setExpandedWallets(newExpanded);
    };

    const renderAccountItem = (account: WalletAccount) => (
        <TouchableOpacity
            style={[
                styles.accountItem,
                selectedAddress === account.address && styles.selectedAccountItem,
                { backgroundColor: isDark ? '#2D3748' : '#FFFFFF' }
            ]}
            onPress={() => setSelectedAddress(account.address)}
            activeOpacity={0.8}
        >
            <View style={styles.accountInfo}>
                <View style={styles.accountHeader}>
                    <ThemedText style={styles.accountName}>{account.name}</ThemedText>
                    <View style={styles.accountActions}>
                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => handleCopyAddress(account.address)}
                        >
                            <Ionicons name="copy-outline" size={16} color="#6B7280" />
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => handleDeleteAccount(account)}
                        >
                            <Ionicons name="trash-outline" size={16} color="#EF4444" />
                        </TouchableOpacity>
                    </View>
                </View>
                <ThemedText style={styles.accountAddress}>
                    {formatAddress(account.address)}
                </ThemedText>
            </View>
            {selectedAddress === account.address && (
                <View style={styles.selectedIndicator}>
                    <Ionicons name="checkmark-circle" size={20} color="#18AD53" />
                </View>
            )}
        </TouchableOpacity>
    );

    const renderMnemonicWallet = (wallet: MnemonicWallet) => (
        <View style={styles.mnemonicWalletContainer}>
            <TouchableOpacity
                style={[
                    styles.mnemonicWalletHeader,
                    { backgroundColor: isDark ? '#2D3748' : '#FFFFFF' }
                ]}
                onPress={() => toggleWalletExpansion(wallet.id)}
                activeOpacity={0.8}
            >
                <View style={styles.mnemonicWalletInfo}>
                    <ThemedText style={styles.mnemonicWalletName}>{wallet.name}</ThemedText>
                    <ThemedText style={styles.mnemonicWalletSubtitle}>
                        {wallet.derivedAccounts.length} 个派生账户
                    </ThemedText>
                </View>
                <View style={styles.mnemonicWalletActions}>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleAddDerivedAccount(wallet)}
                    >
                        <Ionicons name="add-circle-outline" size={20} color="#8b5cf6" />
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleDeleteMnemonicWallet(wallet)}
                    >
                        <Ionicons name="trash-outline" size={16} color="#EF4444" />
                    </TouchableOpacity>
                    <Ionicons
                        name={expandedWallets.has(wallet.id) ? "chevron-up" : "chevron-down"}
                        size={20}
                        color="#6B7280"
                    />
                </View>
            </TouchableOpacity>

            {expandedWallets.has(wallet.id) && (
                <View style={styles.derivedAccountsContainer}>
                    {wallet.derivedAccounts.map((account, index) => (
                        <TouchableOpacity
                            key={account.address}
                            style={[
                                styles.derivedAccountItem,
                                selectedAddress === account.address && styles.selectedAccountItem,
                                { backgroundColor: isDark ? '#1A202C' : '#F7FAFC' }
                            ]}
                            onPress={() => setSelectedAddress(account.address)}
                            activeOpacity={0.8}
                        >
                            <View style={styles.accountInfo}>
                                <View style={styles.accountHeader}>
                                    <ThemedText style={styles.accountName}>{account.name}</ThemedText>
                                    <View style={styles.accountActions}>
                                        <TouchableOpacity
                                            style={styles.actionButton}
                                            onPress={() => handleCopyAddress(account.address)}
                                        >
                                            <Ionicons name="copy-outline" size={16} color="#6B7280" />
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={styles.actionButton}
                                            onPress={() => handleDeleteDerivedAccount(wallet.id, account)}
                                        >
                                            <Ionicons name="trash-outline" size={16} color="#EF4444" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                                <ThemedText style={styles.accountAddress}>
                                    {formatAddress(account.address)}
                                </ThemedText>
                            </View>
                            {selectedAddress === account.address && (
                                <View style={styles.selectedIndicator}>
                                    <Ionicons name="checkmark-circle" size={20} color="#18AD53" />
                                </View>
                            )}
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

            {/* 顶部渐变背景 */}
            <LinearGradient
                colors={['#F0FDF4', '#FFFFFF']}
                style={styles.gradientBackground}
            />

            {/* 顶部导航栏 */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={handleGoBack}
                    activeOpacity={0.8}
                >
                    <Ionicons name="arrow-back" size={24} color="#1F2937" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>切换账户</Text>
                <View style={styles.placeholder} />
            </View>

            {/* 主要内容区域 */}
            <View style={styles.content}>
                <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                    {/* 私钥钱包部分 */}
                    {privateKeyAccounts.length > 0 && (
                        <View style={styles.section}>
                            <ThemedText style={styles.sectionTitle}>私钥钱包</ThemedText>
                            {privateKeyAccounts.map((account, index) => (
                                <View key={account.address}>
                                    {renderAccountItem(account)}
                                </View>
                            ))}
                        </View>
                    )}

                    {/* 分割线 */}
                    {privateKeyAccounts.length > 0 && mnemonicWallets.length > 0 && (
                        <View style={styles.divider} />
                    )}

                    {/* 助记词钱包部分 */}
                    {mnemonicWallets.length > 0 && (
                        <View style={styles.section}>
                            <ThemedText style={styles.sectionTitle}>助记词钱包</ThemedText>
                            {mnemonicWallets.map((wallet, index) => (
                                <View key={wallet.id}>
                                    {renderMnemonicWallet(wallet)}
                                </View>
                            ))}
                        </View>
                    )}

                    {/* 空状态 */}
                    {privateKeyAccounts.length === 0 && mnemonicWallets.length === 0 && (
                        <View style={styles.emptyState}>
                            <Ionicons name="wallet-outline" size={64} color="#8b5cf6" />
                            <ThemedText style={styles.emptyTitle}>暂无账户</ThemedText>
                            <ThemedText style={styles.emptySubtitle}>请先创建或导入钱包</ThemedText>
                        </View>
                    )}
                </ScrollView>

                {/* 底部按钮 */}
                {selectedAddress !== currentAddress && (privateKeyAccounts.length > 0 || mnemonicWallets.length > 0) && (
                    <View style={styles.bottomButton}>
                        <TouchableOpacity
                            style={styles.switchButton}
                            onPress={handleSwitchAccount}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.switchButtonText}>切换账户</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    gradientBackground: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 200,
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
        borderRadius: 20,
        backgroundColor: '#F3F4F6',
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
        paddingHorizontal: 20,
    },
    scrollView: {
        flex: 1,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 12,
    },
    accountItem: {
        borderRadius: 12,
        padding: 16,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    selectedAccountItem: {
        borderColor: '#18AD53',
        backgroundColor: '#F0FDF4',
    },
    accountInfo: {
        flex: 1,
    },
    accountHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    accountName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
    },
    accountAddress: {
        fontSize: 14,
        color: '#6B7280',
        fontFamily: 'monospace',
    },
    accountActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    actionButton: {
        padding: 8,
        marginLeft: 4,
    },
    selectedIndicator: {
        position: 'absolute',
        top: 12,
        right: 12,
    },
    mnemonicWalletContainer: {
        marginBottom: 8,
    },
    mnemonicWalletHeader: {
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    mnemonicWalletInfo: {
        flex: 1,
    },
    mnemonicWalletName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 4,
    },
    mnemonicWalletSubtitle: {
        fontSize: 14,
        color: '#6B7280',
    },
    mnemonicWalletActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    derivedAccountsContainer: {
        marginTop: 8,
        paddingLeft: 16,
    },
    derivedAccountItem: {
        borderRadius: 8,
        padding: 12,
        marginBottom: 4,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    separator: {
        height: 1,
        backgroundColor: '#E5E7EB',
        marginVertical: 8,
    },
    divider: {
        height: 1,
        backgroundColor: '#E5E7EB',
        marginVertical: 16,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1F2937',
        marginTop: 16,
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
    },
    bottomButton: {
        paddingVertical: 20,
        paddingHorizontal: 20,
    },
    switchButton: {
        backgroundColor: '#18AD53',
        borderRadius: 25,
        paddingVertical: 16,
        paddingHorizontal: 20,
        shadowColor: '#18AD53',
        shadowOffset: {
            width: 0,
            height: 3,
        },
        shadowOpacity: 0.2,
        shadowRadius: 6,
        elevation: 3,
    },
    switchButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
        letterSpacing: 0.3,
    },
});
