# Android动画优化指南

## 概述
为了在Android设备上提供流畅的用户体验，我们实现了一套专门的动画系统，替代iOS的弹性动画效果。

## 核心动画工具 (`utils/androidAnimations.ts`)

### 1. 淡入动画 (Fade In)
```typescript
const { fadeAnim, scaleAnim } = useAndroidFadeIn(delay);
```
- 用于页面加载和元素出现
- 结合透明度和缩放效果
- 遵循Material Design规范

### 2. 列表动画 (List Animation)
```typescript
const { translateY, opacity } = useAndroidListAnimation(index);
```
- 交错动画效果
- 每个列表项延迟50ms
- 从下往上滑入

### 3. 展开/收起动画 (Expand/Collapse)
```typescript
const { heightAnim, rotation } = useAndroidExpandAnimation(expanded);
```
- 平滑的高度变化
- 箭头旋转指示

### 4. 按压动画 (Press Animation)
```typescript
const { scaleAnim, elevationAnim, onPressIn, onPressOut } = useAndroidPressAnimation();
```
- 轻微缩放效果
- elevation变化增强立体感

### 5. 刷新动画 (Refresh Animation)
```typescript
const { spin } = useAndroidRefreshAnimation(refreshing);
```
- 旋转动画
- 渐变色效果

## 组件增强

### 1. CustomButton
- **涟漪效果**: 使用`TouchableNativeFeedback.Ripple`
- **按压反馈**: 缩放和elevation变化
- **材料设计**: 遵循Android设计规范

### 2. RefreshControl
- **渐变色**: 三色渐变效果
- **进度背景**: 浅色背景增强可见性
- **偏移调整**: 适配不同屏幕

### 3. 列表项动画
- **交错进入**: 依次显示列表项
- **平滑过渡**: 使用标准缓动函数
- **性能优化**: 使用原生驱动

## 动画时长和缓动

### 时长标准
- **短**: 150ms (快速反馈)
- **中**: 250ms (标准过渡)
- **长**: 350ms (复杂动画)

### 缓动函数
- **标准**: `cubic-bezier(0.4, 0.0, 0.2, 1)`
- **减速**: `cubic-bezier(0.0, 0.0, 0.2, 1)`
- **加速**: `cubic-bezier(0.4, 0.0, 1, 1)`

## 使用示例

### 按钮涟漪效果
```jsx
<CustomButton
  title="点击我"
  onPress={handlePress}
  variant="primary"
/>
```

### 列表动画
```jsx
<AndroidAnimatedListItem index={index}>
  <Card>{/* 内容 */}</Card>
</AndroidAnimatedListItem>
```

### 刷新控件
```jsx
<RefreshControl
  refreshing={refreshing}
  onRefresh={onRefresh}
  colors={['#8b5cf6', '#9b6cf6', '#ab7cf6']}
/>
```

## 性能注意事项

1. **使用原生驱动**: 尽可能使用`useNativeDriver: true`
2. **避免过度动画**: 保持简洁，避免干扰用户
3. **测试不同设备**: 在低端设备上测试性能
4. **条件渲染**: 仅在Android平台应用特定动画

## 与iOS的差异

| 功能 | iOS | Android |
|------|-----|---------|
| 滚动 | 弹性效果 | 边缘光晕 |
| 按钮 | 透明度变化 | 涟漪效果 |
| 列表 | 同时出现 | 交错动画 |
| 刷新 | 文字提示 | 渐变圆圈 |
| 过渡 | 弹性曲线 | 标准缓动 |