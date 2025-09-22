const APKManager = require('./apk-manager');

/**
 * 发布新版本 - 1.0.11
 */
async function publishVersion111() {
    const apkManager = new APKManager();

    try {
        // 版本信息配置
        const versionData = {
            version: '1.0.11', // 新版本号
            platform: 'android',
            appId: 'com.qiqiqi.lifeapp',
            releaseNotes: `版本 1.0.11 更新内容：
- 新增了版本自动更新功能
- 优化了用户体验
- 修复了已知bug
- 提升了应用性能
- 改进了界面设计`,
            forceUpdate: false, // 是否强制更新
            minVersion: '1.0.0', // 最低支持版本
            fileSize: 52428800, // 文件大小（字节）
            fileHash: 'a1b2c3d4e5f6789012345678901234567890abcd' // 文件MD5哈希
        };

        // APK下载链接
        const apkUrl = 'https://life.voto/apk/life.apk';

        console.log('🚀 开始发布版本 1.0.11...');
        console.log(`版本号: ${versionData.version}`);
        console.log(`平台: ${versionData.platform}`);
        console.log(`APK链接: ${apkUrl}`);
        console.log('');

        // 发布版本
        const result = await apkManager.publishVersion({
            ...versionData,
            downloadUrl: apkUrl
        });

        console.log('✅ 版本 1.0.11 发布成功！');
        console.log('发布结果:', result);

        // 测试版本检查
        console.log('\n🔍 测试版本检查...');
        const checkResult = await apkManager.checkVersion('1.0.10', 'android', 'com.qiqiqi.lifeapp');
        console.log('检查结果:', checkResult);

        if (checkResult.hasUpdate) {
            console.log('✅ 用户将检测到版本更新！');
            console.log(`新版本: ${checkResult.updateInfo.newVersion}`);
        }

    } catch (error) {
        console.error('❌ 发布失败:', error.message);
        process.exit(1);
    }
}

// 运行发布脚本
publishVersion111();
