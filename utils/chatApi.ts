/**
 * LifeChain C2C 聊天API服务
 * 基于官方API文档实现
 */

// API基础配置
const API_BASE = 'https://life-mainnet.com/ctoc/v1';
const SOCKET_URL = 'https://life-mainnet.com';

// 类型定义
export interface Friend {
  wallet_address: string;
  chat_id: string;
  username: string;
  display_name: string;
  avatar_url: string;
  created_at: string;
}

export interface FriendInvitation {
  id: number;
  status: 'pending' | 'accepted' | 'ignored';
  message: string;
  created_at: string;
  updated_at: string;
  counterpart: {
    wallet_address: string;
    chat_id: string;
    username: string;
    display_name: string;
    avatar_url: string;
  };
}

export interface ChatRoom {
  room_id: number;
  room_uuid: string;
  room_type: 'direct';
  trade_type: 'direct';
  trade_id: null;
  participant_type: 'user' | 'leader';
  user_wallet: string;
  leader_wallet: string;
  counterpart_wallet: string;
  counterpart_role: 'user' | 'leader';
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: number;
  room_id: number;
  trade_type: 'direct';
  trade_id: null;
  room_type: 'direct';
  message_uuid: string;
  sender_type: 'user' | 'leader' | 'admin' | 'system';
  sender_wallet: string;
  sender_admin_id: null;
  message_type: 'text' | 'image' | 'file' | 'system';
  content: string;
  file_url: string | null;
  metadata: any;
  is_read_by_user: boolean;
  is_read_by_leader: boolean;
  created_at: string;
  updated_at: string;
  room_uuid: string;
}

export interface SearchResult {
  wallet_address: string;
  chat_id: string;
  username: string;
  display_name: string;
  avatar_url: string;
  relationship: {
    is_self: boolean;
    is_friend: boolean;
    outgoing_invite_id: number | null;
    incoming_invite_id: number | null;
  };
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: string;
}

export interface MessageListResponse {
  room: ChatRoom;
  messages: ChatMessage[];
}

export interface UnreadCountResponse {
  room_id: number;
  trade_type: 'direct';
  trade_id: null;
  room_type: 'direct';
  unread: number;
  last_read_message_id: number;
}

class ChatApiService {
  private currentWallet: string;

  constructor(walletAddress: string) {
    this.currentWallet = walletAddress.toLowerCase();
  }

  private getHeaders() {
    return {
      'X-Wallet-Address': this.currentWallet,
      'Content-Type': 'application/json',
    };
  }

  private async request<T>(url: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const response = await fetch(`${API_BASE}${url}`, {
      ...options,
      headers: {
        ...this.getHeaders(),
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // ===== 好友管理 =====

  /**
   * 搜索好友（通过Chat ID）
   */
  async searchFriend(chatId: string): Promise<SearchResult> {
    const response = await this.request<SearchResult>(`/chat/friends/search?chat_id=${encodeURIComponent(chatId)}`);
    return response.data;
  }

  /**
   * 发送好友邀请
   */
  async sendFriendInvite(chatId: string, message?: string): Promise<{ id: number; status: string; created_at: string }> {
    const response = await this.request<{ id: number; status: string; created_at: string }>('/chat/friends/invitations', {
      method: 'POST',
      body: JSON.stringify({
        chat_id: chatId,
        message: message || '',
      }),
    });
    return response.data;
  }

  /**
   * 获取好友邀请列表
   */
  async getFriendInvitations(type: 'received' | 'sent' = 'received'): Promise<FriendInvitation[]> {
    const response = await this.request<FriendInvitation[]>(`/chat/friends/invitations?type=${type}`);
    return response.data;
  }

  /**
   * 响应好友邀请
   */
  async respondFriendInvite(inviteId: number, action: 'accept' | 'ignore'): Promise<{ status: string }> {
    const response = await this.request<{ status: string }>(`/chat/friends/invitations/${inviteId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    return response.data;
  }

  /**
   * 获取好友列表
   */
  async getFriends(): Promise<Friend[]> {
    const response = await this.request<Friend[]>('/chat/friends');
    return response.data;
  }

  /**
   * 删除好友
   */
  async removeFriend(walletAddress: string): Promise<void> {
    await this.request<void>(`/chat/friends/${walletAddress}`, {
      method: 'DELETE',
    });
  }

  // ===== 直聊功能 =====

  /**
   * 创建/获取直聊房间
   */
  async createDirectRoom(targetWallet: string): Promise<ChatRoom> {
    const response = await this.request<ChatRoom>('/chat/direct/rooms', {
      method: 'POST',
      body: JSON.stringify({
        target_wallet: targetWallet,
      }),
    });
    return response.data;
  }

  /**
   * 获取直聊消息列表
   */
  async getDirectMessages(roomId: string | number, options: {
    limit?: number;
    before_id?: number;
    after_id?: number;
  } = {}): Promise<MessageListResponse> {
    const params = new URLSearchParams();
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.before_id) params.append('before_id', options.before_id.toString());
    if (options.after_id) params.append('after_id', options.after_id.toString());

    const queryString = params.toString();
    const url = `/chat/direct/rooms/${roomId}/messages${queryString ? `?${queryString}` : ''}`;
    
    const response = await this.request<MessageListResponse>(url);
    return response.data;
  }

  /**
   * 发送直聊消息
   */
  async sendDirectMessage(roomId: string | number, message: {
    message_type?: 'text' | 'image' | 'file';
    content?: string;
    file_url?: string;
    metadata?: any;
    message_uuid?: string;
  }): Promise<{ room: ChatRoom; message: ChatMessage }> {
    const response = await this.request<{ room: ChatRoom; message: ChatMessage }>(`/chat/direct/rooms/${roomId}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        message_type: 'text',
        message_uuid: `msg-${Date.now()}-${Math.random()}`,
        ...message,
      }),
    });
    return response.data;
  }

  /**
   * 标记直聊消息已读
   */
  async markDirectMessageRead(roomId: string | number, lastMessageId: number): Promise<void> {
    await this.request<void>(`/chat/direct/rooms/${roomId}/read-mark`, {
      method: 'POST',
      body: JSON.stringify({
        last_message_id: lastMessageId,
      }),
    });
  }

  /**
   * 获取直聊未读消息数
   */
  async getDirectUnreadCount(roomId: string | number): Promise<UnreadCountResponse> {
    const response = await this.request<UnreadCountResponse>(`/chat/direct/rooms/${roomId}/unread-count`);
    return response.data;
  }
}

// 导出单例
let chatApiInstance: ChatApiService | null = null;

export const getChatApi = (walletAddress: string): ChatApiService => {
  if (!chatApiInstance || (chatApiInstance as any).currentWallet !== walletAddress.toLowerCase()) {
    chatApiInstance = new ChatApiService(walletAddress);
  }
  return chatApiInstance;
};

export default ChatApiService;
