import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { io } from 'socket.io-client';
import { Alert } from 'react-native';

// 用户信息接口
export interface User {
  id?: string | number;
  name?: string;
  nickname?: string;
  username?: string;
  avatar?: string;
  phone?: string;
  address?: string;
  type?: 'user' | 'group';
}

// 聊天相关类型定义
export interface ChatItem {
  id: string;
  name: string;
  type: 'user' | 'group';
  // 添加可选字段以兼容 ChatSession
  avatar?: string;
  last_message?: string;
  last_message_time?: string;
  unread_count?: number;
  participants?: User[];
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  sender_id: number;
  text: string;
  message_type: 'text' | 'image' | 'voice';
  time: string;
  sender?: User;
}

export interface ChatSession {
  id: string;
  type: 'private' | 'group';
  name: string;
  avatar?: string;
  last_message?: string;
  last_message_time?: string;
  unread_count: number;
  participants: User[];
}

// 聊天信息接口
export interface Chat {
  id: string;
  name: string;
  avatar: string;
  is_group: boolean;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
  type: 'user' | 'group';
}

// 消息接口
export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  text: string;
  message_type: string;
  time: string;
  is_me: boolean;
  is_read: boolean;
}

// 动态接口
export interface Moment {
  id: string;
  content: string;
  images: string[];
  time: string;
  user: {
    id: string;
    name: string;
    avatar: string;
  };
  likes: string[];
  comments: any[];
}

// 通知接口
export interface Notification {
  id: string;
  user_id: string;
  type: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

// 朋友圈接口
export interface Post {
  id: string;
  user_id: number;
  content: string;
  images: string[];
  time: string;
  author?: string;
  avatar?: string;
  likes?: number;
  comments?: number;
  commentList?: Array<{
    id: string;
    content: string;
    time: string;
    user: {
      id: number;
      name: string;
    };
  }>;
  // 新增字段
  likeUsers?: string[];        // 点赞用户列表
  commentUsers?: any[];        // 评论用户列表
  isLiked?: boolean;          // 当前用户是否已点赞
}

// 添加群聊创建数据类型
interface CreateGroupData {
  name: string;
  description?: string;
  avatar?: string;
  memberIds: number[];
}

// 编辑资料表单接口
export interface EditFormData {
  nickname: string;
  username: string;
  avatar: string;
  phone: string;
}

// 应用状态接口
interface AppState {
  // 用户状态
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  
  // 聊天状态
  chatList: ChatSession[];
  currentChat: ChatSession | null;
  messages: ChatMessage[];
  isLoadingMessages: boolean;
  
  // 社交状态
  contacts: User[];
  moments: Moment[];
  notifications: Notification[];
  
  // 加载状态
  loading: {
    chats: boolean;
    messages: boolean;
    moments: boolean;
    notifications: boolean;
    contacts: boolean;
  };
  
  // 用户操作方法
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  logout: () => void;
  
  // 聊天相关方法
  setChatList: (chats: ChatSession[]) => void;
  setCurrentChat: (chat: ChatSession | null) => void;
  setMessages: (messages: ChatMessage[]) => void;
  addMessage: (message: ChatMessage) => void;
  updateChatLastMessage: (chatId: string, message: string, time: string) => void;
  setLoadingMessages: (loading: boolean) => void;
  
  // 聊天数据获取方法
  fetchChatList: (userId: number) => Promise<void>;
  fetchMessages: (chatId: string) => Promise<void>;
  sendMessage: (chatId: string, text: string) => Promise<void>;
  
  // 社交相关方法
  setContacts: (contacts: User[]) => void;
  setMoments: (moments: Moment[]) => void;
  setNotifications: (notifications: Notification[]) => void;
  setLoading: (key: keyof AppState['loading'], value: boolean) => void;
  markMessageAsRead: (chatId: string, messageId: string) => void;
  markNotificationAsRead: (notificationId: string) => void;
  
  // 消息相关方法
  sendGroupMessage: (chatId: string, text: string) => Promise<void>;

  // 私聊相关方法
  createPrivateChat: (friendId: number) => Promise<string>;
  fetchPrivateMessages: (chatId: string) => Promise<void>;
  sendPrivateMessage: (chatId: string, text: string) => Promise<void>;
  markPrivateMessageAsRead: (messageId: string) => void;
  getMessageList: (chatId: string) => Promise<any[]>;

  createGroupChat: (groupData: CreateGroupData) => Promise<string>;
  
  searchUser: (keyword: string) => Promise<User[]>;
  sendFriendRequest: (receiverId: number) => Promise<boolean>;

  publishMoment: (content: string, images: string[]) => Promise<Post>;

  // 添加 Socket.IO 相关属性
  socket: any | null;
  initSocket: () => void;
  joinRoom: (roomId: string) => void;
  leaveRoom: (roomId: string) => void;
  sendSocketMessage: (chatId: string, message: any) => void;

  // 消息发送状态
  messageSendingStatus: {
    [messageId: string]: 'sending' | 'success' | 'failed'
  };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // 初始状态
      user: null,
      token: null,
      isAuthenticated: false,
      chatList: [],
      currentChat: null,
      messages: [],
      isLoadingMessages: false,
      contacts: [],
      moments: [],
      notifications: [],
      loading: {
        chats: false,
        messages: false,
        moments: false,
        notifications: false,
        contacts: false,
      },

      // 添加 socket 初始状态
      socket: null,
      
      // 简化 initSocket 方法，按照前端模式
      initSocket: () => {
        const { token, user } = get();
        if (!token || !user) {
          console.log('Socket 初始化失败: 用户未登录或 token 无效');
          return;
        }

        const socket = io('https://lifechat.life:3001', {
          auth: { token },
          transports: ['websocket', 'polling'],
          timeout: 20000,
          forceNew: false
        });

        socket.on('connect', () => {
          console.log('✅ Socket.IO 已连接，ID:', socket.id);
          
          // 用户认证后，向Socket服务器发送认证信息（按照前端模式）
          if (user.id) {
            socket.emit('authenticate', user.id);
            console.log('用户已认证，发送认证信息到Socket服务器:', user.id);
          }
        });

        socket.on('disconnect', (reason) => {
          console.log('❌ Socket.IO 已断开，原因:', reason);
        });

        socket.on('connect_error', (error) => {
          console.error('Socket 连接错误:', error);
        });

        // 监听聊天消息（按照前端模式）
        socket.on('chat message', (data) => {
          console.log('收到新消息:', data);
          const { message } = data;
          
          // 添加到消息列表
          get().addMessage(message);
        });

        set({ socket });
      },

      // 简化 joinRoom 方法，按照前端模式
      joinRoom: (roomId: string) => {
        const { socket } = get();
        if (socket && socket.connected) {
          socket.emit('join', roomId);
          console.log('已加入聊天房间:', roomId);
        } else {
          console.log('Socket未连接，无法加入房间');
        }
      },

      // 简化 leaveRoom 方法，按照前端模式
      leaveRoom: (roomId: string) => {
        const { socket } = get();
        if (socket && socket.connected) {
          socket.emit('leave', roomId);
          console.log('已离开聊天房间:', roomId);
        }
      },

      // 修复 sendSocketMessage 方法，完全按照前端模式
      sendSocketMessage: (chatId: string, message: any) => {
        const { socket } = get();
        if (socket && socket.connected) {
          console.log('通过Socket发送消息:', { chatId, message });
          
          // 完全按照前端格式发送
          socket.emit('chat message', { chatId, message });
          
          console.log('✅ Socket消息已发送');
        } else {
          console.log('Socket未连接，无法发送实时消息');
        }
      },

      // 修改现有的 sendMessage 方法，添加 Socket 支持
      sendMessage: async (chatId: string, text: string) => {
        try {
          const { token, user } = get();
          if (!token || !user) throw new Error('未登录');
          
          const messageData = {
            chat_id: chatId,
            sender_id: user.id,
            text: text,
            message_type: 'text'
          };
          
          // 先创建本地消息对象
          const newMessage: ChatMessage = {
            id: `temp_${Date.now()}`,
            chat_id: chatId,
            sender_id: Number(user.id),
            text: text,
            message_type: 'text' as const, // 明确指定类型
            time: new Date().toLocaleString('zh-CN'), // 直接使用本地时间字符串
            sender: user // 添加 sender 属性
          };
          
          // 立即添加到本地消息列表（乐观更新）
          get().addMessage(newMessage);
          
          // 通过 Socket 发送消息
          get().sendSocketMessage(chatId, newMessage);
          
          // 同时通过 HTTP API 发送（作为备份）
          const response = await fetch('https://lifechat.life/api/message/add', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(messageData)
          });
          
          if (response.ok) {
            const result = await response.json();
            console.log('消息发送成功:', result);
            
            // 更新本地消息ID
            get().updateChatLastMessage(chatId, text, new Date().toISOString());
            
            Alert.alert('发送成功', '消息已发送到服务器');
          } else {
            throw new Error('发送消息失败');
          }
        } catch (error) {
          console.error('发送消息失败:', error);
          Alert.alert('发送失败', error instanceof Error ? error.message : '未知错误');
          throw error;
        }
      },

      // 发送群聊消息
      sendGroupMessage: async (chatId: string, text: string) => {
        try {
          const { token, user } = get();
          if (!token || !user) throw new Error('未登录');
          
          const response = await fetch('https://lifechat.life/api/message/add', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              chat_id: chatId,
              sender_id: user.id,
              text: text,
              message_type: 'text'
            })
          });
          
          if (response.ok) {
            const newMessage = await response.json();
            
            // 添加到本地消息列表
            get().addMessage(newMessage);
            
            // 更新聊天最后一条消息
            get().updateChatLastMessage(chatId, text, new Date().toISOString());
            
            return newMessage;
          } else {
            throw new Error('发送消息失败');
          }
        } catch (error) {
          console.error('发送群聊消息失败:', error);
          throw error;
        }
      },

      // 获取联系人列表
      fetchContacts: async () => {
        try {
          const { token } = get();
          if (!token) throw new Error('未登录');
          
          set({ loading: { ...get().loading, contacts: true } });
          
          const response = await fetch('https://lifechat.life/api/user/list', {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            set({ contacts: data });
          } else {
            throw new Error('获取联系人列表失败');
          }
        } catch (error) {
          console.error('获取联系人列表失败:', error);
          throw error;
        } finally {
          set({ loading: { ...get().loading, contacts: false } });
        }
      },

      // 获取朋友圈列表
      fetchMoments: async () => {
        try {
          set({ loading: { ...get().loading, moments: true } });
          
          const response = await fetch('https://lifechat.life/api/moment/list');
          
          if (response.ok) {
            const data = await response.json();
            set({ moments: data });
          } else {
            throw new Error('获取朋友圈列表失败');
          }
        } catch (error) {
          console.error('获取朋友圈列表失败:', error);
          throw error;
        } finally {
          set({ loading: { ...get().loading, moments: false } });
        }
      },

      // 获取通知列表
      fetchNotifications: async (userId: number) => {
        try {
          const { token } = get();
          if (!token) throw new Error('未登录');
          
          set({ loading: { ...get().loading, notifications: true } });
          
          const response = await fetch(`https://lifechat.life/api/notification/list?user_id=${userId}`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            set({ notifications: data });
          } else {
            throw new Error('获取通知列表失败');
          }
        } catch (error) {
          console.error('获取通知列表失败:', error);
          throw error;
        } finally {
          set({ loading: { ...get().loading, notifications: false } });
        }
      },

      // 发布朋友圈
      publishMoment: async (content: string, images: string[] = []) => {
        try {
          const { token, user } = get();
          if (!token || !user) throw new Error('未登录');
          
          const now = new Date();
          const timeString = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
          
          const momentData = {
            user_id: user.id,
            content,
            // 修复：直接传递图片数组，不要JSON.stringify
            images: images.length > 0 ? images : null, // 移除 JSON.stringify
            time: timeString
          };
          
          console.log('发送的数据:', momentData); // 调试日志
          
          const response = await fetch('https://lifechat.life/api/moment/add', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(momentData)
          });
          
          if (response.ok) {
            const newMoment = await response.json();
            
            // 添加到本地朋友圈列表
            set((state) => ({
              moments: [newMoment, ...state.moments]
            }));
            
            return newMoment;
          } else {
            const errorData = await response.json();
            throw new Error(errorData.error || '发布朋友圈失败');
          }
        } catch (error) {
          console.error('发布朋友圈失败:', error);
          throw error;
        }
      },

      // 点赞/取消点赞朋友圈
      toggleMomentLike: async (momentId: string, action: 'like' | 'unlike') => {
        try {
          const { token, user } = get();
          if (!token || !user) throw new Error('未登录');
          
          const response = await fetch('https://lifechat.life/api/moment/like', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              moment_id: momentId,
              user_id: user.id,
              action
            })
          });
          
          if (response.ok) {
            // 更新本地朋友圈列表
            set((state) => ({
              moments: state.moments.map(moment => {
                if (moment.id === momentId) {
                  if (action === 'like') {
                    return {
                      ...moment,
                      likes: [...moment.likes, user.id as string]
                    };
                  } else {
                    return {
                      ...moment,
                      likes: moment.likes.filter(id => id !== user.id)
                    };
                  }
                }
                return moment;
              })
            }));
          } else {
            throw new Error('操作失败');
          }
        } catch (error) {
          console.error('点赞操作失败:', error);
          throw error;
        }
      },

      // 评论朋友圈
      commentMoment: async (momentId: string, content: string) => {
        try {
          const { token, user } = get();
          if (!token || !user) throw new Error('未登录');
          
          const commentData = {
            moment_id: momentId,
            user_id: user.id,
            content,
            time: new Date().toISOString()
          };
          
          const response = await fetch('https://lifechat.life/api/moment/comment', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(commentData)
          });
          
          if (response.ok) {
            const newComment = await response.json();
            
            // 更新本地朋友圈列表
            set((state) => ({
              moments: state.moments.map(moment => {
                if (moment.id === momentId) {
                  return {
                    ...moment,
                    comments: [...moment.comments, newComment]
                  };
                }
                return moment;
              })
            }));
            
            return newComment;
          } else {
            throw new Error('评论失败');
          }
        } catch (error) {
          console.error('评论失败:', error);
          throw error;
        }
      },

      // 处理好友申请
      handleFriendRequest: async (requestId: number, action: 'accept' | 'reject') => {
        try {
          const { token } = get();
          if (!token) throw new Error('未登录');
          
          const response = await fetch('https://lifechat.life/api/user/handle-friend-request', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              request_id: requestId,
              action
            })
          });
          
          if (response.ok) {
            // 从通知列表中移除已处理的好友申请
            set((state) => ({
              notifications: state.notifications.filter(
                notification => notification.id !== requestId.toString()
              )
            }));
            
            return true;
          } else {
            throw new Error('处理好友申请失败');
          }
        } catch (error) {
          console.error('处理好友申请失败:', error);
          throw error;
        }
      },

      // 更新用户资料
      updateUserProfile: async (profileData: Partial<EditFormData>) => {
        try {
          const { token } = get();
          if (!token) throw new Error('未登录');
          
          const response = await fetch('https://lifechat.life/api/user/update-profile', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(profileData)
          });
          
          if (response.ok) {
            const updatedUser = await response.json();
            
            // 更新本地用户信息
            set({ user: updatedUser });
            
            return updatedUser;
          } else {
            throw new Error('更新资料失败');
          }
        } catch (error) {
          console.error('更新资料失败:', error);
          throw error;
        }
      },

      // 创建私聊
      createPrivateChat: async (friendId: number) => {
        try {
          const { token, user } = get();
          if (!token || !user?.id) throw new Error('未登录');
          
          const response = await fetch('https://lifechat.life/api/chat/create-private', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              user_id: Number(user.id),
              friend_id: friendId
            })
          });
          
          if (response.ok) {
            const data = await response.json();
            return data.chat_id || `private_${friendId}`;
          } else {
            throw new Error('创建私聊失败');
          }
        } catch (error) {
          console.error('创建私聊失败:', error);
          throw error;
        }
      },

      // 获取私聊消息
      fetchPrivateMessages: async (chatId: string) => {
        try {
          const { token } = get();
          if (!token) throw new Error('未登录');
          
          set({ isLoadingMessages: true });
          
          const response = await fetch(`https://lifechat.life/api/message/list?chatId=${chatId}`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            set({ messages: data });
          } else {
            throw new Error('获取私聊消息失败');
          }
        } catch (error) {
          console.error('获取私聊消息失败:', error);
          throw error;
        } finally {
          set({ isLoadingMessages: false });
        }
      },

      // 发送私聊消息
      sendPrivateMessage: async (chatId: string, text: string) => {
        try {
          const { token, user } = get();
          if (!token || !user) throw new Error('未登录');
          
          const messageData = {
            chat_id: chatId,
            sender_id: Number(user.id),
            text: text,
            message_type: 'text'
          };
          
          const response = await fetch('https://lifechat.life/api/message/add', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(messageData)
          });
          
          if (response.ok) {
            const newMessage = await response.json();
            
            // 添加到本地消息列表
            get().addMessage(newMessage);
            
            // 更新聊天最后一条消息
            get().updateChatLastMessage(chatId, text, new Date().toISOString());
            
            return newMessage;
          } else {
            throw new Error('发送私聊消息失败');
          }
        } catch (error) {
          console.error('发送私聊消息失败:', error);
          throw error;
        }
      },

      // 标记私聊消息为已读
      markPrivateMessageAsRead: (messageId: string) => {
        const messages = get().messages.map(msg =>
          msg.id === messageId ? { ...msg, is_read: true } : msg
        );
        set({ messages });
      },

      getMessageList: async (chatId: string) => {
        try {
          const { token } = get();
          if (!token) throw new Error('未登录');
          
          const response = await fetch(`https://lifechat.life/api/message/list?chatId=${chatId}`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (!response.ok) throw new Error('获取消息失败');
          
          const data = await response.json();
          console.log('API返回的原始数据:', data); // 调试日志
          
          // 直接返回data，因为API返回的就是消息数组
          return data || [];
        } catch (error) {
          console.error('获取消息列表失败:', error);
          return [];
        }
      },

      // 修复 setUser 方法，移除错误的 initSocket 调用
      setUser: (user: User | null) => set({ 
        user, 
        isAuthenticated: !!user 
      }),

      // 修复 setToken 方法，在设置token后自动初始化Socket
      setToken: (token: string | null) => {
        set({ token });
        
        // 有token且有用户信息时自动初始化Socket
        if (token && get().user) {
          console.log('Token已设置，自动初始化Socket...');
          get().initSocket();
        }
      },

      // 登出
      logout: () => set({
        user: null,
        token: null,
        isAuthenticated: false,
        chatList: [],
        currentChat: null,
        messages: [],
        contacts: [],
        moments: [],
        notifications: [],
      }),

      // 设置聊天列表
      setChatList: (chatList: ChatSession[]) => set({ chatList }),

      // 设置当前聊天
      setCurrentChat: (currentChat: ChatSession | null) => set({ currentChat }),

      // 设置消息列表
      setMessages: (messages: ChatMessage[]) => set({ messages }),

      // 添加新消息
      addMessage: (message: ChatMessage) => set((state) => ({
        messages: [...state.messages, message]
      })),

      // 更新聊天最后一条消息
      updateChatLastMessage: (chatId: string, message: string, time: string) => set((state) => ({
        chatList: state.chatList.map(chat => 
          chat.id === chatId 
            ? { ...chat, last_message: message, last_message_time: time }
            : chat
        )
      })),

      // 设置消息加载状态
      setLoadingMessages: (loading: boolean) => set({ isLoadingMessages: loading }),

      // 设置联系人
      setContacts: (contacts: User[]) => set({ contacts }),

      // 设置动态
      setMoments: (moments: Moment[]) => set({ moments }),

      // 设置通知
      setNotifications: (notifications: Notification[]) => set({ notifications }),

      // 设置加载状态
      setLoading: (key: keyof AppState['loading'], value: boolean) => set({
        loading: {
          ...get().loading,
          [key]: value
        }
      }),

      // 标记消息为已读
      markMessageAsRead: (chatId: string, messageId: string) => {
        const messages = get().messages.map(msg =>
          msg.id === messageId ? { ...msg, is_read: true } : msg
        );
        set({ messages });
      },

      // 标记通知为已读
      markNotificationAsRead: (notificationId: string) => {
        const notifications = get().notifications.map(notification =>
          notification.id === notificationId 
            ? { ...notification, is_read: true } 
            : notification
        );
        set({ notifications });
      },

      // 获取聊天列表
      fetchChatList: async (userId: number) => {
        try {
          const { token } = get();
          if (!token) throw new Error('未登录');
          
          set({ loading: { ...get().loading, chats: true } });
          
          const response = await fetch(`https://lifechat.life/api/chat/list?userId=${userId}`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            set({ chatList: data });
          } else {
            throw new Error('获取聊天列表失败');
          }
        } catch (error) {
          console.error('获取聊天列表失败:', error);
          throw error;
        } finally {
          set({ loading: { ...get().loading, chats: false } });
        }
      },

      // 获取消息列表
      fetchMessages: async (chatId: string) => {
        try {
          const { token } = get();
          if (!token) throw new Error('未登录');
          
          set({ isLoadingMessages: true });
          
          const response = await fetch(`https://lifechat.life/api/message/list?chatId=${chatId}`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            set({ messages: data });
          } else {
            throw new Error('获取消息列表失败');
          }
        } catch (error) {
          console.error('获取消息列表失败:', error);
          throw error;
        } finally {
          set({ isLoadingMessages: false });
        }
      },

      // 发送好友申请
      sendFriendRequest: async (receiverId: number) => {
        try {
          const { token, user } = get();
          if (!token || !user?.id) throw new Error('未登录');
          
          console.log('📤 开始发送好友申请');
          console.log('👤 发送者ID:', user.id);
          console.log('👥 接收者ID:', receiverId);
          
          // 使用正确的API接口
          const response = await fetch('https://lifechat.life/api/user/add-friend', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              user_id: Number(user.id),
              friend_id: receiverId
            })
          });
          
          console.log('📡 响应状态:', response.status);
          
          if (response.ok) {
            const data = await response.json();
            console.log('✅ 好友申请发送成功:', data);
            
            if (data.success) {
              return true;
            } else {
              throw new Error(data.message || '发送好友申请失败');
            }
          } else {
            const errorData = await response.json();
            console.error('❌ 请求失败:', errorData);
            throw new Error(errorData.error || errorData.message || '发送好友申请失败');
          }
        } catch (error) {
          console.error('❌ 发送好友申请失败:', error);
          throw error;
        }
      },

      createGroupChat: async (groupData: CreateGroupData) => {
        try {
          const { token, user } = get();
          if (!token || !user?.id) throw new Error('未登录');
          
          const response = await fetch('https://lifechat.life/api/chat/create-group', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              name: groupData.name,
              creator_id: user.id,
              member_ids: groupData.memberIds
            })
          });
    
          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || '创建群聊失败');
          }
    
          const data = await response.json();
          console.log('创建群聊成功:', data);
          
          // 刷新聊天列表
          const { fetchChatList } = get();
          if (user.id) {
            await fetchChatList(Number(user.id));
          }
          
          return data.chat_id;
        } catch (error) {
          console.error('创建群聊失败:', error);
          throw error;
        }
      },

      searchUser: async (keyword: string) => {
        try {
          const { token, user } = get();
          if (!token || !user?.id) throw new Error('未登录');
          
          console.log('🔍 开始搜索用户，关键词:', keyword);
          console.log('👤 当前用户ID:', user.id);
          
          // 使用真实的搜索API
          const response = await fetch(`https://lifechat.life/api/user/search?query=${encodeURIComponent(keyword)}&userId=${user.id}`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            console.log('✅ API返回的搜索结果:', data);
            
            // 过滤掉已经是好友的用户，只显示可以添加的用户
            const availableUsers = data.filter((userItem: any) => {
              // 排除已经是好友的用户
              if (userItem.is_friend === 1) return false;
              
              // 排除已经发送过申请的用户
              if (userItem.is_applied === 1) return false;
              
              return true;
            });
            
            console.log('✅ 过滤后的可用用户:', availableUsers);
            return availableUsers;
            
          } else {
            const errorData = await response.json();
            console.error('❌ 搜索API返回错误:', errorData);
            throw new Error(errorData.error || '搜索失败');
          }
          
        } catch (error) {
          console.error('❌ 搜索用户失败:', error);
          throw error;
        }
      },

      // 消息发送状态
      messageSendingStatus: {},
    }),
    {
      name: 'app-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
        chatList: state.chatList,
        contacts: state.contacts,
        moments: state.moments,
        notifications: state.notifications,
      }),
      
    }
  )
);