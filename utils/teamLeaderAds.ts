import { ethers } from 'ethers';

// API配置
const BASE_URL = 'https://life-mainnet.com';
const CTOC_BASE_URL = `${BASE_URL}/ctoc/v1`;

// 智能合约地址（更新于2025-10-11，根据后端文档）
const ESCROW_CONTRACT_ADDRESS = '0xB9c04De2803d668277271eBcaE7239161fDAdEb1';
const USDT_CONTRACT_ADDRESS = '0x2695975b097d248384Cc1872C18Ea3cF031FfBBF';

// Escrow合约ABI（根据后端文档更新）
const ESCROW_ABI = [
  {
    "type": "function",
    "name": "lockFunds",
    "stateMutability": "payable",
    "payable": true,
    "inputs": [{"name": "orderId", "type": "string"}],
    "outputs": []
  },
  {
    "type": "function",
    "name": "lockERC20Funds",
    "constant": false,
    "payable": false,
    "inputs": [
      {"name": "token", "type": "address"},
      {"name": "amount", "type": "uint256"},
      {"name": "orderId", "type": "string"}
    ],
    "outputs": [{"name": "", "type": "uint256"}]
  }
];

// ERC20 ABI（根据后端文档更新）
const ERC20_ABI = [
  {
    "type": "function",
    "name": "approve",
    "stateMutability": "nonpayable",
    "inputs": [
      {"name": "spender", "type": "address"},
      {"name": "amount", "type": "uint256"}
    ],
    "outputs": [{"name": "", "type": "bool"}]
  },
  {
    "type": "function",
    "name": "allowance",
    "stateMutability": "view",
    "inputs": [
      {"name": "owner", "type": "address"},
      {"name": "spender", "type": "address"}
    ],
    "outputs": [{"name": "", "type": "uint256"}]
  },
  {
    "type": "function",
    "name": "balanceOf",
    "stateMutability": "view",
    "inputs": [{"name": "account", "type": "address"}],
    "outputs": [{"name": "", "type": "uint256"}]
  }
];

/**
 * 获取Provider和Signer
 */
async function getProviderAndSigner(privateKey: string) {
  const provider = new ethers.JsonRpcProvider('https://life-mainnet.com');
  const wallet = new ethers.Wallet(privateKey, provider);
  return { provider, signer: wallet };
}

/**
 * 锁定LIF资产（原生代币）
 * @param privateKey 用户私钥
 * @param amount 锁定金额（以LIF为单位）
 * @returns txHash 交易哈希
 */
export async function lockLifAssets(
  privateKey: string,
  amount: string
): Promise<string> {
  try {
    const { signer } = await getProviderAndSigner(privateKey);

    // 创建Escrow合约实例
    const escrowContract = new ethers.Contract(
      ESCROW_CONTRACT_ADDRESS,
      ESCROW_ABI,
      signer
    );

    // 将金额转换为Wei（LIF使用18位小数）
    const amountInWei = ethers.parseEther(amount);

    // 生成临时订单ID
    const tempOrderId = `TEMP_${Date.now()}`;

    // 调用lockFunds方法锁定LIF
    const tx = await escrowContract.lockFunds(tempOrderId, { value: amountInWei });
    const receipt = await tx.wait();

    // 返回交易哈希
    return receipt.hash;
  } catch (error: any) {
    console.error('锁定LIF资产失败:', error);

    // 处理常见错误
    if (error.message?.includes('insufficient funds')) {
      throw new Error('账户余额不足，请确保有足够的LIF支付Gas费');
    }
    if (error.message?.includes('user rejected')) {
      throw new Error('用户取消了交易');
    }

    throw new Error(error.message || '锁定LIF资产失败');
  }
}

/**
 * 锁定USDT资产（ERC20代币）
 * @param privateKey 用户私钥
 * @param amount USDT金额（以USDT为单位）
 * @returns txHash 交易哈希
 */
export async function lockUsdtAssets(
  privateKey: string,
  amount: string
): Promise<string> {
  try {
    const { signer } = await getProviderAndSigner(privateKey);
    const walletAddress = await signer.getAddress();

    // 创建USDT合约实例
    const usdtContract = new ethers.Contract(
      USDT_CONTRACT_ADDRESS,
      ERC20_ABI,
      signer
    );

    // USDT使用6位小数
    const amountInUnits = ethers.parseUnits(amount, 6);

    // 检查授权额度
    const currentAllowance = await usdtContract.allowance(
      walletAddress,
      ESCROW_CONTRACT_ADDRESS
    );

    // 如果授权额度不足，先进行授权（授权双倍以避免频繁授权）
    if (currentAllowance < amountInUnits) {
      const approveAmount = amountInUnits * BigInt(2);
      const approveTx = await usdtContract.approve(
        ESCROW_CONTRACT_ADDRESS,
        approveAmount
      );
      await approveTx.wait();
    }

    // 创建Escrow合约实例
    const escrowContract = new ethers.Contract(
      ESCROW_CONTRACT_ADDRESS,
      ESCROW_ABI,
      signer
    );

    // 生成临时订单ID
    const tempOrderId = `TEMP_${Date.now()}`;

    // 调用lockERC20Funds方法锁定USDT
    const tx = await escrowContract.lockERC20Funds(
      USDT_CONTRACT_ADDRESS,
      amountInUnits,
      tempOrderId
    );
    const receipt = await tx.wait();

    // 返回交易哈希
    return receipt.hash;
  } catch (error: any) {
    console.error('锁定USDT资产失败:', error);

    // 处理常见错误
    if (error.message?.includes('insufficient funds')) {
      throw new Error('账户余额不足，请确保有足够的LIF支付Gas费');
    }
    if (error.message?.includes('user rejected')) {
      throw new Error('用户取消了交易');
    }
    if (error.message?.includes('allowance')) {
      throw new Error('USDT授权失败，请重试');
    }

    throw new Error(error.message || '锁定USDT资产失败');
  }
}

/**
 * 创建卖单接口参数
 */
export interface CreateSellOrderParams {
  walletAddress: string;
  privateKey: string;
  orderType: 'sell';
  assetType: 'LIF' | 'USDT';
  fiatCurrency: 'CNY';
  unitPrice: number;
  totalAmount: number;
  minLimit: number;
  maxLimit: number;
  paymentMethods: number[];
  transactionReminder?: string;
  autoReply?: string;
  paymentTimeout?: number; // 付款时限（分钟），10-30，默认30
}

/**
 * 创建买单接口参数
 */
export interface CreateBuyOrderParams {
  walletAddress: string;
  orderType: 'buy';
  assetType: 'LIF' | 'USDT';
  fiatCurrency: 'CNY';
  unitPrice: number;
  totalAmount: number;
  minLimit: number;
  maxLimit: number;
  paymentMethods: number[];
  transactionReminder?: string;
  autoReply?: string;
  paymentTimeout?: number; // 付款时限（分钟），10-30，默认30
}

/**
 * 创建卖单
 */
export async function createSellOrder(params: CreateSellOrderParams): Promise<any> {
  try {
    console.log('[createSellOrder] 开始创建卖单，参数:', JSON.stringify(params, null, 2));

    // 1. 先锁定资产，获取交易哈希
    let lockTxHash: string;
    if (params.assetType === 'LIF') {
      lockTxHash = await lockLifAssets(params.privateKey, params.totalAmount.toString());
    } else {
      lockTxHash = await lockUsdtAssets(params.privateKey, params.totalAmount.toString());
    }

    console.log('[createSellOrder] 资产锁定成功，交易哈希:', lockTxHash);

    // 2. 构建请求体（根据最新API文档更新）
    const requestBody = {
      lif_amount: String(params.totalAmount),
      price_per_lif: String(params.unitPrice),
      lock_tx_hash: lockTxHash,
      supported_payment_method_ids: params.paymentMethods,
      min_trade_amount: Number(params.minLimit),
      max_trade_amount: Number(params.maxLimit),
      payment_timeout_minutes: params.paymentTimeout || 30, // 使用用户选择的付款时限，默认30分钟
      description: params.transactionReminder || params.autoReply || '',
      asset_symbol: params.assetType,
      quote_currency: params.fiatCurrency,
    };

    console.log('[createSellOrder] 请求体:', JSON.stringify(requestBody, null, 2));

    // 3. 调用创建卖单API
    const response = await fetch(`${CTOC_BASE_URL}/team-leader/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Wallet-Address': params.walletAddress,
      },
      body: JSON.stringify(requestBody),
    });

    console.log('[createSellOrder] 响应状态:', response.status, response.statusText);

    if (!response.ok) {
      const errorData = await response.json();
      console.error('[createSellOrder] 响应错误:', JSON.stringify(errorData, null, 2));

      // 显示详细的验证错误
      if (errorData.error?.details) {
        console.error('[createSellOrder] 验证错误详情:', JSON.stringify(errorData.error.details, null, 2));
      }

      throw new Error(errorData.message || '创建卖单失败');
    }

    const result = await response.json();
    console.log('[createSellOrder] 响应结果:', result);

    if (result.code !== 200) {
      console.error('[createSellOrder] 业务错误:', result.message);
      throw new Error(result.message || '创建卖单失败');
    }

    console.log('[createSellOrder] 创建卖单成功');
    return result;
  } catch (error: any) {
    console.error('[createSellOrder] 创建卖单失败:', error);
    throw new Error(error.message || '创建卖单失败');
  }
}

/**
 * 创建买单
 */
export async function createBuyOrder(params: CreateBuyOrderParams): Promise<any> {
  try {
    console.log('[createBuyOrder] 开始创建买单，参数:', JSON.stringify(params, null, 2));

    // 计算总CNY金额
    const totalCnyAmount = params.totalAmount * params.unitPrice;

    // 将支付方式ID映射为支付方式类型
    const paymentTypeMap: { [key: number]: string } = {
      1: 'bank_card',
      2: 'alipay',
      3: 'wechat',
    };

    const supportedPaymentTypes = params.paymentMethods
      .map(id => paymentTypeMap[id])
      .filter((type): type is string => type !== undefined);

    if (supportedPaymentTypes.length === 0) {
      throw new Error('请至少选择一种支付方式');
    }

    // 构建请求体（根据最新API文档更新，支持max_trade_amount可选参数）
    const requestBody: any = {
      price_per_lif: String(params.unitPrice),
      supported_user_payment_types: supportedPaymentTypes,
      total_cny_amount: totalCnyAmount,
      min_trade_amount: Number(params.minLimit),
      payment_timeout_minutes: params.paymentTimeout || 30, // 使用用户选择的付款时限，默认30分钟
      description: params.transactionReminder || params.autoReply || '',
      asset_symbol: params.assetType,
      quote_currency: params.fiatCurrency,
    };

    // 添加最大交易金额（可选参数，根据最新文档新增）
    if (params.maxLimit && params.maxLimit > 0) {
      requestBody.max_trade_amount = Number(params.maxLimit);
    }

    console.log('[createBuyOrder] 请求体:', JSON.stringify(requestBody, null, 2));

    // 调用创建买单API
    const response = await fetch(`${CTOC_BASE_URL}/team-leader/buy-orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Wallet-Address': params.walletAddress,
      },
      body: JSON.stringify(requestBody),
    });

    console.log('[createBuyOrder] 响应状态:', response.status, response.statusText);

    if (!response.ok) {
      const errorData = await response.json();
      console.error('[createBuyOrder] 响应错误:', JSON.stringify(errorData, null, 2));

      // 显示详细的验证错误
      if (errorData.error?.details) {
        console.error('[createBuyOrder] 验证错误详情:', JSON.stringify(errorData.error.details, null, 2));
      }

      throw new Error(errorData.message || '创建买单失败');
    }

    const result = await response.json();
    console.log('[createBuyOrder] 响应结果:', result);

    if (result.code !== 200) {
      console.error('[createBuyOrder] 业务错误:', result.message);
      throw new Error(result.message || '创建买单失败');
    }

    console.log('[createBuyOrder] 创建买单成功');
    return result;
  } catch (error: any) {
    console.error('[createBuyOrder] 创建买单失败:', error);
    throw new Error(error.message || '创建买单失败');
  }
}

// ==================== 广告管理 API ====================

/**
 * 订单状态类型
 */
export type OrderStatus = 'listed' | 'paused' | 'partially_filled' | 'completed' | 'cancelled' | 'expired';

/**
 * 卖单接口
 */
export interface SellOrder {
  id: string;
  order_no: string;
  asset_symbol: string;
  asset_decimals: number;
  asset_contract_address: string | null;
  quote_currency: string;
  status: OrderStatus;
  lif_amount: string;
  remaining_amount: string;
  pending_amount: string;
  available_amount: string;
  price_per_lif: string;
  total_cny_amount: string;
  min_trade_amount: string;
  max_trade_amount: string;
  payment_timeout_minutes: number;
  confirm_timeout_minutes: number;
  description?: string;
  trade_count: number;
  sold_amount: string;
  earned_amount: string;
  created_at: string;
  expires_at: string | null;
  lock_tx_hash?: string;
  payment_methods?: Array<{
    id: number;
    method_type: string;
    method_name: string;
    account_name?: string;
  }>;
}

/**
 * 买单接口
 */
export interface BuyOrder {
  id: string;
  order_no: string;
  asset_symbol: string;
  asset?: {
    symbol: string;
    display_symbol: string;
    type: string;
    decimals: number;
    contract_address: string | null;
    quote_currency: string;
  };
  status: OrderStatus;
  total_cny_amount: string;
  remaining_cny_amount: string;
  pending_cny_amount: string;
  available_cny_amount: string;
  price_per_lif: string;
  max_lif_amount: string;
  min_trade_amount: string;
  description?: string;
  payment_timeout_minutes: number;
  supported_user_payment_types?: string[];
  trade_count: number;
  created_at: string;
  expires_at: string | null;
}

export type TeamLeaderAdType = 'sell' | 'buy';

export interface TeamLeaderAdPaymentMethod {
  id: number;
  methodType: string;
  methodName: string;
  accountName?: string;
  displayName: string;
}

export interface TeamLeaderAd {
  id: string;
  orderId: string;
  orderNo: string;
  orderType: TeamLeaderAdType;
  status: OrderStatus;
  assetType: string;
  fiatCurrency: string;
  unitPrice: number;
  totalAmount: number;
  availableAmount: number;
  minLimit: number;
  maxLimit: number;
  paymentMethods: TeamLeaderAdPaymentMethod[];
  paymentTimeoutMinutes?: number;
  confirmTimeoutMinutes?: number;
  description?: string;
  createdAt: string;
  expiresAt: string | null;
  assetDecimals?: number;
  totalFiatAmount?: number;
  availableFiatAmount?: number;
  rawOrder: SellOrder | BuyOrder;
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  alipay: '支付宝',
  wechat: '微信',
  wechat_pay: '微信',
  bank_card: '银行借记卡',
  bank: '银行借记卡',
  bank_transfer: '银行转账',
};

const parseNumber = (value: string | number | null | undefined): number => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return 0;
    }

    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
};

const safeDivide = (numerator: number, denominator: number): number => {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return 0;
  }
  return numerator / denominator;
};

const mapSellPaymentMethods = (order: SellOrder): TeamLeaderAdPaymentMethod[] => {
  return (order.payment_methods ?? []).map((method) => ({
    id: method.id,
    methodType: method.method_type,
    methodName: method.method_name,
    accountName: method.account_name,
    displayName: method.account_name
      ? `${method.method_name}(${method.account_name})`
      : method.method_name,
  }));
};

const mapBuyPaymentMethods = (order: BuyOrder): TeamLeaderAdPaymentMethod[] => {
  return (order.supported_user_payment_types ?? []).map((method, index) => {
    const displayName = PAYMENT_METHOD_LABELS[method] ?? method;
    return {
      id: index,
      methodType: method,
      methodName: displayName,
      displayName,
    };
  });
};

const normalizeSellOrder = (order: SellOrder): TeamLeaderAd => {
  const unitPrice = parseNumber(order.price_per_lif);
  const availableAmount = parseNumber(order.available_amount || order.remaining_amount);
  const orderId = String(order.id);

  return {
    id: `sell_${orderId}`,
    orderId,
    orderNo: order.order_no,
    orderType: 'sell',
    status: order.status,
    assetType: order.asset_symbol,
    fiatCurrency: order.quote_currency || 'CNY',
    unitPrice,
    totalAmount: parseNumber(order.lif_amount),
    availableAmount,
    minLimit: parseNumber(order.min_trade_amount),
    maxLimit: parseNumber(order.max_trade_amount),
    paymentMethods: mapSellPaymentMethods(order),
    paymentTimeoutMinutes: order.payment_timeout_minutes,
    confirmTimeoutMinutes: order.confirm_timeout_minutes,
    description: order.description,
    createdAt: order.created_at,
    expiresAt: order.expires_at,
    assetDecimals: order.asset_decimals,
    totalFiatAmount: parseNumber(order.total_cny_amount),
    availableFiatAmount: unitPrice > 0 ? availableAmount * unitPrice : 0,
    rawOrder: order,
  };
};

const normalizeBuyOrder = (order: BuyOrder): TeamLeaderAd => {
  const price = parseNumber(order.price_per_lif);
  const totalCny = parseNumber(order.total_cny_amount);
  const remainingCny = parseNumber(order.remaining_cny_amount);
  const availableCny = parseNumber(order.available_cny_amount);
  const maxLif = parseNumber(order.max_lif_amount);
  const orderId = String(order.id);

  const totalAsset = maxLif > 0 ? maxLif : safeDivide(totalCny, price);
  const availableAssetBase = availableCny > 0 ? availableCny : remainingCny;
  const availableAsset = safeDivide(availableAssetBase, price);

  return {
    id: `buy_${orderId}`,
    orderId,
    orderNo: order.order_no,
    orderType: 'buy',
    status: order.status,
    assetType: order.asset_symbol,
    fiatCurrency: order.asset?.quote_currency || 'CNY',
    unitPrice: price,
    totalAmount: totalAsset,
    availableAmount: availableAsset,
    minLimit: parseNumber(order.min_trade_amount),
    maxLimit: totalCny,
    paymentMethods: mapBuyPaymentMethods(order),
    paymentTimeoutMinutes: order.payment_timeout_minutes,
    description: order.description,
    createdAt: order.created_at,
    expiresAt: order.expires_at,
    assetDecimals: order.asset?.decimals,
    totalFiatAmount: totalCny,
    availableFiatAmount: availableAssetBase,
    rawOrder: order,
  };
};

/**
 * 分页信息
 */
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
  hasPrev: boolean;
}

/**
 * 分页列表响应
 */
interface PaginatedResponse<T> {
  code: number;
  message: string;
  data?: {
    data: T[];
    pagination: Pagination;
  };
  timestamp?: string;
}

/**
 * 获取我的卖单列表
 */
export async function getMySellOrders(
  walletAddress: string,
  params?: {
    status?: 'all' | OrderStatus;
    page?: number;
    limit?: number;
  }
): Promise<{ data: SellOrder[]; pagination: Pagination }> {
  try {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());

    const response = await fetch(
      `${CTOC_BASE_URL}/team-leader/orders?${query.toString()}`,
      {
        method: 'GET',
        headers: {
          'X-Wallet-Address': walletAddress,
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '获取卖单列表失败');
    }

    const result: PaginatedResponse<SellOrder> = await response.json();

    if (result.code !== 200) {
      throw new Error(result.message || '获取卖单列表失败');
    }

    return result.data || { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasMore: false, hasPrev: false } };
  } catch (error) {
    console.error('获取卖单列表失败:', error);
    throw error;
  }
}

/**
 * 获取我的买单列表
 */
export async function getMyBuyOrders(
  walletAddress: string,
  params?: {
    status?: 'all' | OrderStatus;
    page?: number;
    limit?: number;
  }
): Promise<{ data: BuyOrder[]; pagination: Pagination }> {
  try {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());

    const response = await fetch(
      `${CTOC_BASE_URL}/team-leader/buy-orders?${query.toString()}`,
      {
        method: 'GET',
        headers: {
          'X-Wallet-Address': walletAddress,
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '获取买单列表失败');
    }

    const result: PaginatedResponse<BuyOrder> = await response.json();

    if (result.code !== 200) {
      throw new Error(result.message || '获取买单列表失败');
    }

    return result.data || { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasMore: false, hasPrev: false } };
  } catch (error) {
    console.error('获取买单列表失败:', error);
    throw error;
  }
}

/**
 * 获取卖单详情
 */
export async function getSellOrderDetail(
  walletAddress: string,
  orderId: string
): Promise<SellOrder> {
  try {
    const response = await fetch(
      `${CTOC_BASE_URL}/team-leader/orders/${orderId}`,
      {
        method: 'GET',
        headers: {
          'X-Wallet-Address': walletAddress,
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '获取订单详情失败');
    }

    const result = await response.json();

    if (result.code !== 200) {
      throw new Error(result.message || '获取订单详情失败');
    }

    return result.data;
  } catch (error) {
    console.error('获取订单详情失败:', error);
    throw error;
  }
}

/**
 * 编辑卖单参数
 */
export interface EditSellOrderParams {
  price_per_lif?: string;
  min_trade_amount?: number;
  max_trade_amount?: number;
  description?: string;
  payment_timeout_minutes?: number;
  confirm_timeout_minutes?: number;
  expires_hours?: number;
  supported_payment_method_ids?: number[];
}

/**
 * 编辑卖单
 */
export async function editSellOrder(
  walletAddress: string,
  orderId: string,
  params: EditSellOrderParams
): Promise<SellOrder> {
  try {
    const response = await fetch(
      `${CTOC_BASE_URL}/team-leader/orders/${orderId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Wallet-Address': walletAddress,
        },
        body: JSON.stringify(params),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '编辑订单失败');
    }

    const result = await response.json();

    if (result.code !== 200) {
      throw new Error(result.message || '编辑订单失败');
    }

    return result.data;
  } catch (error) {
    console.error('编辑订单失败:', error);
    throw error;
  }
}

/**
 * 编辑买单参数
 */
export interface EditBuyOrderParams {
  price_per_lif?: string;
  min_amount?: string;
  max_amount?: string;
  description?: string;
  payment_timeout_minutes?: number;
  supported_user_payment_types?: string[];
}

/**
 * 编辑买单
 */
export async function editBuyOrder(
  walletAddress: string,
  orderId: string,
  params: EditBuyOrderParams
): Promise<BuyOrder> {
  try {
    const response = await fetch(
      `${CTOC_BASE_URL}/team-leader/buy-orders/${orderId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Wallet-Address': walletAddress,
        },
        body: JSON.stringify(params),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '编辑买单失败');
    }

    const result = await response.json();

    if (result.code !== 200) {
      throw new Error(result.message || '编辑买单失败');
    }

    return result.data;
  } catch (error) {
    console.error('编辑买单失败:', error);
    throw error;
  }
}

/**
 * 更新订单状态（卖单）
 */
export async function updateSellOrderStatus(
  walletAddress: string,
  orderId: string,
  status: 'listed' | 'paused' | 'cancelled',
  reason?: string
): Promise<any> {
  try {
    const response = await fetch(
      `${CTOC_BASE_URL}/team-leader/orders/${orderId}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Wallet-Address': walletAddress,
        },
        body: JSON.stringify({ status, reason: reason || '' }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '更新订单状态失败');
    }

    const result = await response.json();

    if (result.code !== 200) {
      throw new Error(result.message || '更新订单状态失败');
    }

    return result.data;
  } catch (error) {
    console.error('更新订单状态失败:', error);
    throw error;
  }
}

/**
 * 更新订单状态（买单）
 */
export async function updateBuyOrderStatus(
  walletAddress: string,
  orderId: string,
  status: 'listed' | 'paused' | 'cancelled',
  reason?: string
): Promise<any> {
  try {
    const response = await fetch(
      `${CTOC_BASE_URL}/team-leader/buy-orders/${orderId}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Wallet-Address': walletAddress,
        },
        body: JSON.stringify({ status, reason: reason || '' }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '更新买单状态失败');
    }

    const result = await response.json();

    if (result.code !== 200) {
      throw new Error(result.message || '更新买单状态失败');
    }

    return result.data;
  } catch (error) {
    console.error('更新买单状态失败:', error);
    throw error;
  }
}

export interface GetMyAdsOptions {
  status?: 'all' | OrderStatus;
  page?: number;
  limit?: number;
  includeSellOrders?: boolean;
  includeBuyOrders?: boolean;
}

export async function getMyAds(
  walletAddress: string,
  options?: GetMyAdsOptions
): Promise<TeamLeaderAd[]> {
  if (!walletAddress) {
    throw new Error('钱包地址不能为空');
  }

  const includeSellOrders = options?.includeSellOrders ?? true;
  const includeBuyOrders = options?.includeBuyOrders ?? true;

  if (!includeSellOrders && !includeBuyOrders) {
    return [];
  }

  const status = options?.status ?? 'all';
  const limit = options?.limit ?? 50;
  const page = options?.page;

  const ads: TeamLeaderAd[] = [];

  if (includeSellOrders) {
    const sellResult = await getMySellOrders(walletAddress, {
      status,
      limit,
      page,
    });
    ads.push(...sellResult.data.map(normalizeSellOrder));
  }

  if (includeBuyOrders) {
    const buyResult = await getMyBuyOrders(walletAddress, {
      status,
      limit,
      page,
    });
    ads.push(...buyResult.data.map(normalizeBuyOrder));
  }

  const uniqueAds = Array.from(
    new Map(ads.map((ad) => [`${ad.orderType}-${ad.orderId}`, ad])).values()
  );

  uniqueAds.sort((a, b) => {
    const aTime = new Date(a.createdAt).getTime();
    const bTime = new Date(b.createdAt).getTime();
    return bTime - aTime;
  });

  return uniqueAds;
}

export async function updateAdStatus(
  walletAddress: string,
  orderId: string,
  orderType: TeamLeaderAdType,
  status: 'listed' | 'paused' | 'cancelled',
  reason?: string
) {
  if (!walletAddress) {
    throw new Error('钱包地址不能为空');
  }

  if (!orderId) {
    throw new Error('订单ID不能为空');
  }

  if (orderType === 'sell') {
    return updateSellOrderStatus(walletAddress, orderId, status, reason);
  }

  return updateBuyOrderStatus(walletAddress, orderId, status, reason);
}

export async function deleteAd(
  walletAddress: string,
  orderId: string,
  orderType: TeamLeaderAdType,
  reason = '用户删除'
) {
  return updateAdStatus(walletAddress, orderId, orderType, 'cancelled', reason);
}
