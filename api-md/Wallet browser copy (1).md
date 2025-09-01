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

# Default

## GET 获取交易列表（分页）

GET /api/v1/transactions

- `page`: 页码（默认1）
- `limit`: 每页数量（默认20，最大100）

### 请求参数

|名称|位置|类型|必选|说明|
|---|---|---|---|---|
|page|query|integer| 否 |页码|
|limit|query|integer| 否 |此页展示数量|

> 返回示例

> 200 Response

```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "hash": "0xec3687e23128e69d2d9808f323a3f9c814c449eca65d97061c3c5acea26de005",
        "blockNumber": 149,
        "from": "0x85bE952f1f77D9E0829CCFf707384119D8DAB4c8",
        "to": "0x7E7bFb78Fba6c922C3D301031fF85dC7496D208F",
        "value": "500000000000000000",
        "gasPrice": 1000000007,
        "transactionIndex": 0,
        "timestamp": 1752298554
      },
      {
        "hash": "0x02783cbed3f42152a4e993125eff8006742fae1a864583b10e8d44930ecf5cd2",
        "blockNumber": 84,
        "from": "0x7E7bFb78Fba6c922C3D301031fF85dC7496D208F",
        "to": "0x85bE952f1f77D9E0829CCFf707384119D8DAB4c8",
        "value": "1000000000000000000",
        "gasPrice": 1000013452,
        "transactionIndex": 0,
        "timestamp": 1752298191
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 2,
      "totalPages": 1
    }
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
|»» transactions|[object]|true|none||none|
|»»» hash|string|true|none||none|
|»»» blockNumber|integer|true|none||none|
|»»» from|string|true|none||none|
|»»» to|string|true|none||none|
|»»» value|string|true|none||none|
|»»» gasPrice|integer|true|none||none|
|»»» transactionIndex|integer|true|none||none|
|»»» timestamp|integer|true|none||none|
|»» pagination|object|true|none||none|
|»»» page|integer|true|none||none|
|»»» limit|integer|true|none||none|
|»»» total|integer|true|none||none|
|»»» totalPages|integer|true|none||none|

## GET 根据交易哈希获取交易

GET /api/v1/transactions/{hash}

**描述**: 根据交易哈希获取交易详情  
**参数**: `hash` - 交易哈希 

### 请求参数

|名称|位置|类型|必选|说明|
|---|---|---|---|---|
|hash|path|string| 是 |none|

> 返回示例

> 200 Response

```json
{
  "success": true,
  "data": {
    "hash": "0x53ad2b4608cdf60bffe9f343f688ec864b73efb58cd6c8dac0c1582aa01097fa",
    "blockNumber": 20448,
    "blockHash": "0x63c9d3b70633d0df186ec59dd576fc20a7c3d862f06c8482a83b73b9a086a5fb",
    "transactionIndex": 0,
    "from": "0xd1E439814574F09F364ACF2BD3f1e77a214f06c7",
    "to": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    "value": "2000000000000000000",
    "gasPrice": 7,
    "gasLimit": 31500,
    "gasUsed": null,
    "status": 1,
    "nonce": 6,
    "inputData": "0x",
    "block": {
      "number": 20448,
      "hash": "0x63c9d3b70633d0df186ec59dd576fc20a7c3d862f06c8482a83b73b9a086a5fb",
      "timestamp": 1752400049
    }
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
|»» hash|string|true|none||none|
|»» blockNumber|integer|true|none||none|
|»» blockHash|string|true|none||none|
|»» transactionIndex|integer|true|none||none|
|»» from|string|true|none||none|
|»» to|string|true|none||none|
|»» value|string|true|none||none|
|»» gasPrice|integer|true|none||none|
|»» gasLimit|integer|true|none||none|
|»» gasUsed|null|true|none||none|
|»» status|integer|true|none||none|
|»» nonce|integer|true|none||none|
|»» inputData|string|true|none||none|
|»» block|object|true|none||none|
|»»» number|integer|true|none||none|
|»»» hash|string|true|none||none|
|»»» timestamp|integer|true|none||none|

## GET 获取地址交易历史

GET /api/v1/addresses/{address}/transactions

**描述**: 获取地址的交易历史记录  
**参数**:
- `address` - 以太坊地址
- `page` - 页码
- `limit` - 每页数量

### 请求参数

|名称|位置|类型|必选|说明|
|---|---|---|---|---|
|address|path|string| 是 |地址|
|page|query|string| 否 |页码|
|limit|query|string| 否 |每页数量|

> 返回示例

> 200 Response

```json
{
  "success": true,
  "data": {
    "address": "0x85bE952f1f77D9E0829CCFf707384119D8DAB4c8",
    "transactions": [
      {
        "hash": "0x715df5bdf21872eb565870f9d5865a9bd91ae0c044e562a93d758bd7fb40eaab",
        "blockNumber": 19972,
        "from": "0x7E7bFb78Fba6c922C3D301031fF85dC7496D208F",
        "to": "0x85bE952f1f77D9E0829CCFf707384119D8DAB4c8",
        "value": "10000000000000000000000",
        "gasPrice": 1000000007,
        "transactionIndex": 0,
        "timestamp": 1752397669,
        "type": "received"
      },
      {
        "hash": "0xec3687e23128e69d2d9808f323a3f9c814c449eca65d97061c3c5acea26de005",
        "blockNumber": 149,
        "from": "0x85bE952f1f77D9E0829CCFf707384119D8DAB4c8",
        "to": "0x7E7bFb78Fba6c922C3D301031fF85dC7496D208F",
        "value": "500000000000000000",
        "gasPrice": 1000000007,
        "transactionIndex": 0,
        "timestamp": 1752298554,
        "type": "sent"
      },
      {
        "hash": "0x02783cbed3f42152a4e993125eff8006742fae1a864583b10e8d44930ecf5cd2",
        "blockNumber": 84,
        "from": "0x7E7bFb78Fba6c922C3D301031fF85dC7496D208F",
        "to": "0x85bE952f1f77D9E0829CCFf707384119D8DAB4c8",
        "value": "1000000000000000000",
        "gasPrice": 1000013452,
        "transactionIndex": 0,
        "timestamp": 1752298191,
        "type": "received"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 3,
      "totalPages": 1
    }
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
|»» address|string|true|none||none|
|»» transactions|[object]|true|none||none|
|»»» hash|string|true|none||none|
|»»» blockNumber|integer|true|none||none|
|»»» from|string|true|none||none|
|»»» to|string|true|none||none|
|»»» value|string|true|none||none|
|»»» gasPrice|integer|true|none||none|
|»»» transactionIndex|integer|true|none||none|
|»»» timestamp|integer|true|none||none|
|»»» type|string|true|none||none|
|»» pagination|object|true|none||none|
|»»» page|integer|true|none||none|
|»»» limit|integer|true|none||none|
|»»» total|integer|true|none||none|
|»»» totalPages|integer|true|none||none|

# 数据模型

