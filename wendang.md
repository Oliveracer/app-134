# LifeChat 完整接口文档（前端调用版）

## 📋 目录
- [基础信息](#基础信息)
- [用户认证接口](#用户认证接口)
- [用户管理接口](#用户管理接口)
- [聊天相关接口](#聊天相关接口)
- [朋友圈相关接口](#朋友圈相关接口)
- [消息相关接口](#消息相关接口)
- [通知相关接口](#通知相关接口)
- [文件上传接口](#文件上传接口)
- [Socket.IO接口](#socketio接口)
- [前端调用示例](#前端调用示例)
- [错误处理](#错误处理)

## 🌐 基础信息

**基础URL**: `https://lifechat.life/api`  
**API前缀**: `/api`  
**内容类型**: `application/json`  
**认证方式**: JWT Token (Bearer Token)

### 认证头格式
```javascript
headers: {
  'Authorization': 'Bearer your_jwt_token_here',
  'Content-Type': 'application/json'
}
```

---

## 🔐 用户认证接口

### 1. 获取签名nonce
**接口地址**: `GET /api/user/auth/nonce`  
**功能描述**: 获取待签名的消息内容，包含随机nonce和时间戳  
**认证要求**: 无需认证

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| address | string | 是 | 钱包地址 |

**前端调用示例**:
```javascript
// LoginPage.jsx - 连接钱包后获取签名内容
const res = await fetch(`/api/user/auth/nonce?address=${address}`);
const data = await res.json();
const message = data.message || '';
```

**响应示例**:
```json
{
  "message": "登录LIFE，时间：2025-01-22T10:00:00.000Z，nonce：abc123def456",
  "nonce": "abc123def456"
}
```

---

### 2. 签名验证登录
**接口地址**: `POST /api/user/auth/login`  
**功能描述**: 验证用户签名并完成登录  
**认证要求**: 无需认证

**请求参数**:
```json
{
  "address": "0x1234...",
  "message": "登录LIFE，时间：2025-01-22T10:00:00.000Z，nonce：abc123def456",
  "signature": "0xabcd..."
}
```

**前端调用示例**:
```javascript
// LoginPage.jsx - Web3登录
const loginRes = await fetch('/api/user/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ address, message, signature: sig })
});

// LoginPage.jsx - 手动签名登录
const res = await fetch('/api/user/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ address: walletAddress, message: signMessage, signature })
});
```

---

### 3. URL直接登录（新格式）
**接口地址**: `POST /api/user/auth/url-direct-login`  
**功能描述**: 通过URL参数直接验证签名并登录，支持message参数验证  
**认证要求**: 无需认证

**请求参数**:
```json
{
  "address": "0x1234...",
  "signature": "0xabcd...",
  "message": "Welcome-to-LifeChat-time-1754905372-address-0x1234..."
}
```

**前端调用示例**:
```javascript
// App.jsx - URL直接登录
const res = await fetch('/api/user/auth/url-direct-login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    address, 
    signature: sign, 
    message: msg
  })
});
```

---

### 4. 钱包JWT登录
**接口地址**: `POST /api/user/wallet-login`  
**功能描述**: 使用钱包JWT token登录  
**认证要求**: 需要钱包JWT token

**前端调用示例**:
```javascript
// App.jsx - 钱包token登录
const res = await fetch('/api/user/wallet-login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token })
});
```

---

### 5. 普通登录
**接口地址**: `POST /api/user/login`  
**功能描述**: 使用地址和密码登录  
**认证要求**: 无需认证

**请求参数**:
```json
{
  "address": "0x1234...",
  "password": "password123"
}
```

**前端调用示例**:
```javascript
// LoginPage.jsx - 普通登录
const res = await fetch('/api/user/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ address, password })
});
```

---

### 6. 记住我登录
**接口地址**: `POST /api/user/remember-me-login`  
**功能描述**: 使用记住我功能登录  
**认证要求**: 无需认证

**请求参数**:
```json
{
  "address": "0x1234...",
  "password": "password123"
}
```

**前端调用示例**:
```javascript
// LoginPage.jsx - 自动登录
const res = await fetch('/api/user/remember-me-login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    address: rememberMeData.address,
    password: rememberMeData.password
  })
});
```

---

### 7. 获取用户信息
**接口地址**: `GET /api/user/me`  
**功能描述**: 获取当前登录用户信息  
**认证要求**: 需要JWT token

**前端调用示例**:
```javascript
// App.jsx - 检查本地token
const res = await fetch('/api/user/me', {
  headers: { 'Authorization': `Bearer ${token}` }
});

// store/index.js - 获取当前用户信息
const res = await fetch('/api/user/me', {
  headers: { Authorization: `Bearer ${token}` }
});
```

---

## 👥 用户管理接口

### 8. 用户注册
**接口地址**: `POST /api/user/register`  
**功能描述**: 注册新用户  
**认证要求**: 无需认证

**请求参数**:
```json
{
  "address": "0x1234...",
  "password": "password123"
}
```

**前端调用示例**:
```javascript
// RegisterPage.jsx - 用户注册
const res = await fetch('/api/user/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ address, password })
});
```

---

### 9. 更新用户资料
**接口地址**: `POST /api/user/update-profile`  
**功能描述**: 更新用户个人资料  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "nickname": "新昵称",
  "username": "新用户名",
  "avatar": "新头像URL",
  "phone": "新手机号"
}
```

**前端调用示例**:
```javascript
// LoginPage.jsx - 更新登录IP
await fetch('/api/user/update-profile', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${data.token}`
  },
  body: JSON.stringify({
    nickname: data.user.nickname,
    username: data.user.username,
    avatar: data.user.avatar,
    address: data.user.address,
    last_login_ip: ipData.ip
  })
});

// EditProfilePage.jsx - 保存个人信息
const res = await fetch('/api/user/update-profile', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    nickname: formData.nickname,
    username: formData.username,
    avatar: formData.avatar,
    phone: formData.phone
  })
});
```

---

### 10. 获取IP地址
**接口地址**: `GET /api/user/get-ip`  
**功能描述**: 获取用户当前IP地址  
**认证要求**: 无需认证

**前端调用示例**:
```javascript
// LoginPage.jsx - 获取IP地址
const ipRes = await fetch('/api/user/get-ip');
const ipData = await ipRes.json();
```

---

### 11. 获取用户列表
**接口地址**: `GET /api/user/list`  
**功能描述**: 获取所有用户列表（通讯录）  
**认证要求**: 需要JWT token

**前端调用示例**:
```javascript
// store/index.js - 获取通讯录
const res = await fetch('/api/user/list');
const data = await res.json();
```

---

### 12. 获取所有好友
**接口地址**: `GET /api/user/all-friends`  
**功能描述**: 获取所有好友信息（无论是否有聊天记录）  
**认证要求**: 需要JWT token

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| userId | number | 是 | 用户ID |

**前端调用示例**:
```javascript
// store/index.js - 获取所有好友
const res = await fetch(`/api/user/all-friends?userId=${userId}`);
const data = await res.json();
```

---
### 13. 获取好友申请
**接口地址**: `GET /api/user/friend-requests`  
**功能描述**: 获取收到的好友申请  
**认证要求**: 需要JWT token

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| user_id | number | 是 | 用户ID |

**前端调用示例**:
```javascript
// store/index.js - 获取好友申请
const res = await fetch(`/api/user/friend-requests?user_id=${userId}`);
const data = await res.json();
```

---

### 14. 处理好友申请
**接口地址**: `POST /api/user/handle-friend-request`  
**功能描述**: 处理好友申请（同意/拒绝）  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "request_id": 123,
  "action": "accept"  // "accept" 或 "reject"
}
```

**前端调用示例**:
```javascript
// store/index.js - 处理好友申请
const res = await fetch('/api/user/handle-friend-request', { 
  method: 'POST', 
  headers: { 'Content-Type': 'application/json' }, 
  body: JSON.stringify({ request_id: requestId, action }) 
});
```

---

### 15. 删除好友
**接口地址**: `POST /api/user/delete-friend`  
**功能描述**: 删除好友关系  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "user_id": 1,
  "friend_id": 2
}
```

**前端调用示例**:
```javascript
// store/index.js - 删除好友
const res = await fetch('/api/user/delete-friend', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ user_id: userId, friend_id: friendId })
});
```

---

## 💬 聊天相关接口

### 16. 获取聊天列表
**接口地址**: `GET /api/chat/list`  
**功能描述**: 获取用户的聊天列表（私聊，显示对方信息和最新消息）  
**认证要求**: 需要JWT token

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| userId | number | 是 | 用户ID |

**前端调用示例**:
```javascript
// store/index.js - 获取聊天列表
const res = await fetch(`/api/chat/list?userId=${userId}`);
let data = await res.json();
```

---
### 17. 创建群聊
**接口地址**: `POST /api/chat/create-group`  
**功能描述**: 创建新的群聊  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "name": "群聊名称",
  "creator_id": 1,
  "member_ids": [1, 2, 3]
}
```

---

### 18. 修改群名称
**接口地址**: `PATCH /api/chat/:chatId/name`  
**功能描述**: 修改群聊名称  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "name": "新群名称",
  "userId": 1
}
```

---

### 19. 更新群头像
**接口地址**: `POST /api/chat/:chatId/avatar`  
**功能描述**: 更新群聊头像  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "avatar": "新头像URL",
  "userId": 1
}
```

---

### 20. 获取群成员
**接口地址**: `GET /api/chat/:chatId/members`  
**功能描述**: 获取群聊成员列表  
**认证要求**: 需要JWT token

---

### 21. 退出群聊
**接口地址**: `POST /api/chat/group/exit`  
**功能描述**: 退出群聊（仅非群主可用）  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "chat_id": "g123456",
  "user_id": 1
}
```

---

## 📱 朋友圈相关接口

### 22. 获取朋友圈列表
**接口地址**: `GET /api/moment/list`  
**功能描述**: 获取所有动态（带用户、图片、点赞、评论）  
**认证要求**: 无需认证

**前端调用示例**:
```javascript
// store/index.js - 获取朋友圈列表
const res = await fetch('/api/moment/list');
const data = await res.json();
```

---

### 23. 发布朋友圈
**接口地址**: `POST /api/moment/add`  
**功能描述**: 发布新的朋友圈内容  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "user_id": 1,
  "content": "朋友圈内容",
  "images": ["url1", "url2"],
  "time": "2025-01-22 10:00:00"
}
```

**前端调用示例**:
```javascript
// store/index.js - 发布新动态
const res = await fetch('/api/moment/add', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    user_id: currentUser.id,
    content,
    images,
    time: format(new Date(), 'yyyy-MM-dd HH:mm:ss')
  })
});
```

---

### 24. 点赞/取消点赞
**接口地址**: `POST /api/moment/like`  
**功能描述**: 点赞或取消点赞朋友圈  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "moment_id": "moment123",
  "user_id": 1,
  "action": "like"  // "like" 或 "unlike"
}
```

**前端调用示例**:
```javascript
// store/index.js - 点赞/取消点赞
const res = await fetch('/api/moment/like', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    moment_id: momentId,
    user_id: currentUser.id,
    action: hasLiked ? 'unlike' : 'like'
  })
});
```

---

### 25. 评论朋友圈
**接口地址**: `POST /api/moment/comment`  
**功能描述**: 对朋友圈进行评论  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "moment_id": "moment123",
  "user_id": 1,
  "content": "评论内容",
  "time": "2025-01-22 10:05:00"
}
```

**前端调用示例**:
```javascript
// store/index.js - 添加评论
const res = await fetch('/api/moment/comment', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    moment_id: momentId,
    user_id: currentUser.id,
    content: comment,
    time: format(new Date(), 'yyyy-MM-dd HH:mm:ss')
  })
});
```

---

## 📨 消息相关接口

### 26. 获取消息列表
**接口地址**: `GET /api/message/list`  
**功能描述**: 获取某个聊天的消息列表  
**认证要求**: 需要JWT token

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| chatId | string | 是 | 聊天ID |

**前端调用示例**:
```javascript
// store/index.js - 获取消息列表
const res = await fetch(`/api/message/list?chatId=${chatId}`);
const data = await res.json();
```

---

### 27. 添加消息
**接口地址**: `POST /api/message/add`  
**功能描述**: 添加消息（用于测试）  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "chat_id": "chat123",
  "sender_id": 1,
  "text": "消息内容",
  "message_type": "text"
}
```

---

## 🔔 通知相关接口

### 28. 获取通知列表
**接口地址**: `GET /api/notification/list`  
**功能描述**: 获取用户的通知列表  
**认证要求**: 需要JWT token

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| user_id | number | 是 | 用户ID |

**前端调用示例**:
```javascript
// store/index.js - 获取通知列表
const res = await fetch(`/api/notification/list?user_id=${userId}`);
const data = await res.json();
```

---

### 29. 标记通知为已读
**接口地址**: `POST /api/notification/read`  
**功能描述**: 标记单个通知为已读  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "notification_id": 123
}
```

**前端调用示例**:
```javascript
// store/index.js - 标记通知为已读
await fetch('/api/notification/read', { 
  method: 'POST', 
  headers: { 'Content-Type': 'application/json' }, 
  body: JSON.stringify({ notification_id: notificationId }) 
});
```

---

### 30. 标记所有通知为已读
**接口地址**: `POST /api/notification/read-all`  
**功能描述**: 标记所有通知为已读  
**认证要求**: 需要JWT token

**请求参数**:
```json
{
  "user_id": 1
}
```

**前端调用示例**:
```javascript
// store/index.js - 标记所有通知为已读
await fetch('/api/notification/read-all', { 
  method: 'POST', 
  headers: { 'Content-Type': 'application/json' }, 
  body: JSON.stringify({ user_id: userId }) 
});
```

---

## 📁 文件上传接口

### 31. 上传文件
**接口地址**: `POST /api/upload`  
**功能描述**: 上传图片或文件到IPFS  
**认证要求**: 需要JWT token

**请求参数**:
- `file`: 文件对象（multipart/form-data）

**前端调用示例**:
```javascript
// EditProfilePage.jsx - 头像上传
const formData = new FormData();
formData.append('file', file);
const res = await fetch('/api/upload', {
  method: 'POST',
  body: formData
});

// 响应格式
{
  "url": "https://gold-adverse-puma-195.mypinata.cloud/ipfs/Qm..."
}
```

---

## 🔌 Socket.IO接口

### 32. Socket连接
**连接地址**: `ws://localhost:3001`  
**功能描述**: 实时通信和通知推送

**前端调用示例**:
```javascript
// store/index.js - Socket连接
const socket = io(getServerUrl(), {
  transports: ['websocket', 'polling'],
  timeout: 20000,
  forceNew: false
});

// 用户认证
socket.emit('authenticate', userId);

// 加入聊天房间
socket.emit('join', chatId);

// 离开聊天房间
socket.emit('leave', chatId);

// 发送消息
socket.emit('chat message', {
  chatId,
  message: {
    id: `m${Date.now()}`,
    text: messageText,
    time: format(new Date(), 'yyyy-MM-dd HH:mm:ss'),
    sender: currentUser,
    messageType: 'text'
  }
});

// 监听通知
socket.on('notification', (notification) => {
  console.log('收到新通知:', notification);
});

// 监听聊天消息
socket.on('chat message', (message) => {
  console.log('收到新消息:', message);
});
```

---

## 💻 前端调用示例

### 完整的登录流程示例

```javascript
// 1. 连接MetaMask钱包
const connectWallet = async () => {
  if (typeof window.ethereum !== 'undefined') {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send('eth_requestAccounts', []);
      const address = accounts[0];
      return address;
    } catch (error) {
      console.error('连接钱包失败:', error);
    }
  }
};

// 2. 获取签名nonce
const getNonce = async (address) => {
  try {
    const response = await fetch(`/api/user/auth/nonce?address=${address}`);
    const data = await response.json();
    return data.message;
  } catch (error) {
    console.error('获取nonce失败:', error);
  }
};

// 3. 用户签名
const signMessage = async (address, message) => {
  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    const signature = await signer.signMessage(message);
    return signature;
  } catch (error) {
    console.error('签名失败:', error);
  }
};

// 4. 验证签名登录
const loginWithSignature = async (address, message, signature) => {
  try {
    const response = await fetch('/api/user/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address, message, signature })
    });
    
    const data = await response.json();
    
    if (data.token) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      return data;
    }
  } catch (error) {
    console.error('登录失败:', error);
  }
};

// 5. 完整的Web3登录流程
const web3Login = async () => {
  const address = await connectWallet();
  if (!address) return;
  
  const message = await getNonce(address);
  if (!message) return;
  
  const signature = await signMessage(address, message);
  if (!signature) return;
  
  const result = await loginWithSignature(address, message, signature);
  if (result) {
    console.log('登录成功:', result);
    window.location.href = '/me';
  }
};
```

### URL直接登录示例

```javascript
// 检测URL参数并自动登录
const handleUrlLogin = async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const address = urlParams.get('address');
  const sign = urlParams.get('sign');
  const msg = urlParams.get('msg');
  
  if (address && sign && msg) {
    try {
      const response = await fetch('/api/user/auth/url-direct-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address,
          signature: sign,
          message: msg
        })
      });
      
      const data = await response.json();
      
      if (data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        window.location.href = '/me';
      }
    } catch (error) {
      console.error('URL登录失败:', error);
    }
  }
};

// 页面加载时自动检测
document.addEventListener('DOMContentLoaded', handleUrlLogin);
```

### 带认证的API调用示例

```javascript
// 获取用户信息
const getUserInfo = async () => {
  const token = localStorage.getItem('token');
  if (!token) {
    console.error('未找到token');
    return;
  }
  
  try {
    const response = await fetch('/api/user/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    console.log('用户信息:', data);
    return data;
  } catch (error) {
    console.error('获取用户信息失败:', error);
  }
};

// 获取聊天列表
const getChatList = async (userId) => {
  const token = localStorage.getItem('token');
  if (!token) return;
  
  try {
    const response = await fetch(`/api/chat/list?userId=${userId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    console.log('聊天列表:', data);
    return data;
  } catch (error) {
    console.error('获取聊天列表失败:', error);
  }
};
```

---

## ❌ 错误处理

### 常见错误码

| 状态码 | 说明 | 处理方式 |
|--------|------|----------|
| 200 | 请求成功 | 正常处理响应数据 |
| 400 | 请求参数错误 | 检查请求参数格式和必填项 |
| 401 | 未授权 | 检查token是否有效，重新登录 |
| 403 | 禁止访问 | 检查用户权限 |
| 404 | 资源不存在 | 检查请求的资源ID是否正确 |
| 500 | 服务器内部错误 | 联系后端开发人员 |

### 错误响应格式

```json
{
  "error": "错误描述信息"
}
```

### 前端错误处理示例

```javascript
const handleApiCall = async (url, options) => {
  try {
    const response = await fetch(url, options);
    
    if (!response.ok) {
      const errorData = await response.json();
      
      switch (response.status) {
        case 400:
          console.error('参数错误:', errorData.error);
          break;
        case 401:
          console.error('未授权:', errorData.error);
          localStorage.removeItem('token');
          window.location.href = '/login';
          break;
        case 403:
          console.error('禁止访问:', errorData.error);
          break;
        case 404:
          console.error('资源不存在:', errorData.error);
          break;
        case 500:
          console.error('服务器错误:', errorData.error);
          break;
        default:
          console.error('未知错误:', errorData.error);
      }
      
      throw new Error(errorData.error);
    }
    
    return await response.json();
  } catch (error) {
    console.error('API调用失败:', error);
    throw error;
  }
};
```

---

## 🔧 开发注意事项

### 1. 密码安全
- 所有密码都在后端进行SHA256哈希处理
- 前端发送明文密码，后端负责哈希
- 不要在前端存储哈希后的密码

### 2. Token管理
- JWT token有效期为7天
- 将token存储在localStorage中
- 每次API调用都需要在请求头中携带token
- token过期时自动跳转到登录页

### 3. 错误处理
- 所有API调用都要有错误处理
- 根据状态码进行不同的错误处理
- 401错误时自动清除token并跳转登录页

### 4. 数据验证
- 前端进行基础的数据格式验证
- 后端进行完整的数据验证和安全检查
- 钱包地址格式验证使用ethers.js

### 5. 用户体验
- 加载状态显示
- 错误信息友好提示
- 自动跳转和状态同步
- 响应式设计适配不同设备

---

## 📱 移动端适配

### 响应式设计
```css
/* 移动端样式 */
@media (max-width: 768px) {
  .container {
    padding: 10px;
  }
  
  .button {
    width: 100%;
    margin: 5px 0;
  }
}
```

### 触摸优化
```javascript
// 触摸事件处理
const handleTouch = (element, callback) => {
  let startY = 0;
  let endY = 0;
  
  element.addEventListener('touchstart', (e) => {
    startY = e.touches[0].clientY;
  });
  
  element.addEventListener('touchend', (e) => {
    endY = e.changedTouches[0].clientY;
    const diff = startY - endY;
    
    if (Math.abs(diff) > 50) {
      callback(diff > 0 ? 'up' : 'down');
    }
  });
};
```

---

## 🚀 性能优化

### 1. API调用优化
- 使用适当的缓存策略
- 避免重复的API调用
- 实现请求防抖和节流

### 2. 数据加载优化
- 分页加载大量数据
- 懒加载图片和内容
- 使用虚拟滚动优化长列表

### 3. 状态管理优化
- 合理使用Zustand状态管理
- 避免不必要的状态更新
- 实现状态持久化

---

## 📚 参考资料

- [Express.js 官方文档](https://expressjs.com/)
- [JWT 官方文档](https://jwt.io/)
- [Ethers.js 官方文档](https://docs.ethers.org/)
- [Fetch API 文档](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API)
- [Web3 开发指南](https://web3js.org/)
- [Socket.IO 官方文档](https://socket.io/)

---

## 📞 技术支持

如果在使用过程中遇到问题，请联系开发团队：

- **后端开发**: [联系方式]
- **前端开发**: [联系方式]
- **技术支持**: [联系方式]

---

*最后更新时间: 2025-01-22*
