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

## GET 算力和人数模块接口

GET /api/v1/stats/network/info

算力和全网人数接口

> 返回示例

> 200 Response

```json
{
  "success": true,
  "data": {
    "totalUsers": 5,
    "networkHashrate": {
      "total": "1.23 PH/s",
      "totalRaw": 1230000000000000,
      "current": "123.45 GH/s",
      "currentRaw": 123450000000,
      "myHashrate": "45.67 GH/s",
      "myHashrateRaw": 45670000000,
      "difficulty": "15.5T",
      "difficultyRaw": 15500000000000,
      "blockTime": 15
    },
    "description": "全网人数和算力信息"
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
|»» totalUsers|integer|true|none||none|
|»» networkHashrate|object|true|none||none|
|»»» total|string|true|none||none|
|»»» totalRaw|integer|true|none||none|
|»»» current|string|true|none||none|
|»»» currentRaw|integer|true|none||none|
|»»» myHashrate|string|true|none||none|
|»»» myHashrateRaw|integer|true|none||none|
|»»» difficulty|string|true|none||none|
|»»» difficultyRaw|integer|true|none||none|
|»»» blockTime|integer|true|none||none|
|»» description|string|true|none||none|
|»» hashrate|string|true|none||none|
|»» hashrateRaw|integer|true|none||none|
|»» difficulty|string|true|none||none|
|»» difficultyRaw|integer|true|none||none|
|»» blockTime|integer|true|none||none|

# 数据模型

