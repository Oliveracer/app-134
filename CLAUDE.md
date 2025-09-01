# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

Life App - 基于 Expo React Native 的区块链应用，集成钱包管理、区块链浏览器、地址排行榜和社交平台四大功能模块。

## 技术栈

- **Expo SDK 53.0.20** + **React Native 0.79.5** + **React 19.0.0**
- **TypeScript 5.8.3** - 类型安全
- **Expo Router 5.1.4** - 基于文件系统的路由
- **React Native Elements 3.4.3** + 自定义组件
- **React Native Reanimated 3.17.4** - 高性能动画
- **Expo Linear Gradient 14.1.5** - 渐变效果

## 常用开发命令

```bash
# 开发
npm start              # 启动开发服务器
npm run ios           # iOS 模拟器 (expo run:ios)
npm run android       # Android 模拟器 (expo run:android)
npm run web           # Web 浏览器 (expo start --web)
npm run reset-project # 重置项目模板

# 代码质量
npm run lint          # ESLint 检查 (expo lint)

# 构建与部署
npx eas build --platform android --profile production  # EAS云构建Android APK
npx eas build --platform ios --profile production     # EAS云构建iOS (需Apple Developer账号)
npx eas build --platform android --profile preview    # 预览版APK构建
npx expo export --platform web                        # 导出Web版本到 dist/ 目录
```

## 核心架构

### 路由结构
```
app/
├── _layout.tsx          # 根布局
├── (tabs)/              # 主标签页组
│   ├── _layout.tsx      # 标签页布局
│   ├── index.tsx        # 首页 - Life钱包
│   ├── browser.tsx      # 区块链浏览器
│   ├── ranking.tsx      # 地址排行榜
│   ├── social.tsx       # Life Chat社交入口
│   ├── data.tsx         # 数据分析
│   └── nft.tsx          # NFT管理
├── (socialtabs)/        # 社交模块子路由
│   ├── components/      # 社交组件
│   ├── pages/          # 社交页面
│   ├── store/          # Zustand状态管理
│   └── utils/          # 社交工具函数
├── accounts.tsx         # 账户管理
├── create-account.tsx   # 创建账户
└── +not-found.tsx       # 404页面
```

### 核心组件库
- **ThemedText/ThemedView** - 主题感知基础组件 (`components/`)
- **CustomButton** - iOS兼容的自定义按钮组件 (`components/CustomButton.tsx`)
- **LoadingSpinner** - 多样式加载指示器 (`components/LoadingSpinner.tsx`)
- **HapticTab** - 触觉反馈标签 (`components/HapticTab.tsx`)
- **TransactionHistory** - 交易历史组件 (`components/TransactionHistory.tsx`)
- **AccountsModal/CreateAccountModal** - 钱包管理模态框
- **Android优化组件** - 针对Android性能优化的动画组件

### 主题系统
- **主题色**：LIFE深紫色 (#8b5cf6)
- **配置位置**：`constants/Colors.ts`
- **主题钩子**：`useColorScheme()` - 检测暗黑/明亮模式
- **主题组件**：ThemedText, ThemedView 自动适配明暗主题
- **品牌元素**：Logo、Splash屏幕统一使用 #8b5cf6 背景色

### 网络API

**Life MainNet API**
- 基础URL: `https://life-mainnet.com/api/v1/`
- 主要端点：
  - `/addresses/ranking` - 地址排行
  - `/transactions` - 交易列表
  - `/network/stats` - 网络统计

**Life Chat 社交API**
- 基础URL: `https://lifechat.life/api/`
- 用户系统：`/user/*` - 注册、登录、搜索、好友管理
- 聊天系统：`/chat/*` - 群聊、私聊创建和管理
- 消息系统：`/message/*` - 消息发送、接收、历史
- 朋友圈：`/moment/*` - 动态发布、点赞、评论

**区块链RPC配置** (`constants/rpc.ts`)
- **LIFE Network**: `https:/life-mainnet.com` (Chain ID: 2025)
- **Ethereum**: Ankr RPC endpoint with API key
- **BSC**: Ankr RPC endpoint with API key
- 每个链包含：Chain ID、符号、精度、浏览器链接、USDT合约地址
- **USDT合约地址**: 每个链都有对应的USDT代币合约配置

### 工具函数库
- **区块链交互** (`utils/blockchain.ts`)
  - 余额查询（原生币/ERC20代币）
  - 交易构建和发送
  - Gas费计算和优化
  - 多链RPC调用
- **钱包工具** (`utils/walletUtils.ts`, `utils/mnemonic.ts`)
  - 助记词生成和验证
  - 私钥管理和导入/导出
  - HD钱包派生
- **格式化工具** (`utils/format.ts`)
  - 地址截断显示
  - 数字千分位格式化
  - 时间格式化
- **UI工具**
  - `utils/toast.ts` - Toast通知封装
  - `utils/androidAnimations.ts` - Android动画优化
  - `utils/platformStyles.ts` - 平台特定样式

## 开发配置

### TypeScript配置 (`tsconfig.json`)
- **严格模式**: strict: true
- **路径别名**: "@/*" 映射到项目根目录
- **ESNext模块**: 使用bundler模块解析
- **JSX**: react-jsx运行时

### ESLint配置 (`eslint.config.js`)
- **Expo配置**: 基于eslint-config-expo
- **忽略目录**: dist/目录
- **扁平配置**: 使用ESLint 9.x扁平配置格式

### Metro配置 (`metro.config.js`)
- **SVG支持**: 集成react-native-svg-transformer
- **文件解析**: SVG文件作为源文件而非资源文件处理

## 开发注意事项

### iOS兼容性
- 使用 `CustomButton` 替代 React Native Elements 的 Button
- WebView 需要动态导入处理平台差异

### 性能优化
- 使用 `useCallback` 避免不必要的重渲染
- 长列表使用 `FlatList` 的优化属性
- 图片使用 `expo-image` 组件

### 状态管理架构
- **React Hooks** - 组件内部状态 (useState, useEffect, useCallback)
- **Zustand Store** - 全局状态管理 (`app/(socialtabs)/store/index.ts`)
  - 用户认证状态 (user, token, isAuthenticated)
  - 聊天数据 (chatList, messages, contacts)
  - 社交数据 (moments, notifications)
  - 异步操作 (API调用, 数据同步)
- **WalletContext** - 钱包状态上下文 (`contexts/WalletContext.tsx`)
- **AsyncStorage** - 本地数据持久化
- **状态同步** - Zustand persist中间件自动同步

### 错误处理和用户体验
- **网络请求** - 所有API调用使用try-catch包装
- **错误提示** - Toast消息显示用户友好的错误信息
- **加载状态** - LoadingSpinner组件统一管理加载指示器
- **Android优化** - 使用专门的Android动画组件提升性能
- **触觉反馈** - HapticTab提供触觉响应
- **空状态处理** - 为空数据列表提供友好的占位界面

## 构建部署

### EAS Build 配置

**Android构建**
```bash
# 开发版 (Internal Distribution)
npx eas build --platform android --profile development

# 预览版 APK
npx eas build --platform android --profile preview  

# 生产版 APK
npx eas build --platform android --profile production
```

**iOS构建** (需要Apple Developer账号)
```bash
# 生产版
npx eas build --platform ios --profile production

# 测试版 (Internal)
npx eas build --platform ios --profile test-ios

# 模拟器版
npx eas build --platform ios --profile test-ios-simulator
```

**Web部署**
```bash
npx expo export --platform web
# 输出到 dist/ 目录，支持静态服务器部署
```

**构建配置** (`eas.json`)
- development: 开发客户端，内部分发
- preview: 预览版APK，用于测试
- production: 生产版，可上架应用商店

## 开发工作流

### 常用开发任务
1. **启动开发**: `npm start` → 选择平台
2. **代码质量检查**: `npm run lint` (修复前必须通过)
3. **构建测试**: `npx eas build --platform android --profile preview`
4. **重置项目**: `npm run reset-project` (清理模板代码)

### 调试和测试
- **React DevTools**: 在Web版本中可用
- **Flipper**: React Native调试工具
- **Metro Bundler**: 热重载和错误提示
- **EAS构建日志**: 通过EAS CLI查看构建状态

### 状态管理调试
- Zustand store状态可在React DevTools中查看
- 控制台日志记录所有API调用和错误
- AsyncStorage数据在开发工具中可查看

## 项目架构特点

1. **多模块设计** - 钱包、浏览器、排行榜、社交四大独立模块
2. **路由分层** - (tabs)主导航 + (socialtabs)社交子导航
3. **状态分离** - Zustand管理社交数据，Context管理钱包数据
4. **跨平台优化** - 专门的Android性能优化组件
5. **统一设计语言** - LIFE紫色主题 + 暗黑模式支持
6. **完整API集成** - 区块链RPC + Life Chat社交后端
7. **现代技术栈** - React 19 + TypeScript 5.8 + Expo Router 5.1