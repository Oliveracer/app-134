/**
 * Socket.IO 实时通信服务
 * 基于LifeChain C2C聊天API文档实现
 */

import { io, Socket } from 'socket.io-client';

export interface SocketMessage {
  id: number;
  room_id: number;
  room_type: 'direct';
  room_uuid: string;
  trade_type: 'direct';
  trade_id: null;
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
}

export interface SocketReadInfo {
  room_id: number;
  room_type: 'direct';
  room_uuid: string;
  trade_type: 'direct';
  trade_id: null;
  participant_type: 'user' | 'leader';
  participant_key: string;
  last_message_id: number;
}

export interface SocketJoinData {
  room_type: 'direct';
  room_uuid: string;
  room_id: number;
  trade_type: 'direct';
  trade_id: null;
  participant_type: 'user' | 'leader';
}

export interface SocketResponse {
  success: boolean;
  message?: string;
  error?: string;
}

export type MessageHandler = (message: SocketMessage) => void;
export type ReadHandler = (readInfo: SocketReadInfo) => void;
export type JoinHandler = (data: SocketJoinData) => void;
export type ErrorHandler = (error: string) => void;

class SocketService {
  private socket: Socket | null = null;
  private currentWallet: string = '';
  private currentRoomId: string | number | null = null;
  private messageHandlers: MessageHandler[] = [];
  private readHandlers: ReadHandler[] = [];
  private joinHandlers: JoinHandler[] = [];
  private errorHandlers: ErrorHandler[] = [];

  constructor() {
    this.setupEventListeners();
  }

  private setupEventListeners() {
    if (!this.socket) return;

    // 连接成功
    this.socket.on('connect', () => {
      console.log('✅ Socket connected:', this.socket?.id);
    });

    // 加入聊天室成功
    this.socket.on('chat:join', (data: SocketJoinData) => {
      console.log('✅ Joined chat room:', data);
      this.joinHandlers.forEach(handler => handler(data));
    });

    // 接收新消息
    this.socket.on('chat:message', (message: SocketMessage) => {
      console.log('📩 New message:', message);
      this.messageHandlers.forEach(handler => handler(message));
    });

    // 接收已读状态更新
    this.socket.on('chat:read', (readInfo: SocketReadInfo) => {
      console.log('👁️ Message read:', readInfo);
      this.readHandlers.forEach(handler => handler(readInfo));
    });

    // 连接断开
    this.socket.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', reason);
    });

    // 连接错误
    this.socket.on('connect_error', (error) => {
      console.error('❌ Connection error:', error.message);
      this.errorHandlers.forEach(handler => handler(error.message));
    });

    // 聊天错误
    this.socket.on('chat:error', (error) => {
      console.error('❌ Chat error:', error.message);
      this.errorHandlers.forEach(handler => handler(error.message));
    });
  }

  /**
   * 连接到直聊房间
   */
  connect(walletAddress: string, roomId: string | number): Promise<void> {
    return new Promise((resolve, reject) => {
      // 如果已经连接到同一个房间，直接返回
      if (this.socket && this.currentRoomId === roomId && this.currentWallet === walletAddress.toLowerCase()) {
        resolve();
        return;
      }

      // 断开现有连接
      this.disconnect();

      this.currentWallet = walletAddress.toLowerCase();
      this.currentRoomId = roomId;

      // 设置连接超时
      const connectionTimeout = setTimeout(() => {
        if (this.socket) {
          this.socket.disconnect();
        }
        reject(new Error('连接超时'));
      }, 10000); // 10秒超时

      this.socket = io('https://life-mainnet.com', {
        auth: {
          wallet_address: this.currentWallet,
          room_type: 'direct',
          room_id: roomId,
        },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 3,
        reconnectionDelay: 2000,
        timeout: 10000,
        forceNew: true,
      });

      this.setupEventListeners();

      // 等待连接成功
      this.socket.on('connect', () => {
        clearTimeout(connectionTimeout);
        console.log('✅ Socket connected successfully');
        console.log('✅ Successfully authenticated and joined chat room');
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        clearTimeout(connectionTimeout);
        console.error('❌ Socket connection failed:', error.message);
        reject(new Error(`连接失败: ${error.message}`));
      });

      this.socket.on('disconnect', (reason) => {
        console.log('❌ Socket disconnected:', reason);
        if (reason === 'io server disconnect') {
          // 服务器主动断开，尝试重连
          this.socket?.connect();
        }
      });
    });
  }

  /**
   * 断开连接
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.currentWallet = '';
    this.currentRoomId = null;
  }

  /**
   * 发送文本消息
   */
  sendTextMessage(content: string): Promise<SocketResponse> {
    return this.sendMessage({
      message_type: 'text',
      content,
    });
  }

  /**
   * 发送图片消息
   */
  sendImageMessage(fileUrl: string, content?: string, metadata?: any): Promise<SocketResponse> {
    return this.sendMessage({
      message_type: 'image',
      file_url: fileUrl,
      content: content || '',
      metadata: metadata || {},
    });
  }

  /**
   * 发送文件消息
   */
  sendFileMessage(fileUrl: string, content?: string, metadata?: any): Promise<SocketResponse> {
    return this.sendMessage({
      message_type: 'file',
      file_url: fileUrl,
      content: content || '',
      metadata: metadata || {},
    });
  }

  /**
   * 发送消息
   */
  private sendMessage(message: {
    message_type: 'text' | 'image' | 'file';
    content: string;
    file_url?: string;
    metadata?: any;
  }): Promise<SocketResponse> {
    return new Promise((resolve, reject) => {
      if (!this.socket || !this.socket.connected) {
        reject(new Error('Socket未连接'));
        return;
      }

      const messageData = {
        ...message,
        message_uuid: `msg-${Date.now()}-${Math.random()}`,
      };

      // 设置发送超时
      const sendTimeout = setTimeout(() => {
        reject(new Error('发送超时'));
      }, 5000);

      this.socket.emit('chat:message', messageData, (response: SocketResponse) => {
        clearTimeout(sendTimeout);
        if (response && response.success) {
          resolve(response);
        } else {
          reject(new Error(response?.error || '发送失败'));
        }
      });
    });
  }

  /**
   * 标记消息已读
   */
  markAsRead(lastMessageId: number): Promise<SocketResponse> {
    return new Promise((resolve, reject) => {
      if (!this.socket || !this.socket.connected) {
        reject(new Error('Socket not connected'));
        return;
      }

      this.socket.emit('chat:read', { last_message_id: lastMessageId }, (response: SocketResponse) => {
        if (response.success) {
          resolve(response);
        } else {
          reject(new Error(response.error || 'Mark read failed'));
        }
      });
    });
  }

  /**
   * 添加消息监听器
   */
  onMessage(handler: MessageHandler) {
    this.messageHandlers.push(handler);
  }

  /**
   * 移除消息监听器
   */
  offMessage(handler: MessageHandler) {
    const index = this.messageHandlers.indexOf(handler);
    if (index > -1) {
      this.messageHandlers.splice(index, 1);
    }
  }

  /**
   * 添加已读状态监听器
   */
  onRead(handler: ReadHandler) {
    this.readHandlers.push(handler);
  }

  /**
   * 移除已读状态监听器
   */
  offRead(handler: ReadHandler) {
    const index = this.readHandlers.indexOf(handler);
    if (index > -1) {
      this.readHandlers.splice(index, 1);
    }
  }

  /**
   * 添加加入房间监听器
   */
  onJoin(handler: JoinHandler) {
    this.joinHandlers.push(handler);
  }

  /**
   * 移除加入房间监听器
   */
  offJoin(handler: JoinHandler) {
    const index = this.joinHandlers.indexOf(handler);
    if (index > -1) {
      this.joinHandlers.splice(index, 1);
    }
  }

  /**
   * 添加错误监听器
   */
  onError(handler: ErrorHandler) {
    this.errorHandlers.push(handler);
  }

  /**
   * 移除错误监听器
   */
  offError(handler: ErrorHandler) {
    const index = this.errorHandlers.indexOf(handler);
    if (index > -1) {
      this.errorHandlers.splice(index, 1);
    }
  }

  /**
   * 获取连接状态
   */
  isConnected(): boolean {
    return this.socket ? this.socket.connected : false;
  }

  /**
   * 获取当前房间ID
   */
  getCurrentRoomId(): string | number | null {
    return this.currentRoomId;
  }

  /**
   * 获取当前钱包地址
   */
  getCurrentWallet(): string {
    return this.currentWallet;
  }
}

// 导出单例
export const socketService = new SocketService();
export default SocketService;
