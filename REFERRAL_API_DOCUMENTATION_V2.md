# 推荐码系统 API 文档（精简版）

## 概述

推荐码系统支持注册推荐、购买佣金、数据统计等功能。本文档包含最精简实用的API接口，避免数据重复和接口冗余。

**Base URL**: `/nft/v1/referral`

## 通用响应格式

```json
{
  "success": boolean,     // 请求是否成功
  "message": "string",    // 响应消息
  "data": object|null     // 响应数据
}
```

---

## 核心业务接口

### 1. 创建推荐码

**接口**: `POST /create`  
**描述**: 为用户钱包创建推荐码，每个钱包只能创建一个。

**请求参数**:
```json
{
  "wallet_address": "0x123...abc",     // 钱包地址
  "commission_rate": 0.3000            // 佣金比例，可选，默认30%
}
```

**响应**:
```json
{
  "success": true,
  "message": "推荐码创建成功",
  "data": {
    "code": "ABC12345",                // 推荐码
    "wallet_address": "0x123...abc",   // 钱包地址
    "commission_rate": 0.3000          // 佣金比例
  }
}
```

---

### 2. 注册时绑定推荐码

**接口**: `POST /register`  
**描述**: 用户注册时绑定推荐码，建立推荐关系。

**请求参数**:
```json
{
  "wallet_address": "0x456...def",     // 用户钱包地址
  "referral_code": "ABC12345"          // 推荐码
}
```

**响应**:
```json
{
  "success": true,
  "message": "推荐码绑定成功",
  "data": {
    "wallet_address": "0x456...def",        // 被推荐人钱包地址
    "referral_code": "ABC12345",           // 使用的推荐码
    "referrer_wallet": "0x123...abc",      // 推荐人钱包地址
    "referred_at": "2024-01-01T10:00:00Z"  // 绑定时间（ISO格式）
  }
}
```

---

### 3. 验证推荐码

**接口**: `GET /validate/:code`  
**描述**: 验证推荐码是否有效。

**响应**:
```json
{
  "success": true,
  "message": "推荐码有效",
  "data": {
    "code": "ABC12345",                    // 推荐码
    "wallet_address": "0x123...abc",       // 推荐人钱包地址
    "commission_rate": 0.3000,             // 佣金比例（30%）
    "total_referrals": 15                  // 该推荐码的总推荐人数
  }
}
```

---

### 4. 获取用户推荐人信息

**接口**: `GET /referrer/:wallet_address`  
**描述**: 查询用户的推荐人，用于购买NFT时自动填入推荐码。

**响应**:
```json
{
  "success": true,
  "data": {
    "user_wallet": "0x456...def",           // 当前用户钱包地址
    "referral_code": "ABC12345",            // 注册时使用的推荐码
    "referrer_wallet": "0x123...abc",       // 推荐人钱包地址
    "referred_at": "2024-01-01T10:00:00Z"   // 注册绑定时间（ISO格式）
  }
}
```

---

### 5. 购买时推荐码确认检查

**接口**: `POST /check-status`  
**描述**: 购买前检查推荐关系，提供用户友好的确认提示。

**请求参数**:
```json
{
  "wallet_address": "0x456...def",     // 用户钱包地址
  "referral_code": "XYZ67890"          // 要使用的推荐码（可选）
}
```

**响应**:
```json
{
  "success": true,
  "data": {
    "user_wallet": "0x456...def",               // 用户钱包地址
    "has_registration_referral": true,          // 是否有注册推荐关系
    "registration_referral_info": {             // 注册推荐信息（如果有）
      "referral_code": "ABC12345",              // 注册时使用的推荐码
      "referrer_wallet": "0x123...abc",         // 注册推荐人钱包地址
      "referred_at": "2024-01-01T08:00:00Z"     // 注册时间（ISO格式）
    },
    "purchase_referral_code": "XYZ67890",       // 本次购买要使用的推荐码
    "is_same_referral_code": false,             // 购买推荐码是否与注册推荐码相同
    "target_referral_valid": true               // 购买推荐码是否有效
  }
}
```

**前端判断逻辑**:
- `!target_referral_valid`: 推荐码无效，阻止购买
- `has_registration_referral && !is_same_referral_code`: 推荐码与注册时不同，需要用户确认
- `has_registration_referral && !purchase_referral_code`: 注册时有推荐码但购买时未填，建议使用注册推荐码
- 其他情况: 直接允许购买

---

## 数据查看接口

### 6. 推荐人完整数据视图

**接口**: `GET /unified/:wallet_address`  
**描述**: 推荐人查看完整的推荐数据，包含统计概览、用户列表、佣金详情。

**查询参数**:
- `page`: 页码，默认1
- `limit`: 每页数量，默认20
- `relationship_type`: 筛选类型，可选值: `registration_only`, `purchase_only`, `both`
- `status`: 状态筛选，可选值: `registered`, `purchased`

**响应**:
```json
{
    "success": true,
    "data": {
        "referral_code": {
            "code": "22HD3CGC",                                          // 推荐码
            "wallet_address": "0x8f4a4725f018efce0977ac2865b4f2a18c867de4", // 推荐人钱包地址
            "commission_rate": "0.3000",                                 // 佣金比例（30%）
            "status": "active",                                          // 推荐码状态：active=活跃, inactive=停用
            "created_at": "2025-08-30 11:11:46"                         // 推荐码创建时间
        },
        "overview": {
            "total_users": 2,                          // 总关联用户数
            "registration_only_users": 2,              // 仅注册用户数
            "purchase_only_users": 0,                  // 仅购买用户数  
            "both_relationship_users": 0,              // 注册+购买用户数
            "total_registrations": 2,                  // 注册推荐总数
            "total_commissions": 0,                    // 佣金记录总数
            "total_commission_amount": 0,              // 佣金总金额（USDT）
            "total_purchase_amount": 0,                // 总购买金额（USDT）
            "conversion_rate": "0.0%"                  // 注册转化率（注册转购买）
        },
        "users": [
            {
                "wallet_address": "0x9df22f824bdb655cf894559810175dbf9ca21777", // 用户钱包地址
                "relationship_type": "registration_only",              // 关系类型：registration_only=仅注册, purchase_only=仅购买, both=注册+购买
                "registered_at": "2025-08-30 11:32:46",               // 注册时间（原始格式）
                "first_purchase_at": null,                             // 首次购买时间（null表示未购买）
                "registration_total_purchased": 0,                    // 从注册记录的购买金额（USDT）
                "registration_status": "registered",                  // 注册状态：registered=已注册, purchased=已转化购买
                "commission_records": [                               // 佣金记录列表（最近5条）
                    {
                        "order_no": "ORDER_20240101_001",             // 订单号
                        "order_amount": 100.00000000,                 // 订单金额（USDT）
                        "commission_amount": 30.00000000,             // 佣金金额（USDT）
                        "status": "sent",                             // 佣金状态：pending=待发放, sent=已发放, failed=失败
                        "tx_hash": "0x789...hash",                    // 佣金发放交易哈希
                        "created_at": "2024-01-01T12:00:00Z",         // 佣金创建时间
                        "sent_at": "2024-01-01T15:00:00Z"             // 佣金发放时间
                    }
                ],
                "commission_total_amount": 0,                          // 该用户贡献的总佣金（USDT）
                "commission_count": 0,                                 // 佣金记录数量
                "status_description": {                                // 状态描述（中文说明）
                    "relationship": "仅注册推荐",                        // 关系描述
                    "registration": "仅注册未购买",                      // 注册状态描述
                    "commission": "无佣金记录"                           // 佣金状态描述
                },
                "registered_at_formatted": "2025/08/30 11:32:46",     // 格式化的注册时间（前端显示用）
                "first_purchase_at_formatted": null                   // 格式化的首次购买时间（前端显示用）
            }
            // ... 更多用户数据
        ],
        "pagination": {
            "total": 2,                    // 总记录数
            "page": 1,                     // 当前页码
            "limit": 20,                   // 每页数量
            "totalPages": 1                // 总页数
        }
    }
}
```

**特点**:
- ✅ 一个接口获取所有推荐数据
- ✅ 清晰的用户分类：仅注册、仅购买、注册+购买
- ✅ 完整的统计概览和转化率
- ✅ 每个用户的详细购买历程
- ✅ 支持分页和多维度筛选

---




## 错误代码

| 错误代码 | 描述 |
|---------|------|
| 400 | 请求参数错误 |
| 404 | 资源未找到 |
| 500 | 服务器内部错误 |
| 1002 | 推荐码无效或已失效 |
| 1003 | 不能使用自己的推荐码 |

---

## 业务流程

### 注册推荐流程
1. **用户注册** → 调用 `POST /register` 绑定推荐码
2. **推荐人查看** → 调用 `GET /unified/:wallet_address` 查看推荐的用户

### 购买流程  
1. **获取推荐人** → 调用 `GET /referrer/:wallet_address` 自动填入推荐码
2. **推荐码确认** → 调用 `POST /check-status` 检查是否需要用户确认
3. **用户确认** → 根据 `recommendation.action` 处理
4. **完成购买** → 系统自动生成佣金记录

### 数据查看
1. **推荐人** → 使用 `GET /unified/:wallet_address` 查看完整数据

---

## 接口优势

### 相比之前版本的改进：
- 🔥 **数据整合**：推荐人只需调用1个接口，获得完整数据视图
- 🔥 **去除冗余**：删除了5个重复功能的接口
- 🔥 **用户体验**：购买时智能推荐码确认，避免用户困惑
- 🔥 **管理简化**：管理员接口精简但功能完整
- 🔥 **响应优化**：每个接口返回的都是最实用的数据组合

### 完整的业务支持：
- ✅ 注册推荐：完整支持
- ✅ 购买佣金：完整支持  
- ✅ 数据展示：清晰完整
- ✅ 用户体验：友好确认
- ✅ 管理运营：数据全面

---

## 字段说明汇总

### 关系类型 (relationship_type)
- `registration_only`：仅注册 - 用户注册时使用了推荐码，但还未购买NFT
- `purchase_only`：仅购买 - 用户购买NFT时使用了推荐码，但注册时没有绑定推荐码
- `both`：注册+购买 - 用户注册和购买都使用了推荐码

### 注册状态 (registration_status)  
- `registered`：已注册 - 用户通过推荐码注册但还未购买
- `purchased`：已转化 - 用户已经从注册转化为购买

### 佣金状态 (commission status)
- `pending`：待发放 - 佣金已生成但还未发放
- `sent`：已发放 - 佣金已成功发放到推荐人钱包
- `failed`：失败 - 佣金发放失败

### 推荐码状态 (referral_code status)
- `active`：活跃 - 推荐码正常可用
- `inactive`：停用 - 推荐码已被停用

### 时间字段说明
- 所有 `*_at` 字段为ISO格式时间戳
- 所有 `*_formatted` 字段为前端显示用的格式化时间
- 金额字段单位均为 USDT

### 分页参数
- `page`：页码，从1开始
- `limit`：每页数量，默认20，最大100
- `total`：总记录数
- `totalPages`：总页数