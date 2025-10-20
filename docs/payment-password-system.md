# 支付密码系统使用说明

## 概述

支付密码系统是一个集中式的安全验证机制，用于保护用户的转账操作。新用户首次使用转账功能时需要设置支付密码，后续所有转账操作都需要验证这个密码。

## 系统架构

### 1. 核心文件

- **`contexts/PaymentPasswordContext.tsx`** - 支付密码上下文，包含所有核心逻辑
- **`components/PaymentPasswordModal.tsx`** - 密码设置/修改弹窗
- **`components/PaymentPasswordVerifyModal.tsx`** - 密码验证弹窗
- **`components/PaymentPasswordManager.tsx`** - 密码管理界面

### 2. 主要功能

- ✅ 设置支付密码（6位数字）
- ✅ 验证支付密码
- ✅ 修改支付密码
- ✅ 清除支付密码
- ✅ 密码状态管理
- ✅ 安全存储（使用AsyncStorage + 哈希加密）

## 使用方法

### 1. 在组件中使用

```tsx
import { usePaymentPassword } from '@/contexts/PaymentPasswordContext';

function MyComponent() {
  const { 
    isPasswordSet, 
    isPasswordVerified, 
    setPassword, 
    verifyPassword,
    resetPasswordVerification 
  } = usePaymentPassword();

  // 检查是否已设置密码
  if (!isPasswordSet) {
    // 显示设置密码弹窗
  }

  // 检查是否已验证密码
  if (!isPasswordVerified) {
    // 显示验证密码弹窗
  }
}
```

### 2. 转账前的密码验证

```tsx
import PaymentPasswordVerifyModal from '@/components/PaymentPasswordVerifyModal';

function TransferComponent() {
  const [showPasswordVerify, setShowPasswordVerify] = useState(false);
  const { isPasswordVerified } = usePaymentPassword();

  const handleTransfer = () => {
    if (!isPasswordVerified) {
      setShowPasswordVerify(true);
      return;
    }
    
    // 执行转账逻辑
    executeTransfer();
  };

  return (
    <>
      {/* 转账表单 */}
      
      <PaymentPasswordVerifyModal
        visible={showPasswordVerify}
        onClose={() => setShowPasswordVerify(false)}
        onSuccess={executeTransfer}
        title="验证支付密码"
        message="请输入您的支付密码以确认转账"
      />
    </>
  );
}
```

### 3. 设置/修改密码

```tsx
import PaymentPasswordModal from '@/components/PaymentPasswordModal';

function SettingsComponent() {
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const { isPasswordSet } = usePaymentPassword();

  return (
    <>
      <TouchableOpacity onPress={() => setShowPasswordModal(true)}>
        <Text>{isPasswordSet ? '修改支付密码' : '设置支付密码'}</Text>
      </TouchableOpacity>

      <PaymentPasswordModal
        visible={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        mode={isPasswordSet ? 'change' : 'setup'}
        onSuccess={() => {
          // 密码设置/修改成功
          console.log('密码操作成功');
        }}
      />
    </>
  );
}
```

## 安全特性

### 1. 密码要求
- 最小长度：6位
- 类型：数字
- 验证：两次输入必须一致

### 2. 存储安全
- 使用SHA-256哈希算法
- 添加盐值（salt）防止彩虹表攻击
- 存储在AsyncStorage中

### 3. 验证机制
- 最多允许3次错误尝试
- 错误次数过多后锁定
- 验证成功后保持状态直到手动重置

## 状态管理

### 1. 密码状态
- `isPasswordSet`: 是否已设置密码
- `isPasswordVerified`: 当前会话是否已验证密码

### 2. 状态重置
- 应用重启后需要重新验证密码
- 可以手动调用`resetPasswordVerification()`重置验证状态

## 集成到现有代码

### 1. 转账功能集成

在现有的转账逻辑中添加密码验证：

```tsx
const handleTransfer = async () => {
  // 检查支付密码是否已设置
  if (!isPasswordSet) {
    Alert.alert(
      '⚠️ 请先设置支付密码',
      '为了保障您的资金安全，请先设置支付密码',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '设置密码',
          style: 'default',
          onPress: () => setPaymentPasswordSetupModalVisible(true)
        }
      ]
    );
    return;
  }

  // 检查支付密码是否已验证
  if (!isPasswordVerified) {
    setPaymentPasswordVerifyModalVisible(true);
    return;
  }

  // 执行转账逻辑
  executeTransfer();
};
```

### 2. 添加密码管理入口

在设置页面或用户中心添加密码管理入口：

```tsx
import PaymentPasswordManager from '@/components/PaymentPasswordManager';

function SettingsPage() {
  return (
    <View>
      {/* 其他设置项 */}
      
      <PaymentPasswordManager />
    </View>
  );
}
```

## 注意事项

1. **首次使用**: 新用户首次转账时会自动提示设置支付密码
2. **密码遗忘**: 目前没有密码找回功能，只能清除后重新设置
3. **安全建议**: 建议用户使用不常用的6位数字作为支付密码
4. **状态同步**: 密码状态会在应用重启后重置，需要重新验证

## 扩展功能

### 1. 生物识别
可以集成指纹/面容识别作为支付密码的替代方案

### 2. 密码强度
可以增加密码复杂度要求（如包含字母、特殊字符等）

### 3. 自动锁定
可以添加自动锁定功能，一段时间不操作后自动要求重新验证

### 4. 多因素认证
可以结合短信验证码等其他验证方式

## 故障排除

### 1. 密码无法设置
- 检查AsyncStorage权限
- 确认密码长度符合要求
- 检查网络连接状态

### 2. 验证失败
- 确认密码输入正确
- 检查是否超过错误次数限制
- 尝试重启应用

### 3. 状态不同步
- 调用`resetPasswordVerification()`重置状态
- 检查PaymentPasswordProvider是否正确包裹

## 总结

支付密码系统提供了一个安全、易用的资金保护机制。通过集中式的设计，代码维护简单，功能扩展方便。用户可以在任何需要的地方轻松集成密码验证功能，确保转账操作的安全性。
