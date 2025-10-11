const BASE_URL = 'https://iaskj.work'

// 简单的请求封装
const request = async (url, { method = 'GET', params, body } = {}) => {
    let fullUrl = `${BASE_URL}${url}`
    const headers = {}
    if (params && Object.keys(params).length) {
        const usp = new URLSearchParams(params)
        fullUrl += (fullUrl.includes('?') ? '&' : '?') + usp.toString()
    }
    let payload
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json'
        payload = JSON.stringify(body)
    }
    try {
        const res = await fetch(fullUrl, { method, headers, body: payload })
        const data = await res.json().catch(() => ({}))
        if (!res.ok || data.success === false) {
            let msg = data?.message || `请求失败(${res.status})`
            if (res.status === 502) {
                msg = '服务器暂时不可用，请稍后重试'
            } else if (res.status === 503) {
                msg = '服务维护中，请稍后重试'
            } else if (res.status >= 500) {
                msg = '服务器错误，请稍后重试'
            }
            throw new Error(msg)
        }
        return data
    } catch (error) {
        // 处理网络错误
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            throw new Error('服务器断开，请联系管理员')
        }
        // 处理其他网络相关错误
        if (error.message.includes('Failed to fetch') ||
            error.message.includes('NetworkError') ||
            error.message.includes('ERR_NETWORK') ||
            error.message.includes('ERR_CONNECTION')) {
            throw new Error('服务器断开，请联系管理员')
        }
        // 重新抛出其他错误
        throw error
    }
}

// 用户资料
export const getUserProfile = (walletAddress) => {
    return request('/api/users/profile', {
        params: { wallet_address: walletAddress }
    })
}

// 收货地址
export const getShippingAddresses = (walletAddress) => {
    return request('/api/shipping-addresses', {
        params: { wallet_address: walletAddress }
    })
}

export const createShippingAddress = (payload) => {
    return request('/api/shipping-addresses', {
        method: 'POST',
        body: payload
    })
}

export const updateShippingAddress = (id, payload) => {
    return request(`/api/shipping-addresses/${id}`, {
        method: 'PUT',
        body: payload
    })
}

export const deleteShippingAddress = (id, walletAddress) => {
    return request(`/api/shipping-addresses/${id}`, {
        method: 'DELETE',
        params: { wallet_address: walletAddress }
    })
}

// 推荐汇总
export const getReferralSummary = ({ walletAddress, page = 1, pageSize = 10, commissionType } = {}) => {
    const params = { wallet_address: walletAddress, page, page_size: pageSize }
    if (commissionType) params.commission_type = commissionType
    return request('/api/referrals/summary', { params })
}

// NFT产品列表
export const getNFTProducts = () => {
    return request('/api/nfts/products')
}

// 订单相关接口
export const createOrder = (orderData) => {
    return request('/api/orders', {
        method: 'POST',
        body: orderData
    })
}

export const confirmPayment = (orderNo, paymentData) => {
    return request(`/api/orders/${orderNo}/confirm-payment`, {
        method: 'POST',
        body: paymentData
    })
}

export const getOrderPaymentStatus = (orderNo, walletAddress) => {
    return request(`/api/orders/${orderNo}/payment-status`, {
        params: { wallet_address: walletAddress }
    })
}

export const getOrderDetail = (orderNo, walletAddress) => {
    return request(`/api/orders/${orderNo}`, {
        params: { wallet_address: walletAddress }
    })
}

export const getOrders = (walletAddress) => {
    return request('/api/orders', {
        params: { wallet_address: walletAddress }
    })
}

// 验证邀请码
export const validateInviteCode = (code) => {
    return request('/api/users/validate-invite-code', {
        params: { code: code }
    })
}

// 获取已购买的NFT
export const getPurchasedNFTs = (walletAddress) => {
    return request('/api/nfts/my-collection', {
        params: { wallet_address: walletAddress }
    })
}


