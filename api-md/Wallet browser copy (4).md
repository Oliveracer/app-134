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

## GET 全网账户地址余额与交易数量i

GET /api/v1/addresses/ranking

limit - 每页数量（默认50，最大100）
page - 页码（默认1）
order - 排序方式（默认balance_desc 余额从高到底排序，支持balance_asc从低到高排序）

### 请求参数

|名称|位置|类型|必选|说明|
|---|---|---|---|---|
|limit|query|string| 否 |none|
|page|query|string| 否 |none|
|order|query|string| 否 |none|

> 返回示例

> 200 Response

```json
{
  "success": true,
  "data": {
    "addresses": [
      {
        "rank": 1,
        "address": "0x4A7572e1fb0Ad4f296d2cBdc2569bd34c3145d0E",
        "balance": "2000001000000000000000000",
        "balanceInEther": "2000001.0",
        "transactionCount": 11,
        "isContract": false
      },
      {
        "rank": 2,
        "address": "0x7E7bFb78Fba6c922C3D301031fF85dC7496D208F",
        "balance": "397851145873079066479352",
        "balanceInEther": "397851.145873079066479352",
        "transactionCount": 10,
        "isContract": false
      },
      {
        "rank": 3,
        "address": "0x85bE952f1f77D9E0829CCFf707384119D8DAB4c8",
        "balance": "9981493608178955257253",
        "balanceInEther": "9981.493608178955257253",
        "transactionCount": 153,
        "isContract": false
      },
      {
        "rank": 4,
        "address": "0xE2ca5f4C4171501db410587c5541699471A8ACe9",
        "balance": "9888999894999998099500",
        "balanceInEther": "9888.9998949999980995",
        "transactionCount": 6,
        "isContract": false
      },
      {
        "rank": 5,
        "address": "0x23A1E192a4DA6Ec4D87c9d02cC14cBF78d168A87",
        "balance": "93999873999999118000",
        "balanceInEther": "93.999873999999118",
        "transactionCount": 51,
        "isContract": false
      },
      {
        "rank": 6,
        "address": "0x9dF22F824Bdb655cf894559810175dbF9ca21777",
        "balance": "10000000000000000000",
        "balanceInEther": "10.0",
        "transactionCount": 2,
        "isContract": false
      },
      {
        "rank": 7,
        "address": "0xc33945E5894B078627f4C995BEc2FD7251FCf3eF",
        "balance": "8999978999999853000",
        "balanceInEther": "8.999978999999853",
        "transactionCount": 16,
        "isContract": false
      },
      {
        "rank": 8,
        "address": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
        "balance": "8000000000000000000",
        "balanceInEther": "8.0",
        "transactionCount": 8,
        "isContract": false
      },
      {
        "rank": 9,
        "address": "0x1Fc992CA6FB60048567A1561A57B264577735b4e",
        "balance": "3000000000000000000",
        "balanceInEther": "3.0",
        "transactionCount": 4,
        "isContract": false
      },
      {
        "rank": 10,
        "address": "0x0000099999888887777700000999998888877777",
        "balance": "3000000000000000000",
        "balanceInEther": "3.0",
        "transactionCount": 6,
        "isContract": false
      },
      {
        "rank": 11,
        "address": "0x9999999999999999999999999999999999999999",
        "balance": "1000000000000000000",
        "balanceInEther": "1.0",
        "transactionCount": 7,
        "isContract": false
      },
      {
        "rank": 12,
        "address": "0xB0C0fBaE487f16E552ec02Eee940De31390c3b9d",
        "balance": "1000000000000000000",
        "balanceInEther": "1.0",
        "transactionCount": 6,
        "isContract": false
      },
      {
        "rank": 13,
        "address": "0xd1E439814574F09F364ACF2BD3f1e77a214f06c7",
        "balance": "136500",
        "balanceInEther": "0.0000000000001365",
        "transactionCount": 22,
        "isContract": false
      },
      {
        "rank": 14,
        "address": "0x979c4Ce39e53cEcbf677fc591f3c1180bA4077E7",
        "balance": "0",
        "balanceInEther": "0.0",
        "transactionCount": 28,
        "isContract": true
      },
      {
        "rank": 15,
        "address": "0xC9e472fa8fF649e268A3f8599cE766Cc22C591D9",
        "balance": "0",
        "balanceInEther": "0.0",
        "transactionCount": 28,
        "isContract": true
      },
      {
        "rank": 16,
        "address": "0x57E3AF4eF3a32bEfDd47d93c8870f320f770D1b2",
        "balance": "0",
        "balanceInEther": "0.0",
        "transactionCount": 29,
        "isContract": true
      },
      {
        "rank": 17,
        "address": "0x59678837ec05781B47234027764b9149f88a8169",
        "balance": "0",
        "balanceInEther": "0.0",
        "transactionCount": 29,
        "isContract": true
      },
      {
        "rank": 18,
        "address": "0x2c30879F128c72d68C4e51e6EF2EfDc9c2241614",
        "balance": "0",
        "balanceInEther": "0.0",
        "transactionCount": 18,
        "isContract": true
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 18,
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
|»» addresses|[object]|true|none||none|
|»»» rank|integer|true|none||none|
|»»» address|string|true|none||none|
|»»» balance|string|true|none||none|
|»»» balanceInEther|string|true|none||none|
|»»» transactionCount|integer|true|none||none|
|»»» isContract|boolean|true|none||none|
|»» pagination|object|true|none||none|
|»»» page|integer|true|none||none|
|»»» limit|integer|true|none||none|
|»»» total|integer|true|none||none|
|»»» totalPages|integer|true|none||none|

# 数据模型

