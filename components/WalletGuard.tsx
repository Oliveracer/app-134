import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useWallet } from '../contexts/WalletContext';

interface WalletGuardProps {
    children: React.ReactNode;
}

export const WalletGuard: React.FC<WalletGuardProps> = ({ children }) => {
    const router = useRouter();
    const { hasWallet, isLoading, currentAddress } = useWallet();

    useEffect(() => {
        // 等待加载完成
        if (isLoading) return;

        // 检查当前地址是否是硬件钱包的默认地址（表示没有真实钱包）
        const isDefaultHardwareAddress = currentAddress === '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';

        // 如果没有钱包或者当前地址是默认硬件地址，跳转到创建钱包页面
        if (!hasWallet || isDefaultHardwareAddress) {
            console.log('检测到新用户，跳转到创建钱包页面');
            router.replace('/create-account');
        }
    }, [isLoading, hasWallet, currentAddress, router]);

    // 如果正在加载，显示加载状态
    if (isLoading) {
        return (
            <View style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: '#ffffff'
            }}>
                <ActivityIndicator size="large" color="#8b5cf6" />
            </View>
        );
    }

    return <>{children}</>;
};
