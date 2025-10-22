# LifeChain APK 打包指南

## 项目信息
- **应用名称**: LifeChain
- **当前版本**: 1.0.12
- **Version Code**: 12
- **包名**: com.qiqiqi.lifeapp
- **项目ID**: 68bfddb9-e76b-45ae-bf52-ded2381bdf36

## 前置要求

### 1. 环境准备
- Node.js 已安装（推荐 v18+）
- npm 已安装
- EAS CLI 已安装全局
- Android Studio（可选，用于本地构建）

### 2. 安装 EAS CLI（如未安装）
```bash
npm install -g eas-cli
```

### 3. 登录 Expo 账号
```bash
eas login
```

## 打包步骤

### 方式一：使用 EAS 云端构建（推荐）

#### 1. 清理项目缓存
```bash
# 清理 npm 缓存
npm cache clean --force

# 删除 node_modules 和重新安装（如果依赖有问题）
rm -rf node_modules
npm install
```

#### 2. 构建生产环境 APK
```bash
# 使用 production 配置构建
eas build --platform android --profile production
```

**说明**:
- `--platform android`: 指定构建 Android 平台
- `--profile production`: 使用 production 配置（来自 eas.json）
- 构建类型为 APK（已在 eas.json 中配置）
- 构建将在 Expo 云端进行

#### 3. 等待构建完成
- 构建过程需要 10-20 分钟
- 可以在 https://expo.dev 查看构建状态
- 构建完成后会收到邮件通知

#### 4. 下载 APK
- 构建完成后，在终端会显示下载链接
- 也可以在 https://expo.dev/accounts/[your-account]/projects/828-test/builds 查看和下载


### 方式二：本地构建

#### 1. 清理缓存
```bash
npx expo start --clear
```

#### 2. 本地构建 APK
```bash
eas build --platform android --profile production --local
```

**注意**: 本地构建需要：
- 安装 Android Studio
- 配置 Android SDK
- 足够的磁盘空间（至少 10GB）

### 方式三：预览构建（测试用）

#### 构建预览版本
```bash
eas build --platform android --profile preview
```

**说明**:
- preview 配置会创建内部分发版本
- 适合测试和内部分享
- 构建速度比 production 快

## 版本管理

### 更新版本号

#### 1. 修改 app.json
```json
{
  "expo": {
    "version": "1.0.13",  // 更新版本号
    "android": {
      "versionCode": 13   // 版本代码必须递增
    }
  }
}
```

#### 2. 版本号规则
- **version**: 显示给用户的版本号（如 1.0.13）
- **versionCode**: Android 内部版本号，必须递增
- 每次发布新版本，两者都需要更新

## 构建配置说明（eas.json）

### Production 配置
```json
{
  "production": {
    "android": {
      "buildType": "apk"
    },
    "channel": "production"
  }
}
```
- 构建类型：APK（而非 AAB）
- 发布渠道：production
- 适合正式发布

### Preview 配置
```json
{
  "preview": {
    "distribution": "internal",
    "android": {
      "buildType": "apk"
    }
  }
}
```
- 内部分发
- 适合测试

## 常见问题

### 1. 构建失败
**解决方案**:
```bash
# 清理缓存
npm cache clean --force
rm -rf node_modules package-lock.json
npm install

# 重新构建
eas build --platform android --profile production --clear-cache
```

### 2. 依赖冲突
**解决方案**:
```bash
# 检查依赖
npm outdated

# 更新依赖
npm update

# 如果有 peer dependency 警告
npm install --legacy-peer-deps
```

### 3. 构建超时
**解决方案**:
- 检查网络连接
- 使用 VPN（如果在国内）
- 稍后重试

### 4. 版本号错误
**错误**: "versionCode needs to be incremented"
**解决方案**:
- 在 app.json 中增加 versionCode
- versionCode 必须大于上一次构建的值

## APK 测试

### 1. 安装 APK
```bash
# 使用 adb 安装（如果设备已连接）
adb install path/to/your-app.apk
```

### 2. 测试清单
- [ ] 应用能正常打开
- [ ] 主要功能正常运行
- [ ] 钱包功能正常
- [ ] C2C 交易功能正常
- [ ] 网络请求正常
- [ ] 权限请求正常（相机、存储等）
- [ ] 更新检测功能正常

## 发布流程

### 1. 准备发布
- 更新版本号
- 测试所有功能
- 准备更新日志

### 2. 构建 APK
```bash
eas build --platform android --profile production
```

### 3. 下载并测试
- 下载构建的 APK
- 在真机上安装测试
- 确认所有功能正常

### 4. 发布
- 上传到应用商店（如需要）
- 或通过内部渠道分发
- 更新版本管理系统中的 APK URL

## 自动化脚本

### 一键打包脚本（build.sh）
```bash
#!/bin/bash

echo "开始构建 LifeChain APK..."

# 1. 清理缓存
echo "清理缓存..."
npx expo start --clear

# 2. 检查依赖
echo "检查依赖..."
npm install

# 3. 构建 APK
echo "构建 APK..."
eas build --platform android --profile production --non-interactive

echo "构建完成！请查看 Expo 构建页面下载 APK。"
```

### 使用方法
```bash
chmod +x build.sh
./build.sh
```

## 注意事项

1. **首次构建**
   - 首次使用 EAS Build 需要注册 Expo 账号
   - 免费账号有构建次数限制
   - 建议使用付费账号用于生产环境

2. **构建时间**
   - 云端构建通常需要 10-20 分钟
   - 本地构建时间取决于电脑性能
   - 首次构建会更慢（需要下载依赖）

3. **APK 大小**
   - 预计 APK 大小：40-60 MB
   - 包含所有依赖和资源
   - 可以通过代码分割优化

4. **更新策略**
   - 支持 OTA 更新（通过 expo-updates）
   - 小更新可以使用 OTA
   - 大更新建议发布新 APK

## 快速命令参考

```bash
# 生产环境构建
eas build --platform android --profile production

# 预览构建
eas build --platform android --profile preview

# 本地构建
eas build --platform android --profile production --local

# 清除缓存重新构建
eas build --platform android --profile production --clear-cache

# 查看构建历史
eas build:list

# 查看构建详情
eas build:view [build-id]
```

## 联系支持

如有问题，请参考：
- Expo 文档: https://docs.expo.dev/build/setup/
- EAS Build 文档: https://docs.expo.dev/build/introduction/
- 问题追踪: https://github.com/expo/expo/issues

---

**最后更新**: 2025-01-20
**版本**: 1.0.12

