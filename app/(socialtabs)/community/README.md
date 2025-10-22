# 社区前端模块

## 📝 概述

本模块是基于`E:\Work\lifeappcode(1)\社区前端`文件夹中的设计稿和代码重构的全新社区功能，替换了原有的社区页面实现。

## 🎨 设计参考

设计稿位置：`E:\Work\lifeappcode(1)\社区前端\7bdd2ffa-64d7-4bc6-89fc-e29ab85e6da7.png`

设计风格：类Twitter/X的社交信息流

## 📦 组件结构

```
app/(socialtabs)/community/
├── HomePage.tsx              # 社区首页 - 信息流
├── CreatePostPage.tsx        # 发帖页面
├── PostDetailPage.tsx        # 帖子详情页
├── ProfilePage.tsx           # 个人主页
├── EditProfilePage.tsx       # 编辑资料页
├── CommunityContainer.tsx    # 容器组件 - 管理页面导航
├── index.tsx                 # 组件导出
└── README.md                 # 本文档
```

## 🔄 替换记录

### 替换内容

1. **原代码位置**: `app/(tabs)/social.tsx` 中的 `renderCommunityContent` 函数
2. **替换前**: 使用 `DiscoverPage` 组件
3. **替换后**: 使用 `CommunityContainer` 组件

### 修改的文件

- `app/(tabs)/social.tsx` (已备份为 `social.tsx.backup`)
  - 添加导入: `import CommunityContainer from '@/app/(socialtabs)/community/CommunityContainer';`
  - 修改函数: `renderCommunityContent()` 现在返回 `<CommunityContainer />`

## ✨ 功能特性

### 1. HomePage (首页)
- ✅ 双Tab切换：发现/关注
- ✅ 帖子卡片展示
- ✅ 互动数据显示（评论、点赞、转发、收藏）
- ✅ 下拉刷新
- ✅ 右下角浮动按钮组（直播、会议、发帖）

### 2. CreatePostPage (发帖)
- ✅ 文本输入
- ✅ 多图片上传（最多3张）
- ✅ 视频上传
- ✅ 图片/视频预览
- ✅ 发布验证

### 3. PostDetailPage (帖子详情)
- ✅ 帖子完整展示
- ✅ 关注/已关注状态
- ✅ 评论列表
- ✅ 评论排序（热门/最新）
- ✅ 评论回复展开
- ✅ 底部评论输入框

### 4. ProfilePage (个人主页)
- ✅ 封面图和头像
- ✅ 用户统计数据（关注/粉丝/点赞）
- ✅ 三Tab切换（帖子/回复/喜欢）
- ✅ 帖子列表
- ✅ 编辑/关注按钮

### 5. EditProfilePage (编辑资料)
- ✅ 头像上传
- ✅ 封面图上传
- ✅ 昵称编辑
- ✅ 简介编辑
- ✅ 保存验证

## 🎯 使用方式

### 在social.tsx中集成

```typescript
import CommunityContainer from '@/app/(socialtabs)/community/CommunityContainer';

const renderCommunityContent = () => (
  <CommunityContainer />
);
```

### 独立使用

```typescript
import { HomePage, CreatePostPage, PostDetailPage, ProfilePage, EditProfilePage } from '@/app/(socialtabs)/community';

// 使用单个组件
<HomePage
  onPostPress={(post) => console.log(post)}
  onCreatePost={() => console.log('创建帖子')}
  onUserPress={(userId) => console.log(userId)}
/>
```

## 🔧 技术实现

### 导航管理
- 使用Modal实现页面切换动画
- iOS使用pageSheet样式，Android使用fullScreen

### 状态管理
- 本地useState管理页面状态
- 未来可集成Zustand store

### 样式规范
- 主题色：`#8b5cf6` (LIFE紫色)
- 文字主色：`#0A130F`
- 文字次色：`#7A8080`
- 分割线：`#E9E9E9`
- 背景色：`#FFFFFF`

### 图片处理
- 使用`expo-image-picker`选择图片/视频
- 支持多选和裁剪
- 图片预览功能

## 📋 待办事项

- [ ] 集成Life Chat API
- [ ] 实现真实数据加载
- [ ] 添加无限滚动加载
- [ ] 实现点赞/评论/转发功能
- [ ] 添加图片/视频上传到服务器
- [ ] 实现推送通知
- [ ] 添加搜索功能
- [ ] 实现话题标签

## 🐛 已知问题

1. ESLint警告：
   - `CommunityContainer.tsx`: 未使用的styles变量
   - `CreatePostPage.tsx`: error变量未使用
   - `EditProfilePage.tsx`: error变量未使用
   - `HomePage.tsx`: setPosts未使用
   - `ProfilePage.tsx`: setPosts未使用

2. 功能限制：
   - 当前使用模拟数据
   - 图片/视频只存储在本地
   - 未实现服务器同步

## 📚 参考资料

- 原设计文件：`E:\Work\lifeappcode(1)\社区前端\`
- 项目文档：`CLAUDE.md`
- Expo文档：https://docs.expo.dev/

## 👥 维护说明

### 保留的原有功能
- DiscoverPage组件仍然保留在`app/(socialtabs)/pages/DiscoverPage.tsx`
- 原有的社交Tab（聊天、通讯录、我）功能不受影响

### 回滚方法
如需回滚到原有实现：
```bash
cp app/(tabs)/social.tsx.backup app/(tabs)/social.tsx
```

---

**最后更新**: 2025-10-21
**版本**: 1.0.0
**作者**: Claude Code
