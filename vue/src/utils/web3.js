// Web3 配置和工具函数
import { ethers } from 'ethers'

// 配置常量
export const CONFIG = {
    API_BASE: 'https://iaskj.work/api',
    RPC_URL: 'https://bsc-mainnet.nodereal.io/v1/a702c428f1ff4b20a63513e180e02ea9',
    CHAIN_ID: '0x38', // BNB Smart Chain
    USDT_ADDRESS: '0x55d398326f99059fF775485246999027B3197955',
    PAYMENT_ADDRESS: '0xD1265089bE1F35CdC21e5b70547Dbacfed713b2C',
    TOKEN_DECIMALS: 18,
    EXPLORER: 'https://bscscan.com'
}

// USDT ABI
export const USDT_ABI = [
    'function allowance(address owner, address spender) view returns (uint256)',
    'function approve(address spender, uint256 amount) returns (bool)',
    'function balanceOf(address account) view returns (uint256)'
]

// Payment ABI - 按照 purchase-flow-example.md
export const PAYMENT_ABI = [
    'function buyTravelCard(uint256 amount) external',
    'function buyTravelCard() external',
    'event TravelCardPurchased(address indexed buyer, uint256 amount, uint256 timestamp)'
]

// 验证配置
export const validateConfig = () => {
    console.log('验证Web3配置...')
    console.log('合约地址:', CONFIG.PAYMENT_ADDRESS)
    console.log('USDT地址:', CONFIG.USDT_ADDRESS)
    console.log('RPC URL:', CONFIG.RPC_URL)
    console.log('链ID:', CONFIG.CHAIN_ID)

    if (!CONFIG.PAYMENT_ADDRESS || CONFIG.PAYMENT_ADDRESS === '0x0000000000000000000000000000000000000000') {
        throw new Error('支付合约地址未配置')
    }

    if (!CONFIG.USDT_ADDRESS || CONFIG.USDT_ADDRESS === '0x0000000000000000000000000000000000000000') {
        throw new Error('USDT合约地址未配置')
    }

    if (!CONFIG.RPC_URL) {
        throw new Error('RPC URL未配置')
    }

    console.log('配置验证通过')
}

// 工具函数
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// 测试 RPC 连接
export const testRpcConnection = async (rpcUrl) => {
    console.log('测试 RPC 连接:', rpcUrl)
    try {
        const provider = new ethers.providers.JsonRpcProvider(rpcUrl)
        const blockNumber = await Promise.race([
            provider.getBlockNumber(),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('RPC 连接超时')), 10000)
            )
        ])
        console.log('RPC 连接成功，当前区块号:', blockNumber)
        return true
    } catch (error) {
        console.error('RPC 连接失败:', error.message)
        return false
    }
}

// 检查用户余额
export const checkUserBalance = async (signer, wallet, amount) => {
    console.log('开始检查用户余额')
    console.log('钱包地址:', wallet)
    console.log('需要金额:', amount)

    try {
        // 验证输入参数
        if (!signer) {
            throw new Error('Signer 未定义')
        }
        if (!wallet) {
            throw new Error('钱包地址未定义')
        }
        if (!amount) {
            throw new Error('需要金额未定义')
        }

        // 使用直接 RPC 连接而不是 MetaMask provider
        console.log('创建直接 RPC 连接...')
        const directProvider = new ethers.providers.JsonRpcProvider(CONFIG.RPC_URL)

        // 检查 BNB 余额（用于支付 gas 费）- 添加超时机制
        console.log('开始检查 BNB 余额...')
        const bnbBalance = await Promise.race([
            directProvider.getBalance(wallet),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('检查 BNB 余额超时')), 30000)
            )
        ])
        console.log('BNB 余额:', ethers.utils.formatEther(bnbBalance), 'BNB')

        // 提高 BNB 余额要求，确保足够支付 gas 费
        const minBnbRequired = ethers.utils.parseEther('0.005') // 提高到 0.005 BNB
        if (bnbBalance < minBnbRequired) {
            const currentBnb = ethers.utils.formatEther(bnbBalance)
            const requiredBnb = ethers.utils.formatEther(minBnbRequired)
            throw new Error(`BNB 余额不足，当前余额: ${currentBnb} BNB，至少需要: ${requiredBnb} BNB 来支付网络费用`)
        }

        // 检查 USDT 余额 - 使用直接 RPC 连接
        console.log('开始检查 USDT 余额...')
        const usdt = new ethers.Contract(CONFIG.USDT_ADDRESS, USDT_ABI, directProvider)
        const usdtBalance = await Promise.race([
            usdt.balanceOf(wallet),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('检查 USDT 余额超时')), 30000)
            )
        ])
        const amountParsed = ethers.utils.parseUnits(amount.toString(), CONFIG.TOKEN_DECIMALS)

        console.log('USDT 余额:', ethers.utils.formatUnits(usdtBalance, CONFIG.TOKEN_DECIMALS), 'USDT')
        console.log('需要 USDT:', ethers.utils.formatUnits(amountParsed, CONFIG.TOKEN_DECIMALS), 'USDT')

        if (usdtBalance < amountParsed) {
            throw new Error('USDT 余额不足')
        }

        console.log('余额检查通过')
        return true

    } catch (error) {
        console.error('检查用户余额失败:', error)

        // 优化错误提示
        if (error.message.includes('余额') || error.message.includes('不足')) {
            throw error // 余额错误已经很友好
        } else if (error.message.includes('超时') || error.message.includes('timeout')) {
            throw new Error('网络连接超时，请稍后重试')
        } else {
            throw new Error('余额检查失败，请稍后重试')
        }
    }
}

// 检查是否安装了钱包
export const checkWallet = () => {
    if (!window.ethereum) {
        throw new Error('未检测到钱包，请先安装钱包应用后再试')
    }
    return true
}

// 连接钱包
export const connectWallet = async () => {
    checkWallet()

    // 记录钱包类型，用于调试
    console.log('========== 钱包信息 ==========')
    console.log('钱包类型:', window.ethereum.isMetaMask ? 'MetaMask' : '自定义钱包')
    console.log('钱包对象:', window.ethereum)
    console.log('支持的方法:', Object.keys(window.ethereum).filter(key => typeof window.ethereum[key] === 'function'))

    // 使用 ethers v5 语法，与 testbuy.html 保持一致
    try {
        const provider = new ethers.providers.Web3Provider(window.ethereum)
        console.log('Provider 创建成功:', provider)

        await window.ethereum.request({ method: 'eth_requestAccounts' })
        console.log('账户请求成功')

        const signer = provider.getSigner()
        console.log('Signer 创建成功:', signer)
        console.log('Signer 类型:', signer.constructor.name)

        const wallet = await signer.getAddress()
        console.log('钱包地址:', wallet)
        console.log('========== 钱包连接完成 ==========')

        return { provider, signer, wallet }
    } catch (error) {
        console.error('========== 钱包连接失败 ==========')
        console.error('错误详情:', error)
        throw error
    }
}

// 切换到 BNB Chain
export const switchToBNBChain = async () => {
    checkWallet()

    const currentChainId = await window.ethereum.request({ method: 'eth_chainId' })
    if (currentChainId !== CONFIG.CHAIN_ID) {
        try {
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: CONFIG.CHAIN_ID }]
            })
        } catch (error) {
            if (error.code === 4902) {
                // 链不存在，添加链
                await window.ethereum.request({
                    method: 'wallet_addEthereumChain',
                    params: [{
                        chainId: CONFIG.CHAIN_ID,
                        chainName: 'BNB Smart Chain',
                        rpcUrls: [CONFIG.RPC_URL],
                        blockExplorerUrls: [CONFIG.EXPLORER],
                        nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 }
                    }]
                })
            } else {
                throw error
            }
        }
    }
}

// 检查 USDT 授权
export const checkUSDTAllowance = async (signer, wallet, amount) => {
    console.log('开始检查 USDT 授权')
    console.log('钱包地址:', wallet)
    console.log('支付金额:', amount)
    console.log('USDT 合约地址:', CONFIG.USDT_ADDRESS)
    console.log('支付合约地址:', CONFIG.PAYMENT_ADDRESS)

    try {
        // 验证输入参数
        if (!signer) {
            throw new Error('Signer 未定义')
        }
        if (!wallet) {
            throw new Error('钱包地址未定义')
        }
        if (!amount) {
            throw new Error('支付金额未定义')
        }

        // 解析支付金额
        const amountParsed = ethers.utils.parseUnits(amount.toString(), CONFIG.TOKEN_DECIMALS)
        console.log('所需授权金额:', amountParsed.toString())

        // 使用主节点检查授权
        console.log('使用主节点检查授权:', CONFIG.RPC_URL)

        // 创建 RPC 连接
        const provider = new ethers.providers.JsonRpcProvider(CONFIG.RPC_URL)
        const usdt = new ethers.Contract(CONFIG.USDT_ADDRESS, USDT_ABI, provider)

        // 检查授权额度（添加超时机制）
        console.log('检查授权额度...')
        const allowance = await Promise.race([
            usdt.allowance(wallet, CONFIG.PAYMENT_ADDRESS),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('检查授权额度超时')), 30000) // 增加到30秒
            )
        ])

        console.log('当前授权额度:', allowance.toString())

        // 比较授权额度
        const hasEnoughAllowance = allowance >= amountParsed
        console.log('授权额度是否足够:', hasEnoughAllowance)

        return hasEnoughAllowance

    } catch (error) {
        console.error('检查 USDT 授权失败:', error)

        // 优化错误提示
        if (error.message.includes('超时') || error.message.includes('timeout')) {
            throw new Error('网络连接超时，请稍后重试')
        } else {
            throw new Error('授权检查失败，请稍后重试')
        }
    }
}

// 授权 USDT
export const approveUSDT = async (signer, amount) => {
    console.log('开始授权 USDT')
    console.log('传入授权金额:', amount)

    try {
        // 验证输入参数
        if (!signer) {
            throw new Error('Signer 未定义')
        }

        // 获取钱包地址用于日志
        const wallet = await signer.getAddress()
        console.log('授权钱包地址:', wallet)

        // 创建 USDT 合约实例
        console.log('创建 USDT 合约实例...')
        console.log('USDT 合约地址:', CONFIG.USDT_ADDRESS)
        console.log('支付合约地址:', CONFIG.PAYMENT_ADDRESS)

        const usdt = new ethers.Contract(CONFIG.USDT_ADDRESS, USDT_ABI, signer)

        if (!usdt) {
            throw new Error('USDT 合约实例创建失败')
        }

        console.log('USDT 合约实例创建成功')

        // 解析授权金额 - 使用最大授权额度避免重复授权
        const maxAmount = ethers.constants.MaxUint256
        console.log('使用最大授权额度:', maxAmount.toString())
        console.log('授权给地址:', CONFIG.PAYMENT_ADDRESS)

        // 发送授权交易（增加超时时间）
        console.log('发送授权交易...')
        console.log('========== 授权交易参数 ==========')
        console.log('合约地址:', CONFIG.USDT_ADDRESS)
        console.log('授权对象:', CONFIG.PAYMENT_ADDRESS)
        console.log('授权金额:', maxAmount.toString())

        let approveTx
        try {
            approveTx = await Promise.race([
                usdt.approve(CONFIG.PAYMENT_ADDRESS, maxAmount),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('授权交易发送超时')), 60000)
                )
            ])
            console.log('授权交易返回对象:', approveTx)
            console.log('授权交易哈希:', approveTx.hash)
        } catch (approveError) {
            console.error('========== 授权交易发送失败 ==========')
            console.error('错误对象:', approveError)
            console.error('错误代码:', approveError.code)
            console.error('错误消息:', approveError.message)
            console.error('错误数据:', approveError.data)
            throw approveError
        }

        console.log('授权交易发送成功:', approveTx.hash)

        // 等待交易确认（增加超时时间）
        console.log('等待授权交易确认...')
        await Promise.race([
            approveTx.wait(),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('授权交易确认超时')), 180000) // 增加到3分钟
            )
        ])
        console.log('授权交易确认完成')

        return approveTx.hash

    } catch (error) {
        console.error('授权 USDT 失败:', error)
        console.error('错误类型:', error.code)
        console.error('错误消息:', error.message)

        // 提供更详细的错误信息
        let errorMessage = error.message

        // 用户拒绝
        if (error.code === 4001 || error.message.includes('User denied') || error.message.includes('user rejected')) {
            errorMessage = '您取消了授权操作，请重新尝试'
        }
        // 参数错误
        else if (error.code === 'INVALID_ARGUMENT' || error.message.includes('INVALID_ARGUMENT')) {
            errorMessage = '合约参数错误，请联系技术支持'
        }
        // 网络错误
        else if (error.message.includes('invalid value for value.hash')) {
            errorMessage = '钱包连接异常，请重新连接钱包后重试'
        } else if (error.message.includes('BAD_DATA')) {
            errorMessage = '网络数据异常，请检查网络连接后重试'
        }
        // Gas 不足
        else if (error.message.includes('insufficient funds') || error.message.includes('gas required exceeds')) {
            errorMessage = 'BNB 余额不足，无法支付网络费用'
        }
        // 超时
        else if (error.message.includes('timeout') || error.message.includes('超时')) {
            errorMessage = '网络超时，请稍后重试'
        }

        throw new Error(`授权 USDT 失败: ${errorMessage}`)
    }
}

// 调用支付合约 - 按照 purchase-flow-example.md 重构
export const callPaymentContract = async (signer, amount) => {
    console.log('开始调用支付合约')
    console.log('合约地址:', CONFIG.PAYMENT_ADDRESS)
    console.log('支付金额:', amount)

    if (!signer) {
        throw new Error('Signer 未定义')
    }
    if (!amount) {
        throw new Error('支付金额未定义')
    }

    try {
        // 检查 signer 的详细信息
        console.log('========== Signer 详细信息 ==========')
        console.log('Signer 对象:', signer)
        console.log('Signer 类型:', signer.constructor.name)
        console.log('Signer provider:', signer.provider)
        console.log('Signer _isSigner:', signer._isSigner)

        // 测试 signer 是否能正常工作
        try {
            const address = await signer.getAddress()
            console.log('Signer 地址获取成功:', address)
        } catch (signerError) {
            console.error('Signer 地址获取失败:', signerError)
            throw new Error('钱包签名器异常，请重新连接钱包')
        }

        // 1. 准备链上交互
        const usdt = new ethers.Contract(CONFIG.USDT_ADDRESS, USDT_ABI, signer)
        const payment = new ethers.Contract(CONFIG.PAYMENT_ADDRESS, PAYMENT_ABI, signer)
        const amountParsed = ethers.utils.parseUnits(amount.toString(), CONFIG.TOKEN_DECIMALS)

        console.log('解析后的金额:', amountParsed.toString())
        console.log('合约实例:', payment)
        console.log('合约方法:', Object.keys(payment.interface.functions))
        console.log('buyTravelCard 方法存在:', typeof payment.buyTravelCard)

        // 2. 授权已在外部处理，这里直接调用合约
        console.log('授权检查已在外部完成，直接调用合约')

        // 3. 调用支付合约（按照 purchase-flow-example.md 的流程）
        console.log('开始执行合约调用...')

        // 先检查合约版本兼容性
        let useParamVariant = true
        try {
            console.log('检查带参数版本...')
            await payment.callStatic['buyTravelCard(uint256)'](amountParsed)
            console.log('合约支持带参数版本')
        } catch (error) {
            const msg = error?.shortMessage || error?.message || ''
            console.log('带参数版本检查失败:', msg)
            if (msg.includes('missing revert data') || msg.includes('CALL_EXCEPTION')) {
                useParamVariant = false
                console.log('使用无参数版本')
            } else {
                throw error
            }
        }

        // 执行实际调用
        console.log('执行合约调用...')
        console.log('========== 合约调用参数 ==========')
        console.log('使用版本:', useParamVariant ? '带参数' : '无参数')
        console.log('合约地址:', CONFIG.PAYMENT_ADDRESS)
        console.log('调用金额:', amountParsed.toString())

        let payTx
        try {
            payTx = useParamVariant
                ? await payment['buyTravelCard(uint256)'](amountParsed)
                : await payment['buyTravelCard()']()
            console.log('合约调用返回对象:', payTx)
            console.log('支付交易哈希:', payTx.hash)
        } catch (callError) {
            console.error('========== 合约调用失败 ==========')
            console.error('错误对象:', callError)
            console.error('错误代码:', callError.code)
            console.error('错误消息:', callError.message)
            console.error('错误原因:', callError.reason)
            console.error('错误数据:', callError.data)
            throw callError
        }

        console.log('支付交易发送', payTx.hash)
        await payTx.wait()
        console.log('交易确认完成')

        return payTx.hash

    } catch (error) {
        console.error('调用支付合约失败:', error)
        console.error('错误类型:', error.code)

        // 优化错误提示
        let errorMessage = '支付失败，请重试'

        // 用户拒绝
        if (error.code === 4001 || error.message.includes('User denied') || error.message.includes('user rejected')) {
            errorMessage = '您取消了支付操作'
        }
        // Gas 不足
        else if (error.message.includes('insufficient funds') || error.message.includes('gas required exceeds')) {
            errorMessage = 'BNB 余额不足，无法支付网络费用'
        }
        // 超时
        else if (error.message.includes('timeout') || error.message.includes('超时')) {
            errorMessage = '支付超时，请稍后重试'
        }
        // 网络错误
        else if (error.message.includes('network') || error.message.includes('连接')) {
            errorMessage = '网络连接失败，请检查网络后重试'
        }

        throw new Error(errorMessage)
    }
}

// 轮询支付状态
export const pollPaymentStatus = async (orderNo, walletAddress, maxAttempts = 30) => {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        await sleep(2000)
        try {
            const { getOrderPaymentStatus } = await import('./api.js')
            const statusRes = await getOrderPaymentStatus(orderNo, walletAddress)
            const status = statusRes.data
            console.log(`第 ${attempt} 次轮询:`, status.payment_status)

            if (status.payment_status === 'confirmed') {
                console.log('支付已确认，订单状态：', status.order_status)
                return status
            }
        } catch (error) {
            console.log('查询支付状态失败:', error)
        }
    }

    throw new Error('支付确认超时')
}
