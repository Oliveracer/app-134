// 收货地址相关API工具函数

export interface ShippingAddress {
    id?: number;
    address: string;
    house_number: string;
    recipient_name: string;
    phone_number: string;
    is_default?: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
    timestamp?: number;
}

// API基础配置
const API_BASE_URL = 'https://iaskj.work/api';

// 获取当前用户钱包地址
const getWalletAddress = (): string => {
    // 这里需要从钱包上下文获取当前用户的钱包地址
    // 暂时返回空字符串，实际使用时需要传入
    return '';
};

// 通用API调用函数
const apiCall = async (endpoint: string, options: RequestInit = {}, walletAddress?: string): Promise<ApiResponse<any>> => {
    try {
        const currentWalletAddress = walletAddress || getWalletAddress();

        if (!currentWalletAddress) {
            return {
                success: false,
                error: '缺少钱包地址，请先连接钱包'
            };
        }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
            ...options,
        });

        const result = await response.json();

        if (response.ok) {
            return { success: true, data: result.data, timestamp: result.timestamp };
        } else {
            return {
                success: false,
                error: result.error || result.message || '请求失败',
                message: result.message
            };
        }
    } catch (error) {
        console.error('API调用错误:', error);
        return {
            success: false,
            error: '网络错误，请检查网络连接'
        };
    }
};

// 新增收货地址
export const addShippingAddress = async (
    addressData: Omit<ShippingAddress, 'id' | 'created_at' | 'updated_at'>,
    walletAddress?: string
): Promise<ApiResponse<ShippingAddress>> => {
    // 转换字段名以匹配后端API
    const apiData = {
        wallet_address: walletAddress,
        recipient_name: addressData.recipient_name,
        phone_number: addressData.phone_number,
        address_detail: `${addressData.address} ${addressData.house_number}`,
        is_default: addressData.is_default || false,
    };

    return await apiCall('/shipping-addresses', {
        method: 'POST',
        body: JSON.stringify(apiData),
    }, walletAddress);
};

// 获取收货地址列表
export const getShippingAddresses = async (walletAddress?: string): Promise<ApiResponse<{ addresses: ShippingAddress[], total: number }>> => {
    return await apiCall('/shipping-addresses', {
        method: 'GET',
    }, walletAddress);
};

// 更新收货地址
export const updateShippingAddress = async (
    id: number,
    addressData: Partial<ShippingAddress>,
    walletAddress?: string
): Promise<ApiResponse<ShippingAddress>> => {
    return await apiCall(`/shipping-addresses/${id}`, {
        method: 'PUT',
        body: JSON.stringify(addressData),
    }, walletAddress);
};

// 删除收货地址
export const deleteShippingAddress = async (id: number, walletAddress?: string): Promise<ApiResponse<void>> => {
    return await apiCall(`/shipping-addresses/${id}`, {
        method: 'DELETE',
    }, walletAddress);
};

// 表单验证工具函数
export const validateShippingAddress = (addressData: Partial<ShippingAddress>): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];

    if (!addressData.address?.trim()) {
        errors.push('地址不能为空');
    } else if (addressData.address.length > 500) {
        errors.push('地址长度不能超过500字符');
    }

    if (!addressData.house_number?.trim()) {
        errors.push('门牌号不能为空');
    } else if (addressData.house_number.length > 100) {
        errors.push('门牌号长度不能超过100字符');
    }

    if (!addressData.recipient_name?.trim()) {
        errors.push('收货人不能为空');
    } else if (addressData.recipient_name.length > 100) {
        errors.push('收货人姓名长度不能超过100字符');
    }

    if (!addressData.phone_number?.trim()) {
        errors.push('手机号不能为空');
    } else if (addressData.phone_number.length < 8 || addressData.phone_number.length > 20) {
        errors.push('手机号长度应为8-20字符');
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
};
