const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3002;

// 中间件
app.use(helmet());
app.use(cors());
app.use(express.json());

// 限流中间件
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 100, // 限制每个IP 15分钟内最多100个请求
    message: {
        success: false,
        error: '请求过于频繁，请稍后再试'
    }
});
app.use('/api/', limiter);

// 版本比较函数
function compareVersions(version1, version2) {
    const v1parts = version1.split('.').map(Number);
    const v2parts = version2.split('.').map(Number);

    const maxLength = Math.max(v1parts.length, v2parts.length);

    for (let i = 0; i < maxLength; i++) {
        const v1part = v1parts[i] || 0;
        const v2part = v2parts[i] || 0;

        if (v1part > v2part) return 1;
        if (v1part < v2part) return -1;
    }

    return 0;
}

// 模拟版本数据（用于测试）
const mockVersions = {
    'com.qiqiqi.lifeapp': {
        android: {
            version: '1.0.11',
            versionCode: 11,
            buildNumber: '11',
            releaseNotes: '修复了一些问题，提升了用户体验\n- 优化了性能\n- 修复了已知bug',
            downloadUrl: 'https://life-mainnet.com/download/app-v1.0.11.apk',
            forceUpdate: false,
            minVersion: '1.0.0',
            fileSize: 52428800,
            fileHash: 'a1b2c3d4e5f6789012345678901234567890abcd'
        },
        ios: {
            version: '1.0.11',
            versionCode: 11,
            buildNumber: '11',
            releaseNotes: '修复了一些问题，提升了用户体验\n- 优化了性能\n- 修复了已知bug',
            appStoreUrl: 'https://apps.apple.com/app/lifechain',
            forceUpdate: false,
            minVersion: '1.0.0',
            fileSize: 52428800,
            fileHash: 'a1b2c3d4e5f6789012345678901234567890abcd'
        }
    }
};

// 检查版本更新API
app.post('/api/version/check', async (req, res) => {
    try {
        const { currentVersion, platform, appId } = req.body;

        // 验证必需参数
        if (!currentVersion || !platform || !appId) {
            return res.status(400).json({
                success: false,
                error: '缺少必需参数：currentVersion, platform, appId'
            });
        }

        // 验证平台
        if (!['android', 'ios'].includes(platform)) {
            return res.status(400).json({
                success: false,
                error: 'platform 必须是 android 或 ios'
            });
        }

        // 获取版本信息
        const appVersions = mockVersions[appId];
        if (!appVersions || !appVersions[platform]) {
            return res.json({
                success: true,
                hasUpdate: false,
                message: '未找到该应用的版本信息'
            });
        }

        const latestVersion = appVersions[platform];
        const hasUpdate = compareVersions(latestVersion.version, currentVersion) > 0;

        if (hasUpdate) {
            res.json({
                success: true,
                hasUpdate: true,
                newVersion: latestVersion.version,
                releaseNotes: latestVersion.releaseNotes,
                downloadUrl: latestVersion.downloadUrl,
                appStoreUrl: latestVersion.appStoreUrl,
                forceUpdate: latestVersion.forceUpdate,
                minVersion: latestVersion.minVersion,
                fileSize: latestVersion.fileSize,
                fileHash: latestVersion.fileHash,
                updateTime: new Date().toISOString()
            });
        } else {
            res.json({
                success: true,
                hasUpdate: false,
                message: '已是最新版本'
            });
        }

    } catch (error) {
        console.error('检查版本更新失败:', error);
        res.status(500).json({
            success: false,
            error: '服务器内部错误'
        });
    }
});

// 健康检查API
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: '版本管理服务运行正常（测试模式）',
        timestamp: new Date().toISOString()
    });
});

// 错误处理中间件
app.use((err, req, res, next) => {
    console.error('未处理的错误:', err);
    res.status(500).json({
        success: false,
        error: '服务器内部错误'
    });
});

// 404处理
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        error: '接口不存在'
    });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`版本管理服务启动成功（测试模式），端口: ${PORT}`);
    console.log(`健康检查: http://localhost:${PORT}/api/health`);
});

module.exports = app;
