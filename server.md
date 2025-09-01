# LifeChat 后端接口文档

## 🔐 用户认证接口

### 1. 获取签名nonce
**接口地址：** `GET /api/user/auth/nonce`  
**功能描述：** 获取待签名的消息内容，包含随机nonce和时间戳  
**请求参数：**
- `address` (string, required): 钱包地址

**响应示例：**
```json
{
  "message": "登录LIFE，时间：2025-01-22T10:00:00.000Z，nonce：abc123def456",
  "nonce": "abc123def456"
}
```

### 2. 签名验证登录
**接口地址：** `POST /api/user/auth/login`  
**功能描述：** 验证用户签名并完成登录  
**请求参数：**
```json
{
  "address": "0x1234...",
  "message": "登录LIFE，时间：2025-01-22T10:00:000Z，nonce：abc123def456",
  "signature": "0xabcd..."
}
```

**响应示例：**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "address": "0x1234...",
    "nickname": "链上用户",
    "avatar": "https://...",
    "phone": "11112345678"
  }
}
```

### 3. URL直接登录（新格式）
**接口地址：** `POST /api/user/auth/url-direct-login`  
**功能描述：** 通过URL参数直接验证签名并登录，支持message参数验证  
**请求参数：**
```json
{
  "address": "0x1234...",
  "signature": "0xabcd...",
  "message": "Welcome-to-LifeChat-time-1754905372-address-0x1234..."
}
```

**message格式要求：**
- 格式：`Welcome-to-LifeChat-time-{timestamp}-address-{address}`
- 时间戳：Unix时间戳（秒）
- 地址：以太坊地址
- 时间限制：5分钟内有效

**验证逻辑：**
1. 签名未被使用过
2. 签名能正确验证message
3. message中的地址与参数地址匹配
4. 时间戳在5分钟内

**响应示例：**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "address": "0x1234...",
    "nickname": "链上用户",
    "phone": "11112345678"
  }
}
```

### 4. URL直接登录（旧格式）
**接口地址：** `POST /api/user/auth/url-login`  
**功能描述：** 通过URL参数直接验证签名并登录（兼容旧版本）  
**请求参数：**
```json
{
  "address": "0x1234...",
  "signature": "0xabcd..."
}
```

**注意：** 此接口需要预先存在签名记录，建议使用新的 `url-direct-login` 接口

### 5. 钱包JWT登录
**接口地址：** `POST /api/user/wallet-login`  
**功能描述：** 使用钱包JWT token登录  
**请求参数：**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**请求头：**
- `Authorization: Bearer {token}` 或 `?token={token}`

**响应示例：**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "address": "0x1234...",
    "nickname": "新用户",
    "avatar": "https://...",
    "phone": "11112345678"
  }
}
```

### 6. 获取用户信息
**接口地址：** `GET /api/user/me`  
**功能描述：** 获取当前登录用户信息  
**请求头：**
- `Authorization: Bearer {token}`

**响应示例：**
```json
{
  "id": 1,
  "address": "0x1234...",
  "nickname": "链上用户",
  "avatar": "https://...",
  "phone": "11112345678",
  "username": "user123"
}
```

## 👥 用户管理接口

### 7. 用户注册
**接口地址：** `POST /api/user/register`  
**功能描述：** 注册新用户  
**请求参数：**
```json
{
  "address": "0x1234...",
  "password": "password123",
  "nickname": "用户昵称",
  "phone": "13800138000"
}
```

**注意：** 密码会在后端进行SHA256哈希处理

### 8. 用户登录
**接口地址：** `POST /api/user/login`  
**功能描述：** 使用地址和密码登录  
**请求参数：**
```json
{
  "address": "0x1234...",
  "password": "password123"
}
```

**注意：** 
- 密码会在后端进行SHA256哈希处理
- 如果用户不存在，会自动注册新用户

## 💬 聊天相关接口

### 9. 获取聊天列表
**接口地址：** `GET /api/chat/list`  
**功能描述：** 获取用户的聊天列表  
**请求头：**
- `Authorization: Bearer {token}`

### 10. 获取聊天记录
**接口地址：** `GET /api/chat/:chatId/messages`  
**功能描述：** 获取指定聊天的消息记录  
**请求头：**
- `Authorization: Bearer {token}`

## 📱 朋友圈相关接口

### 11. 发布朋友圈
**接口地址：** `POST /api/moment/create`  
**功能描述：** 发布新的朋友圈内容  
**请求头：**
- `Authorization: Bearer {token}`

**请求参数：**
```json
{
  "content": "朋友圈内容",
  "images": ["url1", "url2"]
}
```

### 12. 获取朋友圈列表
**接口地址：** `GET /api/moment/list`  
**功能描述：** 获取朋友圈列表  
**请求头：**
- `Authorization: Bearer {token}`

## 🔔 通知相关接口

### 13. 获取通知列表
**接口地址：** `GET /api/notification/list`  
**功能描述：** 获取用户的通知列表  
**请求头：**
- `Authorization: Bearer {token}`

## 📁 文件上传接口

### 14. 上传文件
**接口地址：** `POST /api/upload`  
**功能描述：** 上传图片或文件  
**请求头：**
- `Authorization: Bearer {token}`

**请求参数：**
- `file`: 文件对象（multipart/form-data）

## 🗄️ 数据库表结构

### signature_log 表
用于记录签名验证日志，防止重放攻击：
```sql
CREATE TABLE `signature_log` (
  `id` int NOT NULL AUTO_INCREMENT,
  `address` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `signature` varchar(255) NOT NULL,
  `purpose` varchar(32) NOT NULL DEFAULT 'login',
  `used` tinyint(1) NOT NULL DEFAULT 0,
  `ip` varchar(45) NOT NULL DEFAULT '',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_address`(`address`)
);
```

### user 表
用户信息表：
```sql
CREATE TABLE `user` (
  `id` int NOT NULL AUTO_INCREMENT,
  `address` varchar(255) NOT NULL,
  `nickname` varchar(255) DEFAULT NULL,
  `avatar` text,
  `phone` varchar(20) DEFAULT NULL,
  `username` varchar(255) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `create_time` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `address` (`address`)
);
```

## 🔒 安全说明

1. **JWT Token**: 有效期为7天
2. **签名验证**: 使用ethers.js验证以太坊签名
3. **防重放攻击**: 通过signature_log表记录已使用的签名
4. **时间限制**: URL登录的message时间戳限制在5分钟内
5. **地址验证**: 验证签名恢复的地址与参数地址是否匹配
6. **密码安全**: 所有密码都使用SHA256哈希处理
7. **钱包JWT**: 支持base64编码的钱包JWT token验证

## 🚀 新增功能

### URL直接登录优化
- 支持message参数验证
- 自动时间戳验证（5分钟有效期）
- 地址一致性验证
- 自动用户注册

### 密码安全增强
- 所有密码都进行SHA256哈希
- 支持密码验证功能
- 为URL登录用户生成随机密码

### 钱包JWT支持
- 支持base64编码的JWT token
- 自动用户创建
- 兼容现有登录流程

## 🌐 部署说明

1. **环境要求**: Node.js 16+
2. **依赖安装**: `npm install`
3. **数据库配置**: 修改`config.js`中的数据库连接信息
4. **启动服务**: `npm start`
5. **端口配置**: 默认3000端口

## 📋 错误码说明

- `400`: 请求参数错误
- `401`: 未授权（token无效）
- `403`: 禁止访问
- `404`: 资源不存在
- `500`: 服务器内部错误

## 💻 前端集成

前端通过以下方式调用接口：
1. **URL登录**: 检测URL参数中的address、sign、msg
2. **自动填充**: 将URL中的地址自动填充到登录页面
3. **状态管理**: 使用Zustand管理用户状态
4. **路由保护**: 根据登录状态保护路由访问
5. **密码处理**: 前端发送明文密码，后端负责哈希处理

## 🔧 开发注意事项

1. **密码哈希**: 所有密码相关操作都使用 `hashPassword()` 函数
2. **签名验证**: 使用 `ethers.verifyMessage()` 验证以太坊签名
3. **时间验证**: URL登录的时间戳验证使用Unix时间戳（秒）
4. **错误处理**: 所有接口都有完整的错误处理和日志记录
5. **数据库事务**: 关键操作使用数据库事务确保数据一致性