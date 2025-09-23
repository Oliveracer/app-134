const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3002;

// 中间件配置
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 静态文件服务 - 用于提供APK下载
app.use('/downloads', express.static(path.join(__dirname, 'downloads')));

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

// 数据库连接池配置
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lifechain_app_version_controller',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4'
};

console.log('数据库配置:', {
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    password: dbConfig.password ? '***' : 'empty',
    database: dbConfig.database
});

const pool = mysql.createPool(dbConfig);

// 工具函数
const utils = {
    // 版本比较函数
    compareVersions(version1, version2) {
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
    },

    // 生成版本代码
    generateVersionCode(version) {
        const parts = version.split('.');
        let code = 0;
        for (let i = 0; i < parts.length; i++) {
            code += parseInt(parts[i]) * Math.pow(100, parts.length - 1 - i);
        }
        return code;
    },

    // 验证参数
    validateRequired(params, requiredFields) {
        const missing = requiredFields.filter(field => !params[field]);
        if (missing.length > 0) {
            throw new Error(`缺少必需参数：${missing.join(', ')}`);
        }
    },

    // 验证平台
    validatePlatform(platform) {
        if (!['android', 'ios'].includes(platform)) {
            throw new Error('platform 必须是 android 或 ios');
        }
    }
};

// API路由管理
const routes = {
    // 健康检查
    health: (req, res) => {
        res.json({
            success: true,
            message: '版本管理服务运行正常',
            timestamp: new Date().toISOString(),
            version: '1.0.0'
        });
    },

    // 检查版本更新
    checkVersion: async (req, res) => {
        try {
            const { currentVersion, platform, appId } = req.body;

            // 参数验证
            utils.validateRequired({ currentVersion, platform, appId }, ['currentVersion', 'platform', 'appId']);
            utils.validatePlatform(platform);

            console.log('版本检查请求:', { appId, platform, currentVersion });

            // 查询最新版本
            const [rows] = await pool.execute(
                `SELECT * FROM app_versions 
                 WHERE app_id = ? AND platform = ? AND is_active = TRUE 
                 ORDER BY version_code DESC, build_number DESC, created_at DESC 
                 LIMIT 1`,
                [appId, platform]
            );

            console.log('查询结果:', rows.length > 0 ? '找到版本' : '未找到版本');

            if (rows.length === 0) {
                return res.json({
                    success: true,
                    hasUpdate: false,
                    message: '未找到该应用的版本信息'
                });
            }

            const latestVersion = rows[0];
            const hasUpdate = utils.compareVersions(latestVersion.version, currentVersion) > 0;

            console.log('版本比较:', {
                latest: latestVersion.version,
                current: currentVersion,
                hasUpdate
            });

            // 记录检查日志
            try {
                await pool.execute(
                    `INSERT INTO version_check_logs (app_id, platform, current_version, client_ip, user_agent, has_update, latest_version) 
                     VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [
                        appId,
                        platform,
                        currentVersion,
                        req.ip || req.connection.remoteAddress,
                        req.get('User-Agent') || 'Unknown',
                        hasUpdate,
                        hasUpdate ? latestVersion.version : null
                    ]
                );
            } catch (logError) {
                console.warn('记录检查日志失败:', logError.message);
            }

            if (hasUpdate) {
                res.json({
                    success: true,
                    hasUpdate: true,
                    newVersion: latestVersion.version,
                    releaseNotes: latestVersion.release_notes,
                    downloadUrl: latestVersion.download_url,
                    appStoreUrl: latestVersion.app_store_url,
                    forceUpdate: latestVersion.force_update,
                    minVersion: latestVersion.min_version,
                    fileSize: latestVersion.file_size,
                    fileHash: latestVersion.file_hash,
                    updateTime: latestVersion.created_at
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
            res.status(400).json({
                success: false,
                error: error.message || '检查版本更新失败'
            });
        }
    },

    // 获取最新版本信息
    getLatestVersion: async (req, res) => {
        try {
            const { platform, appId } = req.query;

            utils.validateRequired({ platform, appId }, ['platform', 'appId']);
            utils.validatePlatform(platform);

            const [rows] = await pool.execute(
                `SELECT * FROM app_versions 
                 WHERE app_id = ? AND platform = ? AND is_active = TRUE 
                 ORDER BY version_code DESC, build_number DESC, created_at DESC 
                 LIMIT 1`,
                [appId, platform]
            );

            if (rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: '未找到该应用的版本信息'
                });
            }

            res.json({
                success: true,
                data: rows[0]
            });

        } catch (error) {
            console.error('获取最新版本失败:', error);
            res.status(400).json({
                success: false,
                error: error.message || '获取最新版本失败'
            });
        }
    },


    // 发布新版本
    publishVersion: async (req, res) => {
        try {
            const {
                version,
                platform,
                appId,
                releaseNotes,
                downloadUrl,
                appStoreUrl,
                forceUpdate = false,
                minVersion,
                fileSize,
                fileHash,
                apiKey
            } = req.body;

            // 验证API密钥
            if (apiKey !== process.env.API_SECRET_KEY) {
                return res.status(401).json({
                    success: false,
                    error: '无效的API密钥'
                });
            }

            // 参数验证
            utils.validateRequired({ version, platform, appId }, ['version', 'platform', 'appId']);
            utils.validatePlatform(platform);

            // 生成版本代码和构建号
            const versionCode = utils.generateVersionCode(version);
            const buildNumber = versionCode.toString();

            // 插入新版本
            await pool.execute(
                `INSERT INTO app_versions 
                 (app_id, platform, version, version_code, build_number, release_notes, download_url, app_store_url, force_update, min_version, file_size, file_hash) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    appId,
                    platform,
                    version,
                    versionCode,
                    buildNumber,
                    releaseNotes,
                    downloadUrl,
                    appStoreUrl,
                    forceUpdate,
                    minVersion,
                    fileSize,
                    fileHash
                ]
            );

            console.log('版本发布成功:', { version, platform, appId });

            res.json({
                success: true,
                message: '版本发布成功',
                data: {
                    version,
                    platform,
                    appId,
                    versionCode,
                    buildNumber
                }
            });

        } catch (error) {
            console.error('发布版本失败:', error);
            res.status(400).json({
                success: false,
                error: error.message || '发布版本失败'
            });
        }
    },

    // 更新APK下载链接
    updateAPKUrl: async (req, res) => {
        try {
            const { appId, platform, downloadUrl, apiKey } = req.body;

            // 验证API密钥
            if (apiKey !== process.env.API_SECRET_KEY) {
                return res.status(401).json({
                    success: false,
                    error: '无效的API密钥'
                });
            }

            // 参数验证
            utils.validateRequired({ appId, platform, downloadUrl }, ['appId', 'platform', 'downloadUrl']);
            utils.validatePlatform(platform);

            // 更新下载链接
            const [result] = await pool.execute(
                `UPDATE app_versions 
                 SET download_url = ?, updated_at = NOW() 
                 WHERE app_id = ? AND platform = ? AND is_active = TRUE`,
                [downloadUrl, appId, platform]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    error: '未找到活跃的版本记录'
                });
            }

            console.log('APK下载链接更新成功:', { appId, platform, downloadUrl });

            res.json({
                success: true,
                message: 'APK下载链接更新成功',
                data: {
                    appId,
                    platform,
                    downloadUrl
                }
            });

        } catch (error) {
            console.error('更新APK链接失败:', error);
            res.status(400).json({
                success: false,
                error: error.message || '更新APK链接失败'
            });
        }
    }
};

// 路由配置
app.get('/api/health', routes.health);
app.post('/api/version/check', routes.checkVersion);
app.get('/api/version/latest', routes.getLatestVersion);
app.post('/api/version/publish', routes.publishVersion);
app.post('/api/version/update-url', routes.updateAPKUrl);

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
    console.log(`版本管理服务启动成功，端口: ${PORT}`);
    console.log(`健康检查: http://localhost:${PORT}/api/health`);
    console.log(`版本检查: http://localhost:${PORT}/api/version/check`);
    console.log(`最新版本: http://localhost:${PORT}/api/version/latest`);
});

module.exports = app;