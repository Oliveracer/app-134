import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Image,
    TouchableOpacity,
    TextInput,
    ActivityIndicator,
    Alert,
    RefreshControl,
    Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useWallet } from '@/contexts/WalletContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ethers } from 'ethers';
import { CHAINS } from '@/constants/rpc';

// API 配置
const API_BASE = 'https://iaskj.work/api';
const PAYMENT_CONTRACT = '0xD1265089bE1F35CdC21e5b70547Dbacfed713b2C';
const USDT_CONTRACT = '0x55d398326f99059fF775485246999027B3197955';

// USDT ABI
const USDT_ABI = [
    'function balanceOf(address account) view returns (uint256)',
    'function allowance(address owner, address spender) view returns (uint256)',
    'function approve(address spender, uint256 amount) returns (bool)',
];

// 支付合约 ABI
const PAYMENT_ABI = [
    'function buyTravelCard(uint256 amount) external',
];

interface NFTProduct {
    id: number;
    name: string;
    description: string;
    image: string;
    price: string;
    currency: string;
    isOnSale: boolean;
    available: boolean;
    rewards: {
        nft?: { type: string; contractAddress: string };
        isa?: { amount: string; symbol: string };
        lif?: { amount: string; symbol: string };
    };
    supply: {
        total: number;
        sold: number;
        remaining: number;
    };
}

interface UserProfile {
    walletAddress: string;
    inviteCode: string;
    referrerAddress: string | null;
    referrerInviteCode: string | null;
    isTotalCodeUser: boolean;
}

interface ShippingAddress {
    id: number;
    recipientName: string;
    phoneNumber: string;
    addressDetail: string;
    country?: string;
    province?: string;
    city?: string;
    district?: string;
    postalCode?: string;
    isDefault: boolean;
}

export default function TravelNFTPage() {
    const { currentAddress, getAccount } = useWallet();
    const insets = useSafeAreaInsets();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [product, setProduct] = useState<NFTProduct | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [shippingAddresses, setShippingAddresses] = useState<ShippingAddress[]>([]);
    const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);

    // 购买流程状态
    const [showBuyModal, setShowBuyModal] = useState(false);
    const [inviteCode, setInviteCode] = useState('');
    const [inviteCodeLocked, setInviteCodeLocked] = useState(false);
    const [quantity, setQuantity] = useState(1); // 购买数量
    const [buyStep, setBuyStep] = useState(0); // 0: 表单, 1: 授权中, 2: 支付中, 3: 完成
    const [buyStatus, setBuyStatus] = useState('');

    // 加载数据
    useEffect(() => {
        loadAllData();
    }, [currentAddress]);

    const loadAllData = async () => {
        try {
            setLoading(true);
            // NFT产品信息总是加载
            await loadNFTProduct();

            // 只有在钱包连接时才加载用户信息和收货地址
            if (currentAddress) {
                await Promise.all([
                    loadUserProfile(),
                    loadShippingAddresses(),
                ]);
            }
        } catch (error: any) {
            console.error('加载数据失败:', error);
            Alert.alert('错误', error.message || '加载数据失败');
        } finally {
            setLoading(false);
        }
    };

    // 加载 NFT 产品信息
    const loadNFTProduct = async () => {
        const response = await fetch(`${API_BASE}/nfts/products`);
        const data = await response.json();
        if (data.success) {
            setProduct(data.data.product);
        } else {
            throw new Error(data.message || '获取产品信息失败');
        }
    };

    // 加载用户资料
    const loadUserProfile = async () => {
        if (!currentAddress) return;

        const response = await fetch(`${API_BASE}/users/profile?wallet_address=${currentAddress}`);
        const data = await response.json();
        if (data.success) {
            setUserProfile(data.data);

            // 自动填充邀请码
            if (data.data.referrerInviteCode) {
                setInviteCode(data.data.referrerInviteCode);
                setInviteCodeLocked(true);
            } else if (data.data.isTotalCodeUser) {
                setInviteCode('TOTAL2024');
                setInviteCodeLocked(true);
            }
        }
    };

    // 加载收货地址
    const loadShippingAddresses = async () => {
        if (!currentAddress) return;

        const response = await fetch(`${API_BASE}/shipping-addresses?wallet_address=${currentAddress}`);
        const data = await response.json();
        if (data.success) {
            setShippingAddresses(data.data);
            // 自动选择默认地址
            const defaultAddr = data.data.find((addr: ShippingAddress) => addr.isDefault);
            if (defaultAddr) {
                setSelectedAddressId(defaultAddr.id);
            }
        }
    };

    // 下拉刷新
    const onRefresh = async () => {
        setRefreshing(true);
        await loadAllData();
        setRefreshing(false);
    };

    // 开始购买
    const handleBuyClick = () => {
        if (!currentAddress) {
            Alert.alert('提示', '请先连接钱包');
            return;
        }

        if (shippingAddresses.length === 0) {
            Alert.alert('提示', '请先添加收货地址', [
                { text: '取消' },
                { text: '去添加', onPress: () => router.push('/add-shipping-address') }
            ]);
            return;
        }

        setShowBuyModal(true);
        setBuyStep(0);
        setBuyStatus('');
    };

    // 执行购买流程
    const executePurchase = async () => {
        try {
            if (!currentAddress || !product || !selectedAddressId) {
                throw new Error('缺少必要信息');
            }

            // 验证邀请码
            if (!inviteCode || inviteCode.trim().length === 0) {
                Alert.alert('错误', '请输入邀请码');
                return;
            }

            const trimmedCode = inviteCode.trim().toUpperCase();

            // 验证邀请码有效性
            setBuyStatus('验证邀请码...');
            const validateRes = await fetch(`${API_BASE}/users/validate-invite-code?code=${trimmedCode}`);
            const validateData = await validateRes.json();
            if (!validateData.success || !validateData.data.valid) {
                throw new Error('邀请码无效');
            }

            // 获取选中的收货地址
            const selectedAddr = shippingAddresses.find(addr => addr.id === selectedAddressId);
            if (!selectedAddr) {
                throw new Error('请选择收货地址');
            }

            // 1. 创建订单
            setBuyStep(0);
            setBuyStatus('创建订单...');
            const orderRes = await fetch(`${API_BASE}/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    wallet_address: currentAddress,
                    invite_code: trimmedCode,
                    quantity: quantity, // 添加购买数量
                    shipping_name: selectedAddr.recipientName,
                    shipping_phone: selectedAddr.phoneNumber,
                    shipping_address: `${selectedAddr.country || ''}${selectedAddr.province || ''}${selectedAddr.city || ''}${selectedAddr.district || ''}${selectedAddr.addressDetail}`,
                }),
            });

            const orderData = await orderRes.json();
            if (!orderData.success) {
                throw new Error(orderData.message || '创建订单失败');
            }

            const order = orderData.data;
            const orderNo = order.order_no || order.orderNo;
            const amount = order.amount || order.totalAmount;

            console.log('订单创建成功:', orderNo, '金额:', amount);

            // 2. 获取钱包私钥
            const account = getAccount(currentAddress);
            if (!account || !account.privateKey) {
                throw new Error('无法获取钱包私钥');
            }

            // 3. 连接到 BSC
            const provider = new ethers.JsonRpcProvider(CHAINS.bsc.rpcUrl);
            const wallet = new ethers.Wallet(account.privateKey, provider);

            // 4. 准备合约
            const usdt = new ethers.Contract(USDT_CONTRACT, USDT_ABI, wallet);
            const payment = new ethers.Contract(PAYMENT_CONTRACT, PAYMENT_ABI, wallet);
            const amountParsed = ethers.parseUnits(amount.toString(), 18);

            // 4.5. 检查 USDT 余额
            setBuyStep(1);
            setBuyStatus('检查 USDT 余额...');
            const balance = await usdt.balanceOf(currentAddress);
            console.log('USDT余额:', ethers.formatUnits(balance, 18));
            console.log('需要支付:', ethers.formatUnits(amountParsed, 18));

            if (balance < amountParsed) {
                throw new Error(`USDT 余额不足！\n当前余额: ${ethers.formatUnits(balance, 18)} USDT\n需要支付: ${ethers.formatUnits(amountParsed, 18)} USDT`);
            }

            // 5. 检查并授权 USDT
            setBuyStatus('检查 USDT 授权...');
            const allowance = await usdt.allowance(currentAddress, PAYMENT_CONTRACT);

            if (allowance < amountParsed) {
                setBuyStatus('正在授权 USDT...');
                const approveTx = await usdt.approve(PAYMENT_CONTRACT, amountParsed);
                console.log('授权交易已发送:', approveTx.hash);
                setBuyStatus('等待授权确认...');
                await approveTx.wait();
                console.log('授权完成');
            } else {
                console.log('USDT 已授权');
            }

            // 6. 调用支付合约
            setBuyStep(2);
            setBuyStatus('正在发送支付交易...');
            const payTx = await payment.buyTravelCard(amountParsed);
            console.log('支付交易已发送:', payTx.hash);

            setBuyStatus('等待支付确认...');
            const receipt = await payTx.wait();
            console.log('支付完成:', receipt);

            // 7. 回传交易哈希给后端（容错处理）
            setBuyStatus('通知服务器...');
            try {
                const notifyRes = await fetch(`${API_BASE}/orders/${orderNo}/confirm-payment`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        buyer_address: currentAddress,
                        payment_tx_hash: payTx.hash,
                        paid_amount: parseFloat(amount),
                        confirmer: 'app',
                    }),
                });

                if (!notifyRes.ok) {
                    console.warn('通知服务器失败，但支付已完成，继续轮询状态');
                }
            } catch (notifyError) {
                console.warn('通知服务器出错，但支付已完成，继续轮询状态:', notifyError);
            }

            // 8. 轮询支付状态
            setBuyStatus('等待支付确认...');
            let paymentConfirmed = false;
            for (let i = 0; i < 30; i++) {
                await new Promise(resolve => setTimeout(resolve, 2000));
                try {
                    const statusRes = await fetch(`${API_BASE}/orders/${orderNo}/payment-status?wallet_address=${currentAddress}`);
                    const statusData = await statusRes.json();

                    if (statusData.success && statusData.data.payment_status === 'confirmed') {
                        console.log('支付已确认');
                        paymentConfirmed = true;
                        break;
                    }
                } catch (pollError) {
                    console.warn(`轮询第${i + 1}次失败:`, pollError);
                }
            }

            // 9. 完成
            setBuyStep(3);
            setBuyStatus(paymentConfirmed ? '购买成功！' : '支付已提交，请稍后查看订单状态');

            setTimeout(() => {
                setShowBuyModal(false);
                setBuyStep(0); // 重置状态
                setBuyStatus('');

                Alert.alert(
                    paymentConfirmed ? '购买成功' : '支付已提交',
                    paymentConfirmed
                        ? 'NFT 及奖励将在几分钟内发放到您的钱包'
                        : '交易已提交到区块链，请稍后在订单记录中查看状态',
                    [
                        { text: '查看订单', onPress: () => router.push('/(nft-tabs)/orders') },
                        { text: '确定', onPress: () => loadAllData() }
                    ]
                );
            }, 2000);

        } catch (error: any) {
            console.error('购买失败:', error);
            let errorMsg = error.message || '购买失败';

            // 友好的错误提示
            if (errorMsg.includes('余额不足') || errorMsg.includes('insufficient funds') || errorMsg.includes('transfer amount exceeds balance')) {
                // 保持详细的余额信息
                if (!errorMsg.includes('当前余额')) {
                    errorMsg = 'USDT 余额不足，请先充值';
                }
            } else if (errorMsg.includes('user rejected')) {
                errorMsg = '您取消了交易';
            } else if (errorMsg.includes('邀请码')) {
                // 保持原错误信息
            }

            // 重置状态
            setBuyStep(0);
            setBuyStatus('');
            setShowBuyModal(false);

            Alert.alert('购买失败', errorMsg, [
                {
                    text: 'OK',
                    onPress: () => {
                        // 如果是余额不足，返回商城页面
                        if (errorMsg.includes('余额不足') || errorMsg.includes('insufficient funds') || errorMsg.includes('transfer amount exceeds balance')) {
                            router.push('/(nft-tabs)/nft-mall');
                        }
                    }
                }
            ]);
        }
    };

    // 移除钱包检查，允许浏览详情页

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>加载中...</Text>
            </View>
        );
    }

    if (!product) {
        return (
            <View style={styles.errorContainer}>
                <Ionicons name="warning-outline" size={64} color="#999" />
                <Text style={styles.errorText}>暂无产品信息</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* 渐变背景 - 顶部到屏幕二分之一 */}
            <LinearGradient
                colors={['#C8E6C9', '#E8F5E9', '#F1F8E9', '#FFFFFF']}
                style={styles.gradientBackground}
            />

            {/* 顶部导航栏 */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={24} color="#000000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>NFT</Text>
                <View style={styles.headerSpacer} />
            </View>

            <ScrollView
                style={styles.scrollView}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                showsVerticalScrollIndicator={false}
            >
                {/* NFT 图片展示区 */}
                <View style={styles.nftVisualSection}>
                    <View style={styles.nftIconContainer}>
                        {/* NFT图片 */}
                        <View style={styles.nftIconWrapper}>
                            <Image
                                source={{ uri: product.image }}
                                style={styles.nftIconImage}
                                resizeMode="contain"
                            />
                        </View>
                        {/* 展台底座 */}
                        <Image
                            source={require('@/assets/img/6824.png')}
                            style={styles.platformImage}
                            resizeMode="contain"
                        />
                    </View>
                </View>

                {/* NFT 信息区域 */}
                <View style={styles.nftInfoSection}>
                    <Text style={styles.nftTitle}>冰雪文旅NFT</Text>

                    {/* 限量标签 */}
                    <View style={styles.limitedTagContainer}>
                        <View style={styles.limitedTagWrapper}>
                            <LinearGradient
                                colors={['rgba(143, 242, 118, 1)', 'rgba(62, 255, 196, 1)']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.limitedTagLeft}
                            >
                                <Text style={styles.limitedTagText}>限量</Text>
                            </LinearGradient>
                            <View style={styles.limitedTagRight}>
                                <Text style={styles.quantityText}>{product.supply.remaining}份</Text>
                            </View>
                        </View>
                    </View>

                    <Text style={styles.benefitsHeading}>NFT的权益</Text>

                    {/* 权益列表 */}
                    <View style={styles.benefitsList}>
                        <View style={styles.benefitItem}>
                            <View style={styles.benefitIcon}>
                                <Ionicons name="checkmark" size={12} color="#18AD53" />
                            </View>
                            <Text style={styles.benefitText}>玉泉鹿鸣谷（原玉泉国际狩猎场）</Text>
                        </View>

                        <View style={styles.benefitItem}>
                            <View style={styles.benefitIcon}>
                                <Ionicons name="checkmark" size={12} color="#18AD53" />
                            </View>
                            <Text style={styles.benefitText}>太平湖温泉酒店</Text>
                        </View>

                        <View style={styles.benefitItem}>
                            <View style={styles.benefitIcon}>
                                <Ionicons name="checkmark" size={12} color="#18AD53" />
                            </View>
                            <Text style={styles.benefitText}>上京国际滑雪场</Text>
                        </View>

                        <View style={styles.benefitItem}>
                            <View style={styles.benefitIcon}>
                                <Ionicons name="checkmark" size={12} color="#18AD53" />
                            </View>
                            <Text style={styles.benefitText}>20次卡门票赠送（凭实体卡入场）</Text>
                        </View>

                        <View style={styles.benefitItem}>
                            <View style={styles.benefitIcon}>
                                <Ionicons name="checkmark" size={12} color="#18AD53" />
                            </View>
                            <Text style={styles.benefitText}>每次门票单价198元</Text>
                        </View>
                    </View>
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* 底部购买按钮 */}
            <View style={[
                styles.bottomContainer,
                {
                    paddingBottom: Math.max(insets.bottom, Platform.OS === 'ios' ? 34 : 16),
                }
            ]}>
                <TouchableOpacity
                    style={[
                        styles.buyButton,
                        !product.available && styles.buyButtonDisabled
                    ]}
                    onPress={handleBuyClick}
                    disabled={!product.available}
                >
                    <Text style={styles.buyButtonText}>
                        {product.available ? '立即购买' : '已售罄'}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* 购买弹窗 */}
            {showBuyModal && (
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>购买 NFT</Text>

                        {buyStep === 0 && (
                            <ScrollView
                                style={styles.modalScrollView}
                                showsVerticalScrollIndicator={true}
                            >
                                {/* 购买数量选择 */}
                                <View style={styles.formGroup}>
                                    <Text style={styles.formLabel}>购买数量 *</Text>
                                    <View style={styles.quantityControl}>
                                        <TouchableOpacity
                                            style={[
                                                styles.quantityButton,
                                                quantity <= 1 && styles.quantityButtonDisabled
                                            ]}
                                            onPress={() => setQuantity(Math.max(1, quantity - 1))}
                                            disabled={quantity <= 1}
                                        >
                                            <Ionicons name="remove" size={20} color={quantity <= 1 ? '#C7C7CC' : '#007AFF'} />
                                        </TouchableOpacity>

                                        <TextInput
                                            style={styles.quantityInput}
                                            value={quantity.toString()}
                                            onChangeText={(text) => {
                                                const num = parseInt(text) || 1;
                                                setQuantity(Math.max(1, Math.min(product?.supply.remaining || 1, num)));
                                            }}
                                            keyboardType="number-pad"
                                            maxLength={3}
                                        />

                                        <TouchableOpacity
                                            style={[
                                                styles.quantityButton,
                                                quantity >= (product?.supply.remaining || 1) && styles.quantityButtonDisabled
                                            ]}
                                            onPress={() => setQuantity(Math.min(product?.supply.remaining || 1, quantity + 1))}
                                            disabled={quantity >= (product?.supply.remaining || 1)}
                                        >
                                            <Ionicons
                                                name="add"
                                                size={20}
                                                color={quantity >= (product?.supply.remaining || 1) ? '#C7C7CC' : '#007AFF'}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                    <Text style={styles.formHint}>
                                        总价: {product ? (parseFloat(product.price) * quantity).toFixed(2) : '0.00'} {product?.currency}
                                    </Text>
                                    <Text style={styles.formHint}>
                                        库存剩余: {product?.supply.remaining || 0} 个
                                    </Text>
                                </View>

                                {/* 邀请码输入 */}
                                <View style={styles.formGroup}>
                                    <Text style={styles.formLabel}>邀请码 *</Text>
                                    <TextInput
                                        style={[
                                            styles.formInput,
                                            inviteCodeLocked && styles.formInputDisabled
                                        ]}
                                        value={inviteCode}
                                        onChangeText={setInviteCode}
                                        placeholder="请输入邀请码"
                                        editable={!inviteCodeLocked}
                                        autoCapitalize="characters"
                                    />
                                    {inviteCodeLocked && (
                                        <Text style={styles.formHint}>
                                            已自动填充您的推荐人邀请码
                                        </Text>
                                    )}
                                </View>

                                {/* 收货地址选择 */}
                                <View style={styles.formGroup}>
                                    <Text style={styles.formLabel}>收货地址 *</Text>
                                    {shippingAddresses.map((addr) => (
                                        <TouchableOpacity
                                            key={addr.id}
                                            style={[
                                                styles.addressItem,
                                                selectedAddressId === addr.id && styles.addressItemSelected
                                            ]}
                                            onPress={() => setSelectedAddressId(addr.id)}
                                        >
                                            <View style={styles.addressRadio}>
                                                {selectedAddressId === addr.id && (
                                                    <View style={styles.addressRadioInner} />
                                                )}
                                            </View>
                                            <View style={styles.addressInfo}>
                                                <Text style={styles.addressName}>
                                                    {addr.recipientName} {addr.phoneNumber}
                                                </Text>
                                                <Text style={styles.addressDetail} numberOfLines={2}>
                                                    {addr.addressDetail}
                                                </Text>
                                            </View>
                                        </TouchableOpacity>
                                    ))}
                                    <TouchableOpacity
                                        style={styles.addAddressButton}
                                        onPress={() => {
                                            setShowBuyModal(false);
                                            router.push('/add-shipping-address');
                                        }}
                                    >
                                        <Ionicons name="add-circle-outline" size={20} color="#007AFF" />
                                        <Text style={styles.addAddressText}>添加新地址</Text>
                                    </TouchableOpacity>
                                </View>
                            </ScrollView>
                        )}

                        {buyStep === 0 && (
                            <View style={styles.modalButtons}>
                                <TouchableOpacity
                                    style={styles.modalCancelButton}
                                    onPress={() => setShowBuyModal(false)}
                                >
                                    <Text style={styles.modalCancelText}>取消</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.modalConfirmButton}
                                    onPress={executePurchase}
                                >
                                    <Text style={styles.modalConfirmText}>确认购买</Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {buyStep > 0 && (
                            <View style={styles.progressContainer}>
                                <ActivityIndicator size="large" color="#007AFF" />
                                <Text style={styles.progressText}>{buyStatus}</Text>

                                {/* 进度步骤 */}
                                <View style={styles.stepsContainer}>
                                    <View style={styles.stepItem}>
                                        <View style={[
                                            styles.stepCircle,
                                            buyStep >= 1 && styles.stepCircleActive
                                        ]}>
                                            {buyStep > 1 ? (
                                                <Ionicons name="checkmark" size={16} color="#fff" />
                                            ) : (
                                                <Text style={styles.stepNumber}>1</Text>
                                            )}
                                        </View>
                                        <Text style={styles.stepLabel}>授权 USDT</Text>
                                    </View>

                                    <View style={styles.stepLine} />

                                    <View style={styles.stepItem}>
                                        <View style={[
                                            styles.stepCircle,
                                            buyStep >= 2 && styles.stepCircleActive
                                        ]}>
                                            {buyStep > 2 ? (
                                                <Ionicons name="checkmark" size={16} color="#fff" />
                                            ) : (
                                                <Text style={styles.stepNumber}>2</Text>
                                            )}
                                        </View>
                                        <Text style={styles.stepLabel}>支付</Text>
                                    </View>

                                    <View style={styles.stepLine} />

                                    <View style={styles.stepItem}>
                                        <View style={[
                                            styles.stepCircle,
                                            buyStep >= 3 && styles.stepCircleActive
                                        ]}>
                                            {buyStep === 3 ? (
                                                <Ionicons name="checkmark" size={16} color="#fff" />
                                            ) : (
                                                <Text style={styles.stepNumber}>3</Text>
                                            )}
                                        </View>
                                        <Text style={styles.stepLabel}>完成</Text>
                                    </View>
                                </View>
                            </View>
                        )}
                    </View>
                </View>
            )}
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
        left: 0,
        right: 0,
        top: 0,
        height: '25%',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: '#666',
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        padding: 20,
    },
    errorText: {
        marginTop: 16,
        fontSize: 18,
        fontWeight: '600',
        color: '#3C3C43',
    },
    errorSubText: {
        marginTop: 8,
        fontSize: 14,
        color: '#8E8E93',
        textAlign: 'center',
    },
    backHomeButton: {
        marginTop: 24,
        backgroundColor: '#007AFF',
        paddingHorizontal: 32,
        paddingVertical: 12,
        borderRadius: 8,
    },
    backHomeText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 8,
        paddingTop: Platform.OS === 'ios' ? 50 : 20,
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000000',
    },
    headerSpacer: {
        width: 40,
    },
    scrollView: {
        flex: 1,
    },
    nftVisualSection: {
        height: 200,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 30,
        backgroundColor: 'transparent',
    },
    nftIconContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    nftIconWrapper: {
        width: 120,
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
    },
    nftIconImage: {
        width: 100,
        height: 100,
    },
    platformImage: {
        width: 220,
        height: 80,
        marginTop: 8,
    },
    nftInfoSection: {
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    nftTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 12,
        color: '#1A202C',
    },
    limitedTagContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    limitedTagWrapper: {
        flexDirection: 'row',
        borderRadius: 6,
        overflow: 'hidden',
    },
    limitedTagLeft: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        justifyContent: 'center',
        alignItems: 'center',
    },
    limitedTagRight: {
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 12,
        paddingVertical: 4,
        justifyContent: 'center',
        alignItems: 'center',
    },
    limitedTagText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '600',
    },
    quantityText: {
        fontSize: 12,
        color: '#374151',
        fontWeight: '600',
    },
    benefitsHeading: {
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 16,
        color: '#1A202C',
    },
    benefitsList: {
        gap: 12,
        alignItems: 'center',
    },
    benefitItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'center',
        width: '100%',
        paddingHorizontal: 20,
    },
    benefitIcon: {
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: '#F0FDF4',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        marginTop: 2,
    },
    benefitText: {
        fontSize: 14,
        color: '#6B7280',
        flex: 1,
        textAlign: 'left',
    },
    bottomContainer: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#FFFFFF',
    },
    nftImage: {
        width: '100%',
        height: '85%',
        resizeMode: 'cover',
    },
    infoCard: {
        backgroundColor: '#fff',
        padding: 20,
        marginTop: 16,
        marginHorizontal: 16,
        borderRadius: 12,
    },
    productName: {
        fontSize: 24,
        fontWeight: '700',
        color: '#000',
        marginBottom: 8,
    },
    productDesc: {
        fontSize: 14,
        color: '#666',
        lineHeight: 20,
        marginBottom: 16,
    },
    priceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    priceLabel: {
        fontSize: 16,
        color: '#666',
    },
    priceValue: {
        fontSize: 20,
        fontWeight: '700',
        color: '#FF3B30',
    },
    stockRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    stockLabel: {
        fontSize: 16,
        color: '#666',
    },
    stockValue: {
        fontSize: 16,
        color: '#007AFF',
    },
    rewardsCard: {
        backgroundColor: '#fff',
        padding: 20,
        marginTop: 16,
        marginHorizontal: 16,
        borderRadius: 12,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#000',
        marginBottom: 16,
    },
    rewardItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
    },
    rewardText: {
        fontSize: 16,
        color: '#333',
        marginLeft: 12,
    },
    userCard: {
        backgroundColor: '#fff',
        padding: 20,
        marginTop: 16,
        marginHorizontal: 16,
        borderRadius: 12,
    },
    userItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
    },
    userLabel: {
        fontSize: 14,
        color: '#666',
    },
    userValue: {
        fontSize: 14,
        color: '#000',
        fontWeight: '500',
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'transparent',
        paddingHorizontal: 20,
        paddingVertical: 12,
        paddingBottom: Platform.OS === 'ios' ? 20 : 12,
    },
    buyButton: {
        backgroundColor: '#1A1A1A',
        borderRadius: 20,
        paddingVertical: 10,
        paddingHorizontal: 75,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 4,
        marginBottom: 40,
    },
    buyButtonDisabled: {
        backgroundColor: '#ccc',
    },
    buyButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
    modalOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: '#fff',
        borderRadius: 16,
        width: '100%',
        maxWidth: 500,
        maxHeight: '85%',
        overflow: 'hidden',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#000',
        paddingVertical: 16,
        paddingHorizontal: 24,
        textAlign: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E5EA',
    },
    modalScrollView: {
        maxHeight: '70vh',
        paddingHorizontal: 24,
        paddingTop: 16,
    },
    formGroup: {
        marginBottom: 16,
    },
    formLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#000',
        marginBottom: 8,
    },
    formInput: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        backgroundColor: '#fff',
    },
    formInputDisabled: {
        backgroundColor: '#f5f5f5',
        color: '#999',
    },
    formHint: {
        fontSize: 12,
        color: '#999',
        marginTop: 4,
    },
    quantityControl: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 8,
    },
    quantityButton: {
        width: 40,
        height: 40,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    quantityButtonDisabled: {
        borderColor: '#E5E5EA',
        backgroundColor: '#F2F2F7',
    },
    quantityInput: {
        width: 80,
        height: 40,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        marginHorizontal: 12,
        textAlign: 'center',
        fontSize: 18,
        fontWeight: '600',
        color: '#000',
    },
    addressItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        padding: 12,
        borderWidth: 1,
        borderColor: '#E5E5EA',
        borderRadius: 10,
        marginBottom: 10,
        backgroundColor: '#F9F9F9',
    },
    addressItemSelected: {
        borderColor: '#007AFF',
        borderWidth: 2,
        backgroundColor: '#F0F8FF',
    },
    addressRadio: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#ddd',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    addressRadioInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#007AFF',
    },
    addressInfo: {
        flex: 1,
        marginLeft: 10,
    },
    addressName: {
        fontSize: 15,
        fontWeight: '600',
        color: '#000',
        marginBottom: 6,
    },
    addressDetail: {
        fontSize: 13,
        color: '#666',
        lineHeight: 20,
    },
    addAddressButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        borderWidth: 1,
        borderColor: '#007AFF',
        borderRadius: 8,
        borderStyle: 'dashed',
    },
    addAddressText: {
        fontSize: 14,
        color: '#007AFF',
        marginLeft: 8,
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
        backgroundColor: '#fff',
        gap: 12,
    },
    modalCancelButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#007AFF',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    modalCancelText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#007AFF',
    },
    modalConfirmButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 10,
        backgroundColor: '#007AFF',
        alignItems: 'center',
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 3,
    },
    modalConfirmText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    progressContainer: {
        alignItems: 'center',
        paddingVertical: 20,
    },
    progressText: {
        fontSize: 16,
        color: '#333',
        marginTop: 16,
        marginBottom: 24,
    },
    stepsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
    },
    stepItem: {
        alignItems: 'center',
    },
    stepCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#ddd',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    stepCircleActive: {
        backgroundColor: '#007AFF',
    },
    stepNumber: {
        fontSize: 14,
        fontWeight: '600',
        color: '#fff',
    },
    stepLabel: {
        fontSize: 12,
        color: '#666',
    },
    stepLine: {
        width: 40,
        height: 2,
        backgroundColor: '#ddd',
        marginBottom: 24,
        marginHorizontal: 8,
    },
    // 新增样式 - NFT详情页
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 50 : 20,
        paddingBottom: 16,
    },
    topTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#000',
    },
    nftCardContainer: {
        alignItems: 'center',
        paddingVertical: 12,
    },
    stampCard: {
        width: 180,
        height: 180,
        backgroundColor: '#6B9AC4',
        borderRadius: 14,
        padding: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 6,
    },
    stampBorder: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 8,
        borderColor: '#fff',
        borderStyle: 'solid',
        overflow: 'hidden',
    },
    stampText: {
        fontSize: 10,
        color: '#666',
        textAlign: 'center',
        paddingVertical: 4,
        backgroundColor: '#fff',
    },
    cardBase: {
        width: 200,
        height: 25,
        backgroundColor: 'rgba(144, 238, 144, 0.3)',
        borderRadius: 100,
        marginTop: -12,
        transform: [{ scaleY: 0.3 }],
    },
    productInfoSection: {
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 8,
    },
    productTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#000',
        marginBottom: 8,
    },
    priceContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    priceBadge: {
        backgroundColor: '#4CAF50',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 4,
        marginRight: 8,
    },
    priceBadgeText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#fff',
    },
    stockText: {
        fontSize: 16,
        color: '#666',
    },
    rightsLabel: {
        fontSize: 14,
        color: '#999',
    },
    benefitsCard: {
        backgroundColor: '#F5F5F5',
        marginHorizontal: 20,
        marginTop: 8,
        padding: 16,
        borderRadius: 12,
    },
    benefitsTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#000',
        marginBottom: 8,
    },
    benefitsSubtitle: {
        fontSize: 13,
        color: '#666',
        lineHeight: 20,
        marginBottom: 16,
    },
    benefitsList: {
        gap: 12,
    },
    benefitItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    benefitText: {
        fontSize: 14,
        color: '#333',
        marginLeft: 8,
        flex: 1,
    },
});

