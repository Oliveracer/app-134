// API调用

const API_BASE_URL = 'https://lifechat.life/api';  // 根据你的文档
// 生产环境: 'https://lifechat.life/api'

export class LifeChatAPI {
  private token: string | null = null;
  private baseURL: string;

  constructor(baseURL = API_BASE_URL) {
    this.baseURL = baseURL;
  }

  setToken(token: string) {
    this.token = token;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...(this.token && { Authorization: `Bearer ${this.token}` }),
      ...options.headers,
    };

    try {
      const response = await fetch(url, { ...options, headers });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('API请求失败:', error);
      throw error;
    }
  }

  // 使用正确的URL直接登录接口
  async urlDirectLogin(address: string, signature: string, message: string) {
    return this.request('/user/auth/url-direct-login', {
      method: 'POST',
      body: JSON.stringify({ address, signature, message })
    });
  }

  // 获取聊天列表
  async getChatList(userId: string) {
    return this.request(`/chat/list?userId=${userId}`);
  }

  // 获取群聊列表
  async getGroupList(userId: string) {
    return this.request(`/chat/groups?userId=${userId}`);
  }

  // 获取动态列表
  async getMomentList() {
    return this.request('/moment/list');
  }

  // 获取通知列表
  async getNotificationList(userId: string) {
    return this.request(`/notification/list?user_id=${userId}`);
  }

  // 获取用户信息
  async getUserInfo() {
    return this.request('/user/me');
  }
}

export const api = new LifeChatAPI();