const axios = require('axios');

// 配置
const API_BASE_URL = 'http://life-version.com:3002';
const API_SECRET_KEY = 'your_secret_key_here'; // 请修改为你的密钥

/**
 * 发布新版本
 */
async function publishVersion(versionData) {
    try {
        const response = await axios.post(`${API_BASE_URL}/api/version/publish`, {
            ...versionData,
            apiKey: API_SECRET_KEY
        });

        console.log('版本发布成功:', response.data);
        return response.data;
    } catch (error) {
        console.error('版本发布失败:', error.response?.data || error.message);
        throw error;
    }
}

/**
 * 检查版本更新
 */
async function checkVersion(currentVersion, platform, appId) {
    try {
        const response = await axios.post(`${API_BASE_URL}/api/version/check`, {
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

// 示例用法
async function main() {
    try {
        // 发布Android版本
        await publishVersion({
            version: '1.0.11',
            platform: 'android',
            appId: 'com.qiqiqi.lifeapp',
            releaseNotes: `版本 1.0.11 更新内容：
- 修复了已知的bug
- 优化了性能
- 增加了新功能
- 提升了用户体验`,
            downloadUrl: 'https://life-mainnet.com/download/app-v1.0.11.apk',
            forceUpdate: false,
            minVersion: '1.0.0',
            fileSize: 52428800, // 50MB
            fileHash: 'a1b2c3d4e5f6789012345678901234567890abcd'
        });

        // 发布iOS版本
        await publishVersion({
            version: '1.0.11',
            platform: 'ios',
            appId: 'com.qiqiqi.lifeapp',
            releaseNotes: `版本 1.0.11 更新内容：
- 修复了已知的bug
- 优化了性能
- 增加了新功能
- 提升了用户体验`,
            appStoreUrl: 'https://apps.apple.com/app/lifechain',
            forceUpdate: false,
            minVersion: '1.0.0',
            fileSize: 52428800, // 50MB
            fileHash: 'a1b2c3d4e5f6789012345678901234567890abcd'
        });

        console.log('所有版本发布完成！');

        // 测试版本检查
        console.log('\n测试版本检查...');
        await checkVersion('1.0.10', 'android', 'com.qiqiqi.lifeapp');

    } catch (error) {
        console.error('操作失败:', error.message);
    }
}

// 如果直接运行此文件
if (require.main === module) {
    main();
}

module.exports = {
    publishVersion,
    checkVersion
};
