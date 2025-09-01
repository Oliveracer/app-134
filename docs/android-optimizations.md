# Android平台优化总结

## 主要优化内容

### 1. 底部导航栏适配
- 使用 `useSafeAreaInsets` 获取系统导航栏高度
- 动态调整TabBar高度：`height: 56 + insets.bottom`
- 调整内边距以避免内容被遮挡

### 2. 字体优化
- **字体大小**：Android比iOS小1-2px
  - iOS标题：18px → Android：16px
  - iOS正文：16px → Android：14px
  - iOS小字：12px → Android：11px
- **字体粗细**：Android使用更细的字重
  - iOS：'bold'/'600' → Android：'600'/'500'
- **等宽字体**：
  - iOS：'Courier' → Android：'monospace'

### 3. 阴影效果
- iOS使用shadow属性，Android使用elevation
- 创建了平台特定的样式：
```javascript
Platform.select({
  ios: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  android: {
    elevation: 3,
  },
})
```

### 4. 滚动体验
- iOS保持弹性滚动
- Android禁用弹性效果，使用原生滚动
- RefreshControl在Android上隐藏文本提示

### 5. 输入框优化
- Android上增加高度和垂直居中
- 添加 `textAlignVertical: 'center'`
- 调整内边距适应不同的行高

### 6. 工具函数
创建了 `utils/platformStyles.ts` 提供统一的平台适配方法：
- `getFontSize()` - 获取平台特定字体大小
- `getTextStyle()` - 获取完整的文本样式
- `getCardStyle()` - 获取卡片阴影样式
- `getMonospaceFont()` - 获取等宽字体
- `getScrollViewProps()` - 获取滚动视图属性

## 已优化页面
1. ✅ 首页 (index.tsx)
2. ✅ 排行榜 (ranking.tsx)
3. ✅ 浏览器 (browser.tsx)
4. ✅ NFT页面 (nft.tsx)
5. ✅ 底部导航栏 (_layout.tsx)

## 注意事项
- 所有修改都使用 `Platform.select()` 确保不影响iOS
- 测试时需要在真实Android设备或模拟器上验证
- 不同Android版本可能有细微差异，需要兼容性测试