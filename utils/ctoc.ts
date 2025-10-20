const DEFAULT_BASE_URL = 'https://life-mainnet.com';
const rawBase = (process.env.EXPO_PUBLIC_CTOC_BASE_URL || DEFAULT_BASE_URL).trim();
const BASE = rawBase.replace(/\/$/, '');
const STATUS_PATH = '/ctoc/v1/user/team-leader/verification-status';
const KYC_UPLOAD_PATH = '/ctoc/v1/api/upload/kyc';
const IDENTITY_INFO_PATH = '/ctoc/v1/user/team-leader/identity-info';
const USER_PROFILE_PATH = '/ctoc/v1/user/profile';

const buildUrl = (path: string) => `${BASE}${path}`;

const mapStatusToMessage = (status?: number) => {
  switch (status) {
    case 401:
      return 'Unauthorized access. Please sign in or reconnect your wallet.';
    case 429:
      return 'Too many requests. Please try again later.';
    case 500:
    case 502:
    case 503:
    case 504:
      return 'Server is temporarily unavailable. Please try again later.';
    default:
      return 'Service is temporarily unavailable. Please try again later.';
  }
};

const parseJson = <T>(input: string): T | null => {
  if (!input) return null;
  try {
    return JSON.parse(input) as T;
  } catch {
    return null;
  }
};

export class ApiError extends Error {
  status?: number;
  code?: number;
  timestamp?: string;

  constructor(message: string, options: { status?: number; code?: number; timestamp?: string; cause?: unknown } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.timestamp = options.timestamp;
    if (options.cause !== undefined) {
      try {
        (this as any).cause = options.cause;
      } catch {
        // ignore environments that do not support Error.cause assignment
      }
    }
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

const ensureJsonSuccess = (code: number, message?: string, status?: number, timestamp?: string) => {
  if (code !== 200) {
    throw new ApiError(message || 'API responded with an error', { status, code, timestamp });
  }
};

export interface VerificationStatus {
  identity_info: {
    uploaded: boolean;
    real_name?: string;
    id_number_masked?: string;
    upload_time?: string;
  };
  balance_check: {
    sufficient: boolean;
    current_balance: string;
    required_balance: string;
    balance_wei?: string;
  };
  nft_check: {
    owned: boolean;
    collection_id?: string;
    check_time?: string;
  };
  can_apply: boolean;
  team_leader_status: {
    is_leader: boolean;
    application_status: 'none' | 'pending' | 'approved' | 'rejected' | 'revoked';
    last_application?: {
      id: number;
      wallet_address: string;
      real_name: string;
      status: 'pending' | 'approved' | 'rejected' | 'revoked';
      review_remark?: string | null;
      reviewed_by?: number | null;
      nft_verified?: boolean | null;
      balance_verified?: boolean | null;
      created_at?: string;
      reviewed_at?: string | null;
    } | null;
  };
}

export interface VerificationStatusResponse {
  code: number;
  message: string;
  data?: VerificationStatus;
  timestamp?: string;
}

export interface KycFileMeta {
  url: string | null;
  relativePath: string | null;
  filename: string | null;
  originalname: string | null;
  size: number | null;
}

export interface KycUploadData {
  id_front?: KycFileMeta | null;
  id_back?: KycFileMeta | null;
  id_selfie?: KycFileMeta | null;
}

export interface KycUploadResponse {
  success: boolean;
  code: number;
  message: string;
  data: KycUploadData;
  timestamp?: string;
}

export interface IdentityInfoSaveResponse {
  code: number;
  message: string;
  data: {
    real_name: string;
    id_number_masked: string;
    uploaded_at: string;
  };
  timestamp?: string;
}

export async function fetchVerificationStatus(walletAddress: string): Promise<VerificationStatus> {
  let response: Response;

  try {
    response = await fetch(buildUrl(STATUS_PATH), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'x-wallet-address': walletAddress || '',
      },
    });
  } catch (error) {
    throw new ApiError('Network error, please check your connection and try again', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<VerificationStatusResponse>(raw);

  if (!response.ok) {
    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('Verification status response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);

  if (!payload.data) {
    throw new ApiError('Verification status response missing data', { status: response.status, code: payload.code, timestamp: payload.timestamp });
  }

  return payload.data;
}

export interface KycAssetInput {
  uri: string;
  name?: string;
  type?: string;
}

export interface UploadKycParams {
  walletAddress: string;
  idFront?: KycAssetInput | null;
  idBack?: KycAssetInput | null;
  idSelfie?: KycAssetInput | null;
}

export async function uploadKycImages(params: UploadKycParams): Promise<KycUploadData> {
  const { walletAddress, idFront, idBack, idSelfie } = params;
  if (!idFront && !idBack && !idSelfie) {
    throw new ApiError('Please upload at least one KYC image');
  }

  const formData = new FormData();
  const appendAsset = (field: string, asset?: KycAssetInput | null) => {
    if (!asset) return;
    formData.append(field, {
      uri: asset.uri,
      name: asset.name || `${field}.jpg`,
      type: asset.type || 'image/jpeg',
    } as any);
  };

  appendAsset('id_front', idFront);
  appendAsset('id_back', idBack);
  appendAsset('id_selfie', idSelfie);

  let response: Response;
  try {
    response = await fetch(buildUrl(KYC_UPLOAD_PATH), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'x-wallet-address': walletAddress || '',
      },
      body: formData,
    });
  } catch (error) {
    throw new ApiError('Network error, KYC upload failed', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<KycUploadResponse>(raw);

  if (!response.ok) {
    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('KYC upload response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);
  return payload.data || {};
}

export interface IdentityInfoPayload {
  real_name: string;
  id_number: string;
  id_front_url: string;
  id_back_url: string;
  id_selfie_url?: string;
}

export async function submitIdentityInfo(walletAddress: string, payload: IdentityInfoPayload) {
  let response: Response;
  try {
    response = await fetch(buildUrl(IDENTITY_INFO_PATH), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-wallet-address': walletAddress || '',
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    throw new ApiError('Network error, identity submission failed', { cause: error });
  }

  const raw = await response.text();
  const payloadJson = parseJson<IdentityInfoSaveResponse>(raw);

  if (!response.ok) {
    const message = payloadJson?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payloadJson?.code, timestamp: payloadJson?.timestamp });
  }

  if (!payloadJson) {
    throw new ApiError('Identity submission response format error', { status: response.status });
  }

  ensureJsonSuccess(payloadJson.code, payloadJson.message, response.status, payloadJson.timestamp);
  return payloadJson.data;
}


const SELL_ORDERS_PATH = '/ctoc/v1/public/orders/all-leaders';
const BUY_ORDERS_PATH = '/ctoc/v1/public/buy-orders/all-leaders';
const USER_ORDERS_PATH = '/ctoc/v1/user/orders';

type QueryValue = string | number | boolean | (string | number)[] | null | undefined;

const buildQueryString = (params?: Record<string, QueryValue>) => {
  if (!params) {
    return '';
  }

  const parts: string[] = [];

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        return;
      }

      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value.join(','))}`);
      return;
    }

    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  });

  return parts.length > 0 ? `?${parts.join('&')}` : '';
};

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
  hasPrev: boolean;
}

export interface PublicOrderPaymentMethod {
  id?: string | number;
  type: string;
  name: string;
  account_name?: string | null;
  qr_code_url?: string | null;
  has_qr_code?: boolean;
}

export interface PublicLeaderStats {
  total_trades: number;
  completed_trades: number;
  completion_rate: number;
  completed_lif_amount: string;
  completed_cny_amount: string;
}

export interface PublicSellOrder {
  id: string;
  order_no: string;
  leader_name: string;
  leader_wallet: string;
  leader_avatar_url: string;
  leader_stats: PublicLeaderStats;
  asset?: {
    symbol: string;
    display_symbol: string;
    type: string;
    decimals: number;
    contract_address: string | null;
    quote_currency: string;
  };
  asset_symbol?: string;
  asset_type?: string;
  price_per_lif: string;
  price_per_asset?: string;
  lif_amount: string;
  asset_amount?: string;
  remaining_amount: string;
  pending_amount: string;
  available_amount: string;
  available_lif_amount: string;
  available_asset_amount?: string;
  available_cny_amount: string;
  total_cny?: string;
  total_cny_amount?: string;
  min_trade_amount: string | null;
  max_trade_amount: string | null;
  min_trade_lif_amount: string | null;
  max_trade_lif_amount: string | null;
  min_trade_asset_amount?: string | null;
  max_trade_asset_amount?: string | null;
  payment_timeout_minutes: number;
  confirm_timeout_hours: number;
  accept_timeout_minutes: number;
  payment_methods: PublicOrderPaymentMethod[];
  created_at: string;
  expires_at: string | null;
}

export interface PublicBuyOrderLeaderInfo {
  name: string;
  wallet: string;
  avatar_url: string;
  trade_count: number;
  avg_rating: number;
  total_trades: number;
  completed_trades: number;
  completion_rate: number;
  trade_stats: PublicLeaderStats;
}

export interface PublicBuyOrder {
  id: string;
  order_no: string;
  leader_info: PublicBuyOrderLeaderInfo;
  asset?: {
    symbol: string;
    display_symbol: string;
    type: string;
    decimals: number;
    contract_address: string | null;
    quote_currency: string;
  };
  asset_symbol?: string;
  asset_type?: string;
  asset_contract_address?: string | null;
  asset_decimals?: number;
  quote_currency?: string;
  price_per_lif: string;
  price_per_asset?: string;
  total_cny_amount: string;
  remaining_cny_amount: string;
  pending_cny_amount: string;
  available_cny_amount: string;
  available_lif_amount: string;
  available_asset_amount?: string;
  pending_lif_amount: string;
  pending_asset_amount?: string;
  max_lif_amount: string | null;
  max_asset_amount?: string | null;
  min_trade_amount: string | null;
  max_trade_amount: string | null;
  min_trade_lif_amount: string | null;
  max_trade_lif_amount: string | null;
  min_trade_asset_amount?: string | null;
  max_trade_asset_amount?: string | null;
  payment_timeout_minutes: number;
  confirm_timeout_hours: number;
  accept_timeout_minutes: number;
  payment_methods: PublicOrderPaymentMethod[];
  created_at: string;
  expires_at: string | null;
}

export interface PaginatedList<T> {
  data: T[];
  pagination: Pagination;
}

interface OrdersResponse<T> {
  code: number;
  message: string;
  data?: PaginatedList<T>;
  timestamp?: string;
}

export interface FetchPublicSellOrdersParams {
  status?: 'listed' | 'partially_filled' | 'all';
  currency?: string;
  minAmount?: string;
  maxAmount?: string;
  paymentMethods?: string[];
  page?: number;
  limit?: number;
}

export async function fetchPublicSellOrders(params?: FetchPublicSellOrdersParams): Promise<PaginatedList<PublicSellOrder>> {
  const query = buildQueryString({
    status: params?.status,
    currency: params?.currency,
    min_amount: params?.minAmount,
    max_amount: params?.maxAmount,
    payment_methods: params?.paymentMethods,
    page: params?.page,
    limit: params?.limit,
  });

  let response: Response;
  try {
    response = await fetch(buildUrl(`${SELL_ORDERS_PATH}${query}`), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch (error) {
    throw new ApiError('Network error, sell orders load failed', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<OrdersResponse<PublicSellOrder>>(raw);

  if (!response.ok) {
    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('Sell orders response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);

  if (!payload.data) {
    throw new ApiError('Sell orders response missing data', { status: response.status, code: payload.code, timestamp: payload.timestamp });
  }

  return payload.data;
}

export interface FetchPublicBuyOrdersParams {
  currency?: string;
  paymentMethods?: string[];
  priceMin?: string;
  priceMax?: string;
  minAmount?: string;
  maxAmount?: string;
  sortBy?: 'created_at' | 'price_per_lif' | 'remaining_cny_amount';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export async function fetchPublicBuyOrders(params?: FetchPublicBuyOrdersParams): Promise<PaginatedList<PublicBuyOrder>> {
  const query = buildQueryString({
    currency: params?.currency,
    payment_methods: params?.paymentMethods,
    price_min: params?.priceMin,
    price_max: params?.priceMax,
    min_amount: params?.minAmount,
    max_amount: params?.maxAmount,
    sort_by: params?.sortBy,
    sort_order: params?.sortOrder,
    page: params?.page,
    limit: params?.limit,
  });

  let response: Response;
  try {
    response = await fetch(buildUrl(`${BUY_ORDERS_PATH}${query}`), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch (error) {
    throw new ApiError('Network error, buy orders load failed', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<OrdersResponse<PublicBuyOrder>>(raw);

  if (!response.ok) {
    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('Buy orders response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);

  if (!payload.data) {
    throw new ApiError('Buy orders response missing data', { status: response.status, code: payload.code, timestamp: payload.timestamp });
  }

  return payload.data;
}

// 鏂板璁㈠崟璇︽儏鎺ュ彛
const ORDER_DETAIL_PATH = '/ctoc/v1/public/orders';

export interface OrderDetailResponse<T> {
  code: number;
  message: string;
  data?: T;
  timestamp?: string;
}

export async function fetchSellOrderDetail(orderId: string): Promise<PublicSellOrder> {
  let response: Response;
  try {
    response = await fetch(buildUrl(`${ORDER_DETAIL_PATH}/${orderId}`), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch (error) {
    throw new ApiError('Network error, order detail load failed', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<OrderDetailResponse<PublicSellOrder>>(raw);

  if (!response.ok) {
    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('Order detail response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);

  if (!payload.data) {
    throw new ApiError('Order detail response missing data', { status: response.status, code: payload.code, timestamp: payload.timestamp });
  }

  return payload.data;
}

// 鏂板璁㈠崟鍙敤鎬ф鏌ユ帴鍙?
const ORDER_CHECK_PATH = '/ctoc/v1/public/orders';

export interface OrderAvailabilityResponse {
  code: number;
  message: string;
  data?: {
    available: boolean;
    available_amount?: string;
    current_price?: string;
  };
  timestamp?: string;
}

export async function checkOrderAvailability(orderId: string): Promise<{ available: boolean; available_amount?: string; current_price?: string }> {
  let response: Response;
  try {
    response = await fetch(buildUrl(`${ORDER_CHECK_PATH}/${orderId}/check-availability`), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch (error) {
    throw new ApiError('Network error, availability check failed', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<OrderAvailabilityResponse>(raw);

  if (!response.ok) {
    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('Availability check response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);

  return {
    available: payload.data?.available || false,
    available_amount: payload.data?.available_amount,
    current_price: payload.data?.current_price
  };
}

// 鏂板璁㈠崟鍝嶅簲鎺ュ彛
const ORDER_RESPOND_PATH = '/ctoc/v1/user/orders';

export interface OrderRespondParams {
  order_type: 'sell' | 'buy';
  cny_amount?: string;
  lif_amount?: string;
  payment_method_id?: number;
  user_payment_method_type?: string;
  expected_price_per_lif: string;
}

export interface TradeDetail {
  id: string;
  trade_no: string;
  order_no: string;
  leader_info: {
    name: string;
    wallet_masked: string;
    avatar_url?: string;
  };
  lif_amount: string;
  cny_amount: string;
  price_per_lif: string;
  status: string;
  payment_timeout: string;
  buyer_info: {
    name: string;
    wallet_masked: string;
  };
  payment_info: {
    method: string;
    account_info?: string;
    qr_code_url?: string;
    amount: string;
    remark?: string;
  };
  blockchain_info: {
    release_tx_hash: string | null;
  };
}

export interface OrderRespondResponse {
  code: number;
  message: string;
  data?: {
    order_type: 'sell' | 'buy';
    next_action: string;
    trade: TradeDetail;
    order_id?: string;
    latest_price_per_lif?: string;
  };
  timestamp?: string;
}

export class PriceChangedError extends ApiError {
  latestPrice: string;

  constructor(message: string, latestPrice: string, options: { status?: number; code?: number; timestamp?: string } = {}) {
    super(message, options);
    this.name = 'PriceChangedError';
    this.latestPrice = latestPrice;
    Object.setPrototypeOf(this, PriceChangedError.prototype);
  }
}

export async function respondToOrder(walletAddress: string, orderId: string, params: OrderRespondParams): Promise<{ order_type: 'sell' | 'buy'; next_action: string; trade: TradeDetail }> {
  let response: Response;
  try {
    response = await fetch(buildUrl(`${ORDER_RESPOND_PATH}/${orderId}/respond`), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-wallet-address': walletAddress || '',
      },
      body: JSON.stringify(params),
    });
  } catch (error) {
    throw new ApiError('Network error, order submission failed', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<OrderRespondResponse>(raw);

  if (!response.ok) {
    // 鐗规畩澶勭悊409浠锋牸鍙樻洿閿欒
    if (response.status === 409 && payload?.data?.latest_price_per_lif) {
      throw new PriceChangedError(
        payload.message || '鍥㈤槦闀垮凡璋冩暣鍗曚环锛岃鍒锋柊鍚庡啀涓嬪崟',
        payload.data.latest_price_per_lif,
        { status: response.status, code: payload.code, timestamp: payload.timestamp }
      );
    }

    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('Order response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);

  if (!payload.data?.trade) {
    throw new ApiError('Order response missing trade data', { status: response.status, code: payload.code, timestamp: payload.timestamp });
  }

  return {
    order_type: payload.data.order_type,
    next_action: payload.data.next_action,
    trade: payload.data.trade
  };
}

// 鐢ㄦ埛璧勬枡鐩稿叧鎺ュ彛
export interface UserProfile {
  nickname?: string;
  name?: string;
  real_name?: string;
  username?: string;
  avatar_url?: string;
  avatar?: string;
  profile_image?: string;
  chat_id?: string;
}

export interface UserProfileResponse {
  code: number;
  message: string;
  data?: UserProfile;
  timestamp?: string;
}


export async function fetchUserProfile(walletAddress: string): Promise<UserProfile> {
  let response: Response;

  try {
    response = await fetch(buildUrl(USER_PROFILE_PATH), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'x-wallet-address': walletAddress || '',
      },
    });
  } catch (error) {
    throw new ApiError('Network error, please check your connection and try again', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<UserProfileResponse>(raw);

  if (!response.ok) {
    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('User profile response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);

  if (!payload.data) {
    throw new ApiError('User profile response missing data', { status: response.status, code: payload.code, timestamp: payload.timestamp });
  }

  return payload.data;
}

// 杈呭姪鍑芥暟锛氫粠UserProfile涓櫤鑳芥彁鍙栨樀绉?
export function extractNickname(profile: UserProfile | null): string {
  if (!profile) return 'YJ_2';

  // 鎸変紭鍏堢骇椤哄簭妫€鏌ュ悇涓瓧娈?
  const possibleNames = [
    profile.nickname,
    profile.name,
    profile.username,
    profile.real_name
  ].filter(Boolean);

  return possibleNames[0] || 'YJ_2';
}

// 杈呭姪鍑芥暟锛氫粠UserProfile涓櫤鑳芥彁鍙栧ご鍍廢RL
export function extractAvatarUrl(profile: UserProfile | null): string | null {
  if (!profile) return null;

  // 鎸変紭鍏堢骇椤哄簭妫€鏌ュ悇涓瓧娈?
  const possibleAvatars = [
    profile.avatar_url,
    profile.avatar,
    profile.profile_image
  ].filter(Boolean);

  return possibleAvatars[0] || null;
}

// Payment method management
export type PaymentMethodType = 'alipay' | 'wechat' | 'bank_card';

export interface PaymentMethodRecord {
  id: string;
  method_type: PaymentMethodType;
  method_name: string;
  account_name: string;
  account_number: string;
  bank_name: string | null;
  branch_name: string | null;
  iban: string | null;
  qr_code_url: string | null;
  is_default: boolean;
  status: string;
  created_at: string;
  updated_at?: string;
}

interface PaymentMethodsResponse {
  code: number;
  message: string;
  data?: PaymentMethodRecord[];
  timestamp?: string;
}

interface PaymentMethodResponse {
  code: number;
  message: string;
  data?: PaymentMethodRecord;
  timestamp?: string;
}

interface DeletePaymentMethodResponse {
  code: number;
  message: string;
  data?: {
    message: string;
    deleted_method: {
      id: string;
      method_type: PaymentMethodType;
      method_name: string;
    };
  };
  timestamp?: string;
}

export interface CreatePaymentMethodPayload {
  method_type: PaymentMethodType;
  method_name: string;
  account_name: string;
  account_number: string;
  bank_name?: string;
  branch_name?: string;
  iban?: string;
  qr_code_url?: string | null;
}

export type UpdatePaymentMethodPayload = {
  method_name?: string;
  account_name?: string;
  account_number?: string;
  bank_name?: string;
  branch_name?: string;
  iban?: string;
  qr_code_url?: string | null;
};

interface UploadQrCodeSuccess {
  url: string;
  relativePath: string | null;
  filename: string | null;
  originalname: string | null;
  size: number | null;
}

interface UploadQrCodeResponse {
  code: number;
  message: string;
  data?: UploadQrCodeSuccess;
  timestamp?: string;
}

const PAYMENT_METHODS_PATH = '/ctoc/v1/user/payment-methods';
const UPLOAD_QR_CODE_PATH = '/ctoc/v1/user/upload/qr-code';

export async function uploadPaymentMethodQrCode(walletAddress: string, formData: FormData): Promise<UploadQrCodeSuccess> {
  let response: Response;
  try {
    response = await fetch(buildUrl(UPLOAD_QR_CODE_PATH), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'x-wallet-address': walletAddress || '',
      },
      body: formData,
    });
  } catch (error) {
    throw new ApiError('Network error, QR code upload failed', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<UploadQrCodeResponse>(raw);

  if (!response.ok) {
    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('Upload QR code response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);

  if (!payload.data) {
    throw new ApiError('Upload QR code response missing data', { status: response.status, code: payload.code, timestamp: payload.timestamp });
  }

  return payload.data;
}

export async function fetchPaymentMethods(walletAddress: string): Promise<PaymentMethodRecord[]> {
  let response: Response;
  try {
    response = await fetch(buildUrl(PAYMENT_METHODS_PATH), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'x-wallet-address': walletAddress || '',
      },
    });
  } catch (error) {
    throw new ApiError('Network error, failed to load payment methods', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<PaymentMethodsResponse>(raw);

  if (!response.ok) {
    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('Payment methods response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);

  return payload.data || [];
}

export async function createPaymentMethod(walletAddress: string, payload: CreatePaymentMethodPayload): Promise<PaymentMethodRecord> {
  let response: Response;
  try {
    response = await fetch(buildUrl(PAYMENT_METHODS_PATH), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-wallet-address': walletAddress || '',
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    throw new ApiError('Network error, failed to create payment method', { cause: error });
  }

  const raw = await response.text();
  const payloadJson = parseJson<PaymentMethodResponse>(raw);

  if (!response.ok) {
    const message = payloadJson?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payloadJson?.code, timestamp: payloadJson?.timestamp });
  }

  if (!payloadJson) {
    throw new ApiError('Create payment method response format error', { status: response.status });
  }

  ensureJsonSuccess(payloadJson.code, payloadJson.message, response.status, payloadJson.timestamp);

  if (!payloadJson.data) {
    throw new ApiError('Create payment method response missing data', { status: response.status, code: payloadJson.code, timestamp: payloadJson.timestamp });
  }

  return payloadJson.data;
}

export async function updatePaymentMethod(
  walletAddress: string,
  methodType: PaymentMethodType,
  payload: UpdatePaymentMethodPayload
): Promise<PaymentMethodRecord> {
  let response: Response;
  try {
    response = await fetch(buildUrl(`${PAYMENT_METHODS_PATH}/${methodType}`), {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-wallet-address': walletAddress || '',
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    throw new ApiError('Network error, failed to update payment method', { cause: error });
  }

  const raw = await response.text();
  const payloadJson = parseJson<PaymentMethodResponse>(raw);

  if (!response.ok) {
    const message = payloadJson?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payloadJson?.code, timestamp: payloadJson?.timestamp });
  }

  if (!payloadJson) {
    throw new ApiError('Update payment method response format error', { status: response.status });
  }

  ensureJsonSuccess(payloadJson.code, payloadJson.message, response.status, payloadJson.timestamp);

  if (!payloadJson.data) {
    throw new ApiError('Update payment method response missing data', { status: response.status, code: payloadJson.code, timestamp: payloadJson.timestamp });
  }

  return payloadJson.data;
}

export async function deletePaymentMethod(walletAddress: string, methodType: PaymentMethodType): Promise<DeletePaymentMethodResponse['data']> {
  let response: Response;
  try {
    response = await fetch(buildUrl(`${PAYMENT_METHODS_PATH}/${methodType}`), {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        'x-wallet-address': walletAddress || '',
      },
    });
  } catch (error) {
    throw new ApiError('Network error, failed to delete payment method', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<DeletePaymentMethodResponse>(raw);

  if (!response.ok) {
    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('Delete payment method response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);

  return payload.data;
}

// ==================== 用户订单列表 ====================

export interface UserOrderLeaderInfo {
  name: string;
  wallet: string;
  avatar_url: string;
}

export interface UserOrderChat {
  trade_type: string;
  trade_id: string;
}

export interface UserOrderCountdown {
  type?: string;              // 倒计时类型（如 "accept_deadline", "payment_deadline"）
  label?: string;             // 倒计时标签
  remaining_seconds?: number; // 剩余秒数
  deadline?: string;          // 截止时间
}

export interface UserOrder {
  id: string;
  trade_no: string;
  order_no: string;
  trade_type: 'sell' | 'buy';
  direction_label: string;
  status: string;
  status_group: 'ongoing' | 'completed' | 'cancelled' | 'disputed';
  
  // 资产信息
  asset_symbol: string;
  asset_contract_address: string | null;
  asset_decimals: number;
  asset_type: 'native' | 'erc20';
  quote_currency: string;
  
  // 金额信息
  asset_amount: string;
  lif_amount: string;
  cny_amount: string;
  price_per_lif: string;
  price_per_asset: string;
  
  // 团队长信息
  leader_info: UserOrderLeaderInfo;
  
  // 时间信息
  created_at: string;
  accepted_at: string | null;
  paid_at: string | null;
  confirmed_at: string | null;
  completed_at: string | null;
  
  // 超时信息
  payment_timeout: string | null;
  accept_timeout: string | null;
  confirm_timeout: string | null;
  
  // 买单特有字段
  user_locked_at: string | null;
  leader_paid_at: string | null;
  user_confirmed_at: string | null;
  
  // 倒计时信息
  countdowns: UserOrderCountdown[];
  
  // 聊天信息
  chat: UserOrderChat;
}

export interface FetchUserOrdersParams {
  status_group?: 'all' | 'ongoing' | 'completed' | 'cancelled' | 'disputed';
  trade_type?: 'all' | 'sell' | 'buy';
  page?: number;
  limit?: number;
}

interface UserOrdersResponse {
  code: number;
  message: string;
  data?: PaginatedList<UserOrder>;
  timestamp?: string;
}

export async function fetchUserOrders(
  walletAddress: string,
  params?: FetchUserOrdersParams
): Promise<PaginatedList<UserOrder>> {
  const query = buildQueryString({
    status_group: params?.status_group,
    trade_type: params?.trade_type,
    page: params?.page,
    limit: params?.limit,
  });

  let response: Response;
  try {
    response = await fetch(buildUrl(`${USER_ORDERS_PATH}${query}`), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Wallet-Address': walletAddress,
      },
    });
  } catch (error) {
    throw new ApiError('Network error, user orders load failed', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<UserOrdersResponse>(raw);

  if (!response.ok) {
    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('User orders response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);

  if (!payload.data) {
    throw new ApiError('User orders response missing data', { status: response.status, code: payload.code, timestamp: payload.timestamp });
  }

  return payload.data;
}

// 买单详情接口
const BUY_ORDER_DETAIL_PATH = '/ctoc/v1/public/buy-orders';

export async function fetchBuyOrderDetail(orderId: string): Promise<PublicBuyOrder> {
  let response: Response;
  try {
    response = await fetch(buildUrl(`${BUY_ORDER_DETAIL_PATH}/${orderId}`), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch (error) {
    throw new ApiError('Network error, buy order detail load failed', { cause: error });
  }

  const raw = await response.text();
  const payload = parseJson<OrderDetailResponse<PublicBuyOrder>>(raw);

  if (!response.ok) {
    const message = payload?.message || mapStatusToMessage(response.status);
    throw new ApiError(message, { status: response.status, code: payload?.code, timestamp: payload?.timestamp });
  }

  if (!payload) {
    throw new ApiError('Buy order detail response format error', { status: response.status });
  }

  ensureJsonSuccess(payload.code, payload.message, response.status, payload.timestamp);

  if (!payload.data) {
    throw new ApiError('Buy order detail response missing data', { status: response.status, code: payload.code, timestamp: payload.timestamp });
  }

  return payload.data;
}
