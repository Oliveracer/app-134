// 本地存储

import AsyncStorage from '@react-native-async-storage/async-storage';

export class StorageManager {
  // 存储数据
  static async set(key: string, value: any): Promise<void> {
    try {
      const jsonValue = JSON.stringify(value);
      await AsyncStorage.setItem(key, jsonValue);
    } catch (error) {
      console.error('存储数据失败:', error);
    }
  }

  // 获取数据
  static async get<T>(key: string): Promise<T | null> {
    try {
      const jsonValue = await AsyncStorage.getItem(key);
      return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (error) {
      console.error('获取数据失败:', error);
      return null;
    }
  }

  // 删除数据
  static async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('删除数据失败:', error);
    }
  }

  // 清空所有数据
  static async clear(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      console.error('清空数据失败:', error);
    }
  }

  // 获取所有键
  static async getAllKeys(): Promise<readonly string[]> {
    try {
      return await AsyncStorage.getAllKeys();
    } catch (error) {
      console.error('获取所有键失败:', error);
      return [];
    }
  }

  // 检查键是否存在
  static async hasKey(key: string): Promise<boolean> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      return keys.includes(key);
    } catch (error) {
      console.error('检查键失败:', error);
      return false;
    }
  }

  // 存储聊天记录
  static async storeChatMessages(chatId: string, messages: any[]): Promise<void> {
    const key = `chat_messages_${chatId}`;
    await this.set(key, messages);
  }

  // 获取聊天记录
  static async getChatMessages(chatId: string): Promise<any[]> {
    const key = `chat_messages_${chatId}`;
    return await this.get(key) || [];
  }

  // 存储用户设置
  static async storeUserSettings(settings: any): Promise<void> {
    await this.set('user_settings', settings);
  }

  // 获取用户设置
  static async getUserSettings(): Promise<any> {
    return await this.get('user_settings') || {};
  }
}

export default StorageManager;
