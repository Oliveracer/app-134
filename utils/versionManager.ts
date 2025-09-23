import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getAppVersion } from './versionUtils';
import NetInfo from '@react-native-community/netinfo';

const VERSION_CHECK_KEY = 'last_version_check';
const UPDATE_NOTIFICATION_KEY = 'has_update_notification';

export interface UpdateInfo {
    success: boolean;
    hasUpdate: boolean;
    newVersion?: string;
    releaseNotes?: string;
    downloadUrl?: string;
    appStoreUrl?: string;
    forceUpdate?: boolean;
    minVersion?: string;
    fileSize?: number;
    fileHash?: string;
    updateTime?: string;
}

export interface VersionCheckResult {
    hasUpdate: boolean;
    updateInfo?: UpdateInfo;
    lastCheckTime: number;
    error?: string;
}

/**
 * 版本管理类
 */
export class VersionManager {
    private static instance: VersionManager;
    private apiBaseUrl: string;

    constructor(apiBaseUrl?: string) {
        // 根据环境自动选择API地址
        if (apiBaseUrl) {
            this.apiBaseUrl = apiBaseUrl;
        } else {
            // 开发环境使用本地地址，生产环境使用云服务器
            this.apiBaseUrl = __DEV__
                ? 'http://192.168.2.14:3002'  // 本地开发
                : 'http://life-version.com:3002';  // 生产环境
        }
    }

    static getInstance(apiBaseUrl?: string): VersionManager {
        if (!VersionManager.instance) {
            VersionManager.instance = new VersionManager(apiBaseUrl);
        }
        return VersionManager.instance;
    }

    /**
     * 检查版本更新
     */
    async checkForUpdate(): Promise<VersionCheckResult> {
        try {
            // 检查网络连接状态
            const netInfo = await NetInfo.fetch();
            console.log('网络状态:', {
                isConnected: netInfo.isConnected,
                type: netInfo.type,
                isInternetReachable: netInfo.isInternetReachable
            });

            if (!netInfo.isConnected) {
                throw new Error('设备未连接到网络');
            }

            const versionInfo = getAppVersion();
            const currentVersion = versionInfo.version;
            const appId = versionInfo.appId;
            const platform = Platform.OS;

            console.log('检查版本更新:', { currentVersion, appId, platform });
            console.log('API地址:', this.apiBaseUrl);
            console.log('完整请求URL:', `${this.apiBaseUrl}/api/version/check`);

            const response = await fetch(`${this.apiBaseUrl}/api/version/check`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    currentVersion,
                    platform,
                    appId,
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP错误: ${response.status} ${response.statusText}`);
            }

            const updateInfo: UpdateInfo = await response.json();
            const lastCheckTime = Date.now();

            // 保存检查结果
            await AsyncStorage.setItem(VERSION_CHECK_KEY, JSON.stringify({
                lastCheckTime,
                updateInfo
            }));

            // 如果有更新，设置通知标记
            if (updateInfo.success && updateInfo.hasUpdate) {
                await AsyncStorage.setItem(UPDATE_NOTIFICATION_KEY, 'true');
            } else {
                await AsyncStorage.removeItem(UPDATE_NOTIFICATION_KEY);
            }

            return {
                hasUpdate: updateInfo.success && updateInfo.hasUpdate,
                updateInfo: updateInfo.success ? updateInfo : undefined,
                lastCheckTime
            };

        } catch (error) {
            console.error('检查版本更新失败:', error);

            // 网络错误时，返回错误状态而不是缓存结果
            return {
                hasUpdate: false,
                lastCheckTime: Date.now(),
                error: '网络连接失败，无法检查版本更新'
            };
        }
    }

    /**
     * 获取上次检查结果
     */
    async getLastCheckResult(): Promise<VersionCheckResult | null> {
        try {
            const lastCheckStr = await AsyncStorage.getItem(VERSION_CHECK_KEY);
            if (lastCheckStr) {
                return JSON.parse(lastCheckStr);
            }
            return null;
        } catch (error) {
            console.error('获取上次检查结果失败:', error);
            return null;
        }
    }

    /**
     * 检查是否有更新通知
     */
    async hasUpdateNotification(): Promise<boolean> {
        try {
            const hasNotification = await AsyncStorage.getItem(UPDATE_NOTIFICATION_KEY);
            return hasNotification === 'true';
        } catch (error) {
            console.error('检查更新通知失败:', error);
            return false;
        }
    }

    /**
     * 清除更新通知
     */
    async clearUpdateNotification(): Promise<void> {
        try {
            await AsyncStorage.removeItem(UPDATE_NOTIFICATION_KEY);
        } catch (error) {
            console.error('清除更新通知失败:', error);
        }
    }

    /**
     * 检查是否需要自动检查更新
     * @param intervalHours 检查间隔（小时），0表示每次打开都检测
     */
    async shouldCheckForUpdate(intervalHours: number = 24): Promise<boolean> {
        try {
            const lastCheck = await this.getLastCheckResult();
            if (!lastCheck) {
                return true; // 从未检查过
            }

            // 如果间隔为0，表示每次打开都检测
            if (intervalHours === 0) {
                return true;
            }

            const now = Date.now();
            const intervalMs = intervalHours * 60 * 60 * 1000;
            return (now - lastCheck.lastCheckTime) > intervalMs;
        } catch (error) {
            console.error('检查是否需要更新失败:', error);
            return true;
        }
    }

    /**
     * 静默检查更新（不显示通知）
     */
    async silentCheckForUpdate(): Promise<VersionCheckResult> {
        const result = await this.checkForUpdate();

        // 静默检查时不设置通知标记
        if (result.hasUpdate) {
            await AsyncStorage.removeItem(UPDATE_NOTIFICATION_KEY);
        }

        return result;
    }
}

// 导出单例实例
export const versionManager = VersionManager.getInstance();
