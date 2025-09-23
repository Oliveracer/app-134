const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

// 配置
const API_BASE_URL = 'http://life-version.com:3002';
const API_SECRET_KEY = 'lifechain_secret_key_2024'; // 请修改为你的密钥

/**
 * APK文件管理类
 */
class APKManager {
    constructor(apiBaseUrl = API_BASE_URL, apiKey = API_SECRET_KEY) {
        this.apiBaseUrl = apiBaseUrl;
        this.apiKey = apiKey;
    }

    /**
     * 上传APK文件
     */
    async uploadAPK(apkPath, version, appId) {
        try {
            if (!fs.existsSync(apkPath)) {
                throw new Error(`APK文件不存在: ${apkPath}`);
            }

            const formData = new FormData();
            formData.append('apk', fs.createReadStream(apkPath));
            formData.append('version', version);
            formData.append('appId', appId);
            formData.append('apiKey', this.apiKey);

            const response = await axios.post(`${this.apiBaseUrl}/api/version/upload-apk`, formData, {
                headers: {
                    ...formData.getHeaders(),
                },
                maxContentLength: Infinity,
                maxBodyLength: Infinity,
            });

            console.log('APK上传成功:', response.data);
            return response.data;
        } catch (error) {
            console.error('APK上传失败:', error.response?.data || error.message);
            throw error;
        }
    }

    /**
     * 发布新版本
     */
    async publishVersion(versionData) {
        try {
            const response = await axios.post(`${this.apiBaseUrl}/api/version/publish`, {
                ...versionData,
                apiKey: this.apiKey
            });

            console.log('版本发布成功:', response.data);
            return response.data;
        } catch (error) {
            console.error('版本发布失败:', error.response?.data || error.message);
            throw error;
        }
    }

    /**
     * 完整发布流程：上传APK + 发布版本
     */
    async publishAPKVersion(apkPath, versionData) {
        try {
            console.log('开始发布APK版本...');

            // 1. 上传APK文件
            const uploadResult = await this.uploadAPK(apkPath, versionData.version, versionData.appId);

            // 2. 发布版本信息
            const publishData = {
                ...versionData,
                downloadUrl: uploadResult.data.downloadUrl,
                fileSize: uploadResult.data.size,
                fileHash: await this.calculateFileHash(apkPath)
            };

            const publishResult = await this.publishVersion(publishData);

            console.log('APK版本发布完成！');
            return {
                upload: uploadResult,
                publish: publishResult
            };
        } catch (error) {
            console.error('APK版本发布失败:', error.message);
            throw error;
        }
    }

    /**
     * 计算文件MD5哈希
     */
    async calculateFileHash(filePath) {
        const crypto = require('crypto');
        const hash = crypto.createHash('md5');
        const stream = fs.createReadStream(filePath);

        return new Promise((resolve, reject) => {
            stream.on('data', (data) => hash.update(data));
            stream.on('end', () => resolve(hash.digest('hex')));
            stream.on('error', reject);
        });
    }

    /**
     * 检查版本更新
     */
    async checkVersion(currentVersion, platform, appId) {
        try {
            const response = await axios.post(`${this.apiBaseUrl}/api/version/check`, {
                currentVersion,
                platform,
                appId
            });

            console.log('版本检查结果:', response.data);
            return response.data;
        } catch (error) {
            console.error('版本检查失败:', error.response?.data || error.message);
            throw error;
        }
    }

    /**
     * 获取最新版本信息
     */
    async getLatestVersion(platform, appId) {
        try {
            const response = await axios.get(`${this.apiBaseUrl}/api/version/latest`, {
                params: { platform, appId }
            });

            console.log('最新版本信息:', response.data);
            return response.data;
        } catch (error) {
            console.error('获取最新版本失败:', error.response?.data || error.message);
            throw error;
        }
    }

    /**
     * 更新APK下载链接
     */
    async updateAPKUrl(appId, platform, newDownloadUrl) {
        try {
            // 首先获取当前版本信息
            const currentVersion = await this.getLatestVersion(platform, appId);

            if (!currentVersion || !currentVersion.data) {
                throw new Error('未找到当前版本信息');
            }

            // 更新下载链接
            const response = await axios.post(`${this.apiBaseUrl}/api/version/update-url`, {
                appId,
                platform,
                downloadUrl: newDownloadUrl,
                apiKey: process.env.API_SECRET_KEY
            });

            console.log('APK链接更新结果:', response.data);
            return response.data;
        } catch (error) {
            console.error('更新APK链接失败:', error.response?.data || error.message);
            throw error;
        }
    }
}

/**
 * 完整发布流程：使用服务器APK链接发布版本
 */
async function publishVersionWithServerAPK(versionData, apkUrl) {
    try {
        console.log('开始发布版本（使用服务器APK链接）...');

        // 发布版本信息
        const publishData = {
            ...versionData,
            downloadUrl: apkUrl,
            fileSize: versionData.fileSize || 0, // 可选：文件大小
            fileHash: versionData.fileHash || '' // 可选：文件哈希
        };

        const publishResult = await apkManager.publishVersion(publishData);

        console.log('版本发布完成！');
        return publishResult;
    } catch (error) {
        console.error('版本发布失败:', error.message);
        throw error;
    }
}

// 示例用法
async function main() {
    const apkManager = new APKManager();

    try {
        // 示例：发布Android版本（使用服务器APK链接）
        const versionData = {
            version: '1.0.12',
            platform: 'android',
            appId: 'com.qiqiqi.lifeapp',
            releaseNotes: `版本 1.0.12 更新内容：
- 新增了版本自动更新功能
- 优化了用户体验
- 修复了已知bug
- 提升了应用性能`,
            forceUpdate: false,
            minVersion: '1.0.0',
            fileSize: 52428800, // 50MB，可选
            fileHash: 'a1b2c3d4e5f6789012345678901234567890abcd' // 可选
        };

        // 使用你的服务器APK链接
        const apkUrl = 'https://life.voto/apk/life.apk';

        await publishVersionWithServerAPK(versionData, apkUrl);

        // 测试版本检查
        console.log('\n测试版本检查...');
        await apkManager.checkVersion('1.0.10', 'android', 'com.qiqiqi.lifeapp');

    } catch (error) {
        console.error('操作失败:', error.message);
    }
}

// 如果直接运行此文件
if (require.main === module) {
    main();
}

module.exports = APKManager;
