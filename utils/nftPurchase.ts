// NFT购买成功后跳转到添加收货地址页面的示例代码

import { router } from 'expo-router';
import { ToastManager } from '@/utils/toast';

// 示例：NFT购买成功后的处理函数
export const handleNFTPurchaseSuccess = async (nftData: any) => {
    try {
        // 1. 显示购买成功提示
        ToastManager.success({
            title: 'NFT购买成功',
            message: '恭喜您成功购买NFT！',
            duration: 2000,
        });

        // 2. 延迟跳转到添加收货地址页面
        setTimeout(() => {
            // 可以通过路由参数传递NFT信息
            router.push({
                pathname: '/add-shipping-address',
                params: {
                    nftId: nftData.id,
                    nftName: nftData.name,
                    purchaseId: nftData.purchaseId,
                    // 其他需要传递的参数
                }
            });
        }, 2000);

    } catch (error) {
        console.error('NFT购买成功处理出错:', error);
        ToastManager.error({
            title: '处理失败',
            message: '请稍后重试',
            duration: 2000,
        });
    }
};

// 在NFT购买页面中的使用示例
export const purchaseNFT = async (nftId: string) => {
    try {
        // 调用购买NFT的API
        const purchaseResult = await purchaseNFTApi(nftId);

        if (purchaseResult.success) {
            // 购买成功，跳转到添加收货地址页面
            await handleNFTPurchaseSuccess({
                id: nftId,
                name: purchaseResult.data.name,
                purchaseId: purchaseResult.data.purchaseId,
            });
        } else {
            ToastManager.error({
                title: '购买失败',
                message: purchaseResult.error || '请稍后重试',
                duration: 2000,
            });
        }
    } catch (error) {
        console.error('购买NFT出错:', error);
        ToastManager.error({
            title: '购买失败',
            message: '网络错误，请检查网络连接',
            duration: 2000,
        });
    }
};

// 模拟购买NFT的API调用
const purchaseNFTApi = async (nftId: string) => {
    // 这里应该是真实的API调用
    // 使用正确的API地址：https://life-mainnet.com/nft/v1/wallet
    return {
        success: true,
        data: {
            id: nftId,
            name: '示例NFT',
            purchaseId: 'purchase_' + Date.now(),
        }
    };
};
