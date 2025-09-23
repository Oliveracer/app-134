const APKManager = require('./apk-manager');
require('dotenv').config();

async function updateAPKUrl() {
    const apkManager = new APKManager();

    try {
        console.log('🔄 开始更新APK下载链接...');

        // 更新APK下载链接
        const result = await apkManager.updateAPKUrl(
            'com.qiqiqi.lifeapp',
            'android',
            'https://life.voto/apk/life.apk'
        );

        console.log('✅ APK下载链接更新成功！');
        console.log('新链接:', 'https://life.voto/apk/life.apk');

    } catch (error) {
        console.error('❌ 更新失败:', error.message);
    }
}

if (require.main === module) {
    updateAPKUrl();
}
