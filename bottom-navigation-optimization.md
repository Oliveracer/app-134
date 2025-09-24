# C2C页面底部导航优化完成

## 修改内容

根据您的要求，我已经完成了以下2个修改：

### 1. 时钟图标大小调整 ✅
- **尺寸调整**: 从18x18px改为20x20px，更加清晰
- **保持原有样式**: 颜色和线条粗细不变
- **对齐优化**: 与时间文字更好地对齐

### 2. 底部导航条重构 ✅
- **创建公共组件**: `components/BottomNavigation.tsx`
- **修复激活状态**: 只有C2C是选中状态（深色），其他都是未选中状态（浅色）
- **创建其他页面**: 订单、广告、聊天、我的四个空白页面
- **路由注册**: 在`app/_layout.tsx`中注册所有新页面
- **统一管理**: 所有页面的底部导航都使用同一个组件

## 技术实现

### 时钟图标调整
```jsx
const ClockIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 16 16" fill="none">
    // ... SVG内容保持不变
  </Svg>
);
```

### 底部导航公共组件
```jsx
// components/BottomNavigation.tsx
interface BottomNavigationProps {
  activeTab: 'c2c' | 'orders' | 'ads' | 'chat' | 'profile';
}

export default function BottomNavigation({ activeTab }: BottomNavigationProps) {
  const router = useRouter();

  const handleTabPress = (tab: 'c2c' | 'orders' | 'ads' | 'chat' | 'profile') => {
    switch (tab) {
      case 'c2c':
        router.push('/new-page');
        break;
      case 'orders':
        router.push('/orders');
        break;
      // ... 其他路由
    }
  };

  return (
    <View style={styles.bottomNav}>
      <TouchableOpacity onPress={() => handleTabPress('c2c')}>
        <C2CIcon selected={activeTab === 'c2c'} />
        <ThemedText style={[styles.navLabel, activeTab === 'c2c' && styles.navLabelActive]}>
          C2C
        </ThemedText>
      </TouchableOpacity>
      // ... 其他导航项
    </View>
  );
}
```

### 页面使用方式
```jsx
// C2C页面
<BottomNavigation activeTab="c2c" />

// 订单页面
<BottomNavigation activeTab="orders" />

// 广告页面
<BottomNavigation activeTab="ads" />

// 聊天页面
<BottomNavigation activeTab="chat" />

// 我的页面
<BottomNavigation activeTab="profile" />
```

### 路由注册
```jsx
// app/_layout.tsx
<Stack.Screen name="new-page" options={{ headerShown: false }} />
<Stack.Screen name="orders" options={{ headerShown: false }} />
<Stack.Screen name="ads" options={{ headerShown: false }} />
<Stack.Screen name="chat" options={{ headerShown: false }} />
<Stack.Screen name="profile" options={{ headerShown: false }} />
```

## 激活状态逻辑

### 正确的激活状态
- **C2C页面**: `activeTab="c2c"` → C2C图标深色，其他浅色
- **订单页面**: `activeTab="orders"` → 订单图标深色，其他浅色
- **广告页面**: `activeTab="ads"` → 广告图标深色，其他浅色
- **聊天页面**: `activeTab="chat"` → 聊天图标深色，其他浅色
- **我的页面**: `activeTab="profile"` → 我的图标深色，其他浅色

### 图标状态
- **选中状态**: 深色图标 + 深色文字
- **未选中状态**: 浅色图标 + 浅色文字

## 测试方法

### 1. 启动应用
```bash
npx expo start
```

### 2. 测试导航
- 点击首页"去充值"按钮进入C2C页面
- 检查底部导航：只有C2C是深色选中状态
- 点击其他导航项，跳转到对应页面
- 检查每个页面的底部导航激活状态

### 3. 验证修改
- [ ] 时钟图标为20x20px，与时间文字对齐
- [ ] C2C页面底部导航只有C2C是选中状态
- [ ] 其他页面底部导航只有对应项是选中状态
- [ ] 所有页面都能正常跳转
- [ ] 底部导航样式统一

## 最终效果

现在底部导航系统完全符合您的要求：
- **时钟图标**: 20x20px，更加清晰
- **公共组件**: 所有页面使用统一的底部导航组件
- **激活状态**: 每个页面只有对应的导航项是选中状态
- **页面完整**: 五个页面都已创建并可以正常跳转
- **状态正确**: C2C页面只有C2C是深色选中状态

所有修改都已完成，底部导航的激活状态逻辑现在完全正确！
