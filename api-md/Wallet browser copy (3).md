---
title: Wallet browser copy
language_tabs:
  - shell: Shell
  - http: HTTP
  - javascript: JavaScript
  - ruby: Ruby
  - python: Python
  - php: PHP
  - java: Java
  - go: Go
toc_footers: []
includes: []
search: true
code_clipboard: true
highlight_theme: darkula
headingLevel: 2
generator: "@tarslib/widdershins v4.0.30"

---

# Wallet browser copy

Base URLs:

# Authentication

# 算力和交易和全网余额模块

## GET 最新区块 gas费 交易数 地址数

GET /api/v1/stats/latest

> 返回示例

> 200 Response

```json
{
  "success": true,
  "data": {
    "latestBlockNumber": 34831,
    "latestGasPrice": "0.5 Gwei",
    "latestGasPriceRaw": "500000007",
    "totalTransactions": 14,
    "totalAddresses": 5,
    "blockTimestamp": 1752471964,
    "description": "最新区块和网络基础信息"
  }
}
```

### 返回结果

|状态码|状态码含义|说明|数据模型|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### 返回数据结构

状态码 **200**

|名称|类型|必选|约束|中文名|说明|
|---|---|---|---|---|---|
|» success|boolean|true|none||none|
|» data|object|true|none||none|
|»» latestBlockNumber|integer|true|none||none|
|»» latestGasPrice|string|true|none||none|
|»» latestGasPriceRaw|string|true|none||none|
|»» totalTransactions|integer|true|none||none|
|»» totalAddresses|integer|true|none||none|
|»» blockTimestamp|integer|true|none||none|
|»» description|string|true|none||none|

# 数据模型

