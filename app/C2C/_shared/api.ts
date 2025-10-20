import type { PaymentMethodType } from '@/utils/ctoc';
import {
  createManagedRequest,
  requestWithRetry,
  deduplicateRequest,
  REQUEST_CONFIGS,
} from '@/utils/requestManager';

export const resolveC2CBaseUrl = () => 'https://life-mainnet.com';

export const DEFAULT_C2C_BASE_URL = resolveC2CBaseUrl();

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
  hasPrev?: boolean;
}

export type ChatConversationTradeType = 'buy' | 'sell' | 'direct';
export type ChatConversationRoomType = 'trade' | 'direct';
export type ChatParticipantRole = 'user' | 'leader';
export type ChatConversationRoleFilter = ChatParticipantRole | 'both';
export type ChatMessageType = 'text' | 'image' | 'file' | 'system';

export interface ChatMessage {
  id: number;
  sender_type: ChatParticipantRole | 'system';
  message_type: ChatMessageType;
  content: string | null;
  file_url: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface ChatConversation {
  room_id: number;
  room_uuid: string;
  room_type: ChatConversationRoomType;
  trade_type: ChatConversationTradeType;
  trade_id: number | null;
  participant_type: ChatParticipantRole;
  counterpart_wallet: string;
  counterpart_display_name: string;
  counterpart_avatar_url: string | null;
  counterpart_role: ChatParticipantRole;
  last_message: ChatMessage | null;
  unread_count: number;
  last_read_message_id: number | null;
  last_read_at: string | null;
  trade_status: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatConversationList {
  data: ChatConversation[];
  pagination: Pagination;
}

export type ChatConversationListResponse = ApiResponse<ChatConversationList>;

export interface ChatMessageList {
  data: ChatMessage[];
  pagination: Pagination;
}

export type ChatMessageListResponse = ApiResponse<ChatMessageList>;

export type ChatReadMarkResponse = ApiResponse<{
  last_read_message_id?: number;
  unread?: number;
} | null>;

export interface ChatUnreadBreakdownEntry {
  total: number;
  by_trade_type: Partial<Record<ChatConversationTradeType, number>>;
}

export interface ChatUnreadBreakdown {
  user?: ChatUnreadBreakdownEntry;
  leader?: ChatUnreadBreakdownEntry;
}

export interface ChatUnreadSummaryData {
  wallet_address: string;
  total_unread: number;
  breakdown: ChatUnreadBreakdown;
  timestamp: string;
}

export type ChatUnreadSummaryResponse = ApiResponse<ChatUnreadSummaryData>;

export interface GetChatConversationsOptions {
  walletAddress: string;
  role?: ChatConversationRoleFilter;
  page?: number;
  limit?: number;
  signal?: AbortSignal;
}

export interface GetChatUnreadSummaryOptions {
  walletAddress: string;
  signal?: AbortSignal;
}

export interface GetTradeChatMessagesOptions {
  walletAddress: string;
  tradeId: number | string;
  tradeType: Exclude<ChatConversationTradeType, 'direct'>;
  page?: number;
  limit?: number;
  beforeId?: number;
  afterId?: number;
  signal?: AbortSignal;
}

export interface GetDirectChatMessagesOptions {
  walletAddress: string;
  roomId?: number | string;
  roomUuid?: string;
  page?: number;
  limit?: number;
  beforeId?: number;
  afterId?: number;
  signal?: AbortSignal;
}

export type MarkChatAsReadOptions =
  | {
      walletAddress: string;
      roomType: 'trade';
      tradeId: number | string;
      tradeType: Exclude<ChatConversationTradeType, 'direct'>;
      lastMessageId: number;
      signal?: AbortSignal;
    }
  | {
      walletAddress: string;
      roomType: 'direct';
      roomId?: number | string;
      roomUuid?: string;
      lastMessageId: number;
      signal?: AbortSignal;
    };

export interface SendChatMessagePayload {
  messageType: ChatMessageType;
  content?: string | null;
  fileUrl?: string | null;
  metadata?: Record<string, unknown> | null;
  messageUuid?: string;
}

export type SendTradeChatMessageOptions = SendChatMessagePayload & {
  walletAddress: string;
  tradeId: number | string;
  tradeType: Exclude<ChatConversationTradeType, 'direct'>;
  signal?: AbortSignal;
};

export type SendDirectChatMessageOptions = SendChatMessagePayload & {
  walletAddress: string;
  roomId?: number | string;
  roomUuid?: string;
  targetWallet?: string;
  signal?: AbortSignal;
};

export interface CreateOrGetDirectRoomOptions {
  walletAddress: string;
  targetWallet?: string;
  roomId?: number | string;
  roomUuid?: string;
  signal?: AbortSignal;
}

export type CreateDirectRoomResponse = ApiResponse<ChatConversation | { room: ChatConversation } | null>;


type ApplicationStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface IdentityInfo {
  uploaded: boolean;
  real_name: string;
  id_number_masked: string;
  upload_time: string;
}

export interface BalanceCheck {
  sufficient: boolean;
  current_balance: string;
  required_balance: string;
  balance_wei: string;
}

export interface NftCheck {
  owned: boolean;
  collection_id: string;
  check_time: string;
}

export interface TeamLeaderStatus {
  is_leader: boolean;
  application_status: ApplicationStatus;
}

export interface ApplicationReviewSummary {
  id?: string;
  status?: ApplicationStatus;
  review_time?: string;
  reviewer?: string;
  review_remark?: string;
}

export interface VerificationStatusData {
  identity_info: IdentityInfo;
  balance_check: BalanceCheck;
  nft_check: NftCheck;
  can_apply: boolean;
  team_leader_status: TeamLeaderStatus;
  last_application?: ApplicationReviewSummary | null;
}

export type VerificationStatusResponse = ApiResponse<VerificationStatusData>;

export interface PublicSellOrder {
  id: string;
  order_no: string;
  leader_name: string;
  leader_wallet: string;
  leader_avatar_url: string;
  leader_stats: {
    total_trades: number;
    completed_trades: number;
    completion_rate: number;
    completed_lif_amount: string;
    completed_cny_amount: string;
  };
  price_per_lif: string;
  lif_amount: string;
  remaining_amount: string;
  pending_amount: string;
  available_amount: string;
  available_lif_amount: string;
  available_cny_amount: string;
  min_trade_amount: string;
  max_trade_amount: string | null;
  min_trade_lif_amount: string;
  max_trade_lif_amount: string | null;
  payment_timeout_minutes: number;
  confirm_timeout_hours: number;
  accept_timeout_minutes: number;
  payment_methods: { type: PaymentMethodType; name: string }[];
  created_at: string;
  expires_at: string | null;
}

export interface PublicSellOrdersData {
  data: PublicSellOrder[];
  pagination: Pagination;
  filters?: {
    status?: string;
    payment_methods?: string[];
  };
}

type PublicOrderScope = 'all' | 'all-leaders';

export interface GetPublicSellOrdersParams {
  scope?: PublicOrderScope;
  status?: 'listed' | 'partially_filled' | 'all';
  paymentMethods?: PaymentMethodType[];
  page?: number;
  limit?: number;
  signal?: AbortSignal;
}

export interface PublicBuyOrder {
  id: string;
  order_no: string;
  leader_info: {
    name: string;
    wallet: string;
    avatar_url: string;
    trade_count: number;
    avg_rating: number;
    total_trades: number;
    completed_trades: number;
    completion_rate: number;
    trade_stats: {
      total_trades: number;
      completed_trades: number;
      completion_rate: number;
      completed_lif_amount: string;
      completed_cny_amount: string;
    };
  };
  price_per_lif: string;
  total_cny_amount: string;
  remaining_cny_amount: string;
  pending_cny_amount: string;
  available_cny_amount: string;
  available_lif_amount: string;
  pending_lif_amount: string;
  min_trade_amount: string;
  max_trade_amount: string | null;
  min_trade_lif_amount: string;
  max_trade_lif_amount: string | null;
  payment_timeout_minutes: number;
  confirm_timeout_hours: number;
  accept_timeout_minutes: number;
  payment_methods: { type: PaymentMethodType; name: string }[];
  created_at: string;
  expires_at: string | null;
}

export interface PublicBuyOrdersData {
  data: PublicBuyOrder[];
  pagination: Pagination;
  filters?: Record<string, unknown>;
}

export interface GetPublicBuyOrdersParams {
  scope?: PublicOrderScope;
  paymentMethods?: PaymentMethodType[];
  priceMin?: string;
  priceMax?: string;
  amountMin?: string;
  amountMax?: string;
  sortBy?: 'created_at' | 'price_per_lif' | 'remaining_cny_amount';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
  signal?: AbortSignal;
}

export interface TeamLeaderPaymentMethod {
  id: number;
  type: PaymentMethodType;
  name: string;
  account_name?: string | null;
  account_number?: string | null;
  bank_name?: string | null;
  branch_name?: string | null;
  qr_code_url?: string | null;
  daily_limit?: string | null;
  status?: 'active' | 'disabled';
}

export interface TeamLeaderPaymentMethodsData {
  methods: TeamLeaderPaymentMethod[];
}

export type TeamLeaderPaymentMethodsResponse = ApiResponse<TeamLeaderPaymentMethodsData>;

export interface TradePaymentInfo {
  method_type: PaymentMethodType | string;
  method_name: string;
  account_name?: string | null;
  account_number?: string | null;
  qr_code_url?: string | null;
  bank_info?: string | null;
  amount?: string | null;
  payment_remark?: string | null;
  leader_real_name?: string | null;
  payment_proof?: unknown;
}

export interface TradeLeaderInfo {
  name: string;
  wallet: string;
  avatar_url: string;
}

export interface TradeBuyerInfo {
  name: string;
  wallet: string;
}

export interface TradeBlockchainInfo {
  release_tx_hash: string | null;
}

export interface TradeInfo {
  id: number;
  trade_no: string;
  order_no: string;
  leader_info: TradeLeaderInfo;
  buyer_info: TradeBuyerInfo;
  lif_amount: string;
  cny_amount: string;
  price_per_lif: string;
  status: string;
  payment_method_type: string;
  payment_timeout: string | null;
  paid_at: string | null;
  confirmed_at: string | null;
  completed_at: string | null;
  created_at: string;
  payment_info: TradePaymentInfo;
  blockchain_info: TradeBlockchainInfo;
}

export interface RespondToOrderResult {
  order_type: 'sell' | 'buy';
  next_action: string;
  trade: TradeInfo;
}

export type RespondToOrderResponse = ApiResponse<RespondToOrderResult>;

export type TradeDetailResponse = ApiResponse<TradeInfo>;

export type UserOrderStatusGroup = 'ongoing' | 'completed' | 'disputed' | 'cancelled' | 'all';
export type UserOrderTradeType = 'sell' | 'buy' | 'all';

export interface UserOrderCountdown {
  type: string;
  deadline: string;
}

export interface UserOrderChatInfo {
  trade_type: 'sell' | 'buy';
  trade_id: string;
}

export interface UserOrder {
  id: string;
  trade_no: string;
  order_no: string;
  trade_type: 'sell' | 'buy';
  direction_label: string;
  status: string;
  status_group: UserOrderStatusGroup;
  lif_amount: string;
  cny_amount: string;
  price_per_lif: string;
  leader_info: {
    name: string;
    wallet: string;
    avatar_url?: string | null;
  };
  created_at: string;
  accepted_at: string | null;
  payment_timeout: string | null;
  accept_timeout: string | null;
  confirm_timeout: string | null;
  paid_at: string | null;
  confirmed_at: string | null;
  completed_at: string | null;
  user_locked_at: string | null;
  leader_paid_at: string | null;
  user_confirmed_at: string | null;
  countdowns?: UserOrderCountdown[] | null;
  chat?: UserOrderChatInfo | null;
}

export interface UserOrderList {
  data: UserOrder[];
  pagination: Pagination;
}

export type UserOrdersResponse = ApiResponse<UserOrderList>;
export type UserOrderDetailResponse = ApiResponse<UserOrder>;

export interface GetUserOrdersOptions {
  walletAddress: string;
  statusGroup?: UserOrderStatusGroup;
  tradeType?: UserOrderTradeType;
  page?: number;
  limit?: number;
  signal?: AbortSignal;
}

export interface UpdateUserOrderStatusOptions {
  orderId: string | number;
  walletAddress: string;
  action: string;
  payload?: Record<string, unknown>;
  signal?: AbortSignal;
}


interface RequestOptions extends RequestInit {
  walletAddress?: string;
}

export class C2CApi {
  private baseURL: string;
  private managedRequests: Map<string, Function> = new Map();

  constructor(baseURL: string = DEFAULT_C2C_BASE_URL) {
    this.baseURL = baseURL;
    this.initializeManagedRequests();
  }

  setBaseURL(url: string) {
    this.baseURL = url;
  }

  private initializeManagedRequests() {
    // 为高频访问的API创建管理的请求包装器
    this.managedRequests.set('getChatUnreadSummaryThrottled',
      createManagedRequest(
        this.getChatUnreadSummary.bind(this),
        REQUEST_CONFIGS.CHAT_UNREAD.throttle,
        REQUEST_CONFIGS.CHAT_UNREAD.retry
      )
    );
  }

  // 节流版本的API方法 - 用于自动刷新等场景
  async getChatUnreadSummaryThrottled(options: GetChatUnreadSummaryOptions) {
    const managedFn = this.managedRequests.get('getChatUnreadSummaryThrottled');
    if (!managedFn) {
      throw new Error('Managed request not initialized');
    }
    return managedFn(options);
  }

  private buildHeaders(options: RequestOptions) {
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (options.walletAddress) {
      headers.set('x-wallet-address', options.walletAddress);
    }
    return headers;
  }

  private async request<T>(endpoint: string, { walletAddress, ...rest }: RequestOptions = {}) {
    const url = `${this.baseURL}${endpoint}`;

    return requestWithRetry(async () => {
      const response = await fetch(url, {
        ...rest,
        headers: this.buildHeaders({ ...rest, walletAddress }),
      });

      if (!response.ok) {
        let message = response.statusText || '请求失败';
        let payload: unknown = null;

        try {
          const text = await response.text();
          if (text) {
            try {
              payload = JSON.parse(text);
            } catch {
              message = text.trim();
            }
            if (payload && typeof payload === 'object') {
              const body = payload as { message?: unknown; error?: unknown };
              if (typeof body.message === 'string' && body.message.trim()) {
                message = body.message.trim();
              } else if (typeof body.error === 'string' && body.error.trim()) {
                message = body.error.trim();
              }
            }
          }
        } catch {
          // ignore parsing errors
        }

        const error = new Error(`C2C API ${response.status}: ${message}`.trim());
        (error as Record<string, unknown>).payload = payload;
        throw error;
      }

      return (await response.json()) as T;
    }, {
      maxRetries: 3,
      retryDelay: 1000,
      timeout: 30000
    });
  }

  async getTeamLeaderVerificationStatus(walletAddress: string, signal?: AbortSignal) {
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }

    return this.request<VerificationStatusResponse>(
      '/ctoc/v1/user/team-leader/verification-status',
      {
        method: 'GET',
        walletAddress,
        signal,
      },
    );
  }

  async getPublicSellOrders(params: GetPublicSellOrdersParams = {}) {
    const {
      scope = 'all-leaders',
      status,
      paymentMethods,
      page,
      limit,
      signal,
    } = params;

    const query = new URLSearchParams();
    if (status) {
      query.set('status', status);
    }
    if (paymentMethods && paymentMethods.length > 0) {
      query.set('payment_methods', paymentMethods.join(','));
    }
    if (page) {
      query.set('page', String(page));
    }
    if (limit) {
      query.set('limit', String(limit));
    }

    const queryString = query.toString();
    const endpoint = `/ctoc/v1/public/orders/${scope}${queryString ? `?${queryString}` : ''}`;

    return this.request<ApiResponse<PublicSellOrdersData>>(endpoint, {
      method: 'GET',
      signal,
    });
  }

  async getPublicBuyOrders(params: GetPublicBuyOrdersParams = {}) {
    const {
      scope = 'all-leaders',
      paymentMethods,
      priceMin,
      priceMax,
      amountMin,
      amountMax,
      sortBy,
      sortOrder,
      page,
      limit,
      signal,
    } = params;

    const query = new URLSearchParams();
    if (paymentMethods && paymentMethods.length > 0) {
      query.set('payment_methods', paymentMethods.join(','));
    }
    if (priceMin) {
      query.set('price_min', priceMin);
    }
    if (priceMax) {
      query.set('price_max', priceMax);
    }
    if (amountMin) {
      query.set('amount_min', amountMin);
    }
    if (amountMax) {
      query.set('amount_max', amountMax);
    }
    if (sortBy) {
      query.set('sort_by', sortBy);
    }
    if (sortOrder) {
      query.set('sort_order', sortOrder);
    }
    if (page) {
      query.set('page', String(page));
    }
    if (limit) {
      query.set('limit', String(limit));
    }

    const queryString = query.toString();
    const endpoint = `/ctoc/v1/public/buy-orders/${scope}${queryString ? `?${queryString}` : ''}`;

    return this.request<ApiResponse<PublicBuyOrdersData>>(endpoint, {
      method: 'GET',
      signal,
    });
  }

  async getTeamLeaderPaymentMethods(leaderWallet: string, signal?: AbortSignal) {
    if (!leaderWallet) {
      throw new Error('leaderWallet is required');
    }

    const query = new URLSearchParams({ leader_wallet: leaderWallet });
    return this.request<TeamLeaderPaymentMethodsResponse>(
      `/ctoc/v1/team-leader/payment-methods?${query.toString()}`,
      {
        method: 'GET',
        signal,
      },
    );
  }

  async getChatConversations({ walletAddress, role = 'both', page, limit, signal }: GetChatConversationsOptions) {
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }

    const query = new URLSearchParams();
    if (role && role !== 'both') {
      query.set('role', role);
    }
    if (page) {
      query.set('page', String(page));
    }
    if (limit) {
      query.set('limit', String(limit));
    }

    const queryString = query.toString();
    const endpoint = '/ctoc/v1/chat/conversations' + (queryString ? '?' + queryString : '');

    return this.request<ChatConversationListResponse>(endpoint, {
      method: 'GET',
      walletAddress,
      signal,
    });
  }

  async getChatUnreadSummary({ walletAddress, signal }: GetChatUnreadSummaryOptions) {
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }

    const key = `chat-unread-${walletAddress}`;
    return deduplicateRequest(key, () =>
      this.request<ChatUnreadSummaryResponse>('/ctoc/v1/chat/conversations/unread-summary', {
        method: 'GET',
        walletAddress,
        signal,
      })
    );
  }

  async createOrGetDirectRoom({
    walletAddress,
    targetWallet,
    roomId,
    roomUuid,
    signal,
  }: CreateOrGetDirectRoomOptions) {
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }

    const payload = {} as Record<string, unknown>;
    if (targetWallet) {
      const normalized = targetWallet.trim();
      if (!normalized) {
        throw new Error('targetWallet cannot be empty');
      }
      payload.target_wallet = normalized.toLowerCase();
    }
    if (roomId !== undefined && roomId !== null && roomId !== '') {
      const numericId = typeof roomId === 'number' ? roomId : Number(roomId);
      payload.room_id = Number.isFinite(numericId) ? numericId : String(roomId);
    }
    if (roomUuid) {
      const trimmedUuid = roomUuid.trim();
      if (trimmedUuid) {
        payload.room_uuid = trimmedUuid;
      }
    }

    if (Object.keys(payload).length === 0) {
      throw new Error('targetWallet, roomId or roomUuid is required');
    }

    return this.request<CreateDirectRoomResponse>('/ctoc/v1/chat/direct/rooms', {
      method: 'POST',
      walletAddress,
      body: JSON.stringify(payload),
      signal,
    });
  }

  async getTradeChatMessages({
    walletAddress,
    tradeId,
    tradeType,
    page,
    limit,
    beforeId,
    afterId,
    signal,
  }: GetTradeChatMessagesOptions) {
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }
    if (!tradeType || tradeType === 'direct') {
      throw new Error('tradeType must be "buy" or "sell"');
    }
    if (tradeId === undefined || tradeId === null || tradeId === '') {
      throw new Error('tradeId is required');
    }

    const query = new URLSearchParams({ trade_type: tradeType });
    if (page) {
      query.set('page', String(page));
    }
    if (limit) {
      query.set('limit', String(limit));
    }
    if (beforeId) {
      query.set('before_id', String(beforeId));
    }
    if (afterId) {
      query.set('after_id', String(afterId));
    }

    const queryString = query.toString();
    const endpoint = `/ctoc/v1/chat/trades/${tradeId}/messages${queryString ? `?${queryString}` : ''}`;

    return this.request<ChatMessageListResponse>(endpoint, {
      method: 'GET',
      walletAddress,
      signal,
    });
  }

  async getDirectChatMessages({
    walletAddress,
    roomId,
    roomUuid,
    page,
    limit,
    beforeId,
    afterId,
    signal,
  }: GetDirectChatMessagesOptions) {
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }

    const identifier = roomUuid ?? roomId;
    if (identifier === undefined || identifier === null || identifier === '') {
      throw new Error('roomId or roomUuid is required');
    }

    const query = new URLSearchParams();
    if (page) {
      query.set('page', String(page));
    }
    if (limit) {
      query.set('limit', String(limit));
    }
    if (beforeId) {
      query.set('before_id', String(beforeId));
    }
    if (afterId) {
      query.set('after_id', String(afterId));
    }

    const queryString = query.toString();
    const endpoint = `/ctoc/v1/chat/direct/rooms/${encodeURIComponent(String(identifier))}/messages${
      queryString ? `?${queryString}` : ''
    }`;

    return this.request<ChatMessageListResponse>(endpoint, {
      method: 'GET',
      walletAddress,
      signal,
    });
  }

  async sendTradeChatMessage({
    walletAddress,
    tradeId,
    tradeType,
    signal,
    messageType,
    content,
    fileUrl,
    metadata,
    messageUuid,
  }: SendTradeChatMessageOptions) {
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }
    if (!tradeType || tradeType === 'direct') {
      throw new Error('tradeType must be "buy" or "sell"');
    }
    if (tradeId === undefined || tradeId === null || tradeId === '') {
      throw new Error('tradeId is required');
    }

    const payload: Record<string, unknown> = {
      message_type: messageType,
      content: content ?? null,
      file_url: fileUrl ?? null,
      metadata: metadata ?? null,
    };

    if (messageUuid) {
      payload.message_uuid = messageUuid;
    }

    const query = new URLSearchParams({ trade_type: tradeType });
    const endpoint = `/ctoc/v1/chat/trades/${tradeId}/messages?${query.toString()}`;

    return this.request<ApiResponse<unknown>>(endpoint, {
      method: 'POST',
      walletAddress,
      body: JSON.stringify(payload),
      signal,
    });
  }

  async sendDirectChatMessage({
    walletAddress,
    roomId,
    roomUuid,
    targetWallet,
    signal,
    messageType,
    content,
    fileUrl,
    metadata,
    messageUuid,
  }: SendDirectChatMessageOptions) {
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }

    const identifier = roomUuid ?? roomId;
    if (identifier === undefined || identifier === null || identifier === '') {
      throw new Error('roomId or roomUuid is required');
    }

    const payload: Record<string, unknown> = {
      message_type: messageType,
      content: content ?? null,
      file_url: fileUrl ?? null,
      metadata: metadata ?? null,
    };

    if (messageUuid) {
      payload.message_uuid = messageUuid;
    }
    if (targetWallet) {
      payload.target_wallet = targetWallet;
    }

    const endpoint = `/ctoc/v1/chat/direct/rooms/${encodeURIComponent(String(identifier))}/messages`;

    return this.request<ApiResponse<unknown>>(endpoint, {
      method: 'POST',
      walletAddress,
      body: JSON.stringify(payload),
      signal,
    });
  }

  async markChatConversationAsRead(options: MarkChatAsReadOptions) {
    const { walletAddress, lastMessageId, signal } = options;

    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }
    if (!Number.isFinite(lastMessageId)) {
      throw new Error('lastMessageId is required');
    }

    const body = JSON.stringify({ last_message_id: lastMessageId });

    if (options.roomType === 'trade') {
      const { tradeId, tradeType } = options;

      if (!tradeType || tradeType === 'direct') {
        throw new Error('tradeType must be "buy" or "sell"');
      }
      if (tradeId === undefined || tradeId === null || tradeId === '') {
        throw new Error('tradeId is required');
      }

      const query = new URLSearchParams({ trade_type: tradeType });
      const endpoint = `/ctoc/v1/chat/trades/${tradeId}/read-mark?${query.toString()}`;

      return this.request<ChatReadMarkResponse>(endpoint, {
        method: 'POST',
        walletAddress,
        body,
        signal,
      });
    }

    const identifier = options.roomUuid ?? options.roomId;
    if (identifier === undefined || identifier === null || identifier === '') {
      throw new Error('roomId or roomUuid is required');
    }

    const endpoint = `/ctoc/v1/chat/direct/rooms/${encodeURIComponent(String(identifier))}/read-mark`;

    return this.request<ChatReadMarkResponse>(endpoint, {
      method: 'POST',
      walletAddress,
      body,
      signal,
    });
  }

  async respondToOrder(
    orderId: string,
    walletAddress: string,
    payload: {
      orderType: 'sell' | 'buy';
      lifAmount?: string | null;
      cnyAmount?: string | null;
      paymentMethodId: number;
    },
    signal?: AbortSignal,
  ) {
    if (!orderId) {
      throw new Error('orderId is required');
    }
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }

    const body = {
      order_type: payload.orderType,
      lif_amount: payload.lifAmount ?? null,
      cny_amount: payload.cnyAmount ?? null,
      payment_method_id: payload.paymentMethodId,
    };

    return this.request<RespondToOrderResponse>(
      `/ctoc/v1/user/orders/${orderId}/respond`,
      {
        method: 'POST',
        walletAddress,
        body: JSON.stringify(body),
        signal,
      },
    );
  }

  async getTradeDetail(tradeId: string | number, walletAddress: string, signal?: AbortSignal) {
    if (!tradeId && tradeId !== 0) {
      throw new Error('tradeId is required');
    }
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }

    return this.request<TradeDetailResponse>(
      `/ctoc/v1/user/trades/${tradeId}`,
      {
        method: 'GET',
        walletAddress,
        signal,
      },
    );
  }
  async getUserOrders({
    walletAddress,
    statusGroup = 'all',
    tradeType = 'all',
    page = 1,
    limit = 20,
    signal,
  }: GetUserOrdersOptions) {
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }

    const query = new URLSearchParams();
    if (statusGroup && statusGroup !== 'all') {
      query.set('status_group', statusGroup);
    }
    if (tradeType && tradeType !== 'all') {
      query.set('trade_type', tradeType);
    }
    if (page) {
      query.set('page', String(page));
    }
    if (limit) {
      query.set('limit', String(limit));
    }

    const queryString = query.toString();
    const endpoint = '/ctoc/v1/user/orders' + (queryString ? '?' + queryString : '');

    return this.request<UserOrdersResponse>(endpoint, {
      method: 'GET',
      walletAddress,
      signal,
    });
  }

  async getUserOrderDetail(orderId: string | number, walletAddress: string, signal?: AbortSignal) {
    if (orderId === undefined || orderId === null || orderId === '') {
      throw new Error('orderId is required');
    }
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }

    return this.request<UserOrderDetailResponse>('/ctoc/v1/user/orders/' + orderId, {
      method: 'GET',
      walletAddress,
      signal,
    });
  }

  async updateUserOrderStatus({
    orderId,
    walletAddress,
    action,
    payload,
    signal,
  }: UpdateUserOrderStatusOptions) {
    if (orderId === undefined || orderId === null || orderId === '') {
      throw new Error('orderId is required');
    }
    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }
    if (!action) {
      throw new Error('action is required');
    }

    const body = JSON.stringify({ action, ...(payload ?? {}) });

    return this.request<UserOrderDetailResponse>('/ctoc/v1/user/orders/' + orderId + '/status', {
      method: 'POST',
      walletAddress,
      body,
      signal,
    });
  }

}

export const c2cApi = new C2CApi();


