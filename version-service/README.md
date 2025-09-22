# 版本管理服务

## 环境变量配置
复制 `.env.example` 到 `.env` 并配置你的数据库信息：

```bash
cp .env.example .env
```

## 安装依赖
```bash
npm install
```

## 启动服务
```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

## API接口

### 检查版本更新
```
POST /api/version/check
Content-Type: application/json

{
  "currentVersion": "1.0.10",
  "platform": "android",
  "appId": "com.qiqiqi.lifeapp"
}
```

### 获取最新版本信息
```
GET /api/version/latest?platform=android&appId=com.qiqiqi.lifeapp
```

### 发布新版本（管理员）
```
POST /api/version/publish
Content-Type: application/json

{
  "version": "1.0.11",
  "platform": "android",
  "appId": "com.qiqiqi.lifeapp",
  "releaseNotes": "修复了一些问题，提升了用户体验",
  "downloadUrl": "https://life-mainnet.com/download/app-v1.0.11.apk",
  "appStoreUrl": "https://apps.apple.com/app/lifechain",
  "forceUpdate": false,
  "minVersion": "1.0.0"
}
```
