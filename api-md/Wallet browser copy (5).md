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

# nft相关接口

## GET 查询用户拥有的nft信息

GET /api/v1/nfts/user/0x742d35Cc6634C0532925a3b8D4C9db96590c6C87

**描述**: 获取指定用户地址拥有的所有NFT  
**参数**:
- `address` (path, required): 用户地址，0x开头的42位十六进制字符串

**查询参数**:
- `page` (query, optional): 页码，默认 1
- `limit` (query, optional): 每页数量，默认 20，最大 50
- `contractAddress` (query, optional): 指定合约地址，只查询该合约的NFT
- `type` (query, optional): NFT类型过滤，可选值: `ERC721`, `ERC1155`

**示例**: `GET /api/v1/nfts/user/0x742d35Cc6634C0532925a3b8D4C9db96590c6C87?page=1&limit=10&type=ERC721`

### 请求参数

|名称|位置|类型|必选|说明|
|---|---|---|---|---|
|page|query|string| 否 |none|
|limit|query|string| 否 |none|
|type|query|string| 否 |none|

> 返回示例

> 200 Response

```json
{
  "success": true,
  "data": {
    "address": "0x85bE952f1f77D9E0829CCFf707384119D8DAB4c8",
    "nfts": [
      {
        "contractAddress": "0x17bee79a2698181e43b369b2af5ba39ffe3cb197",
        "tokenId": "2",
        "type": "ERC721",
        "name": "LifeTestNFT",
        "symbol": "LTNFT",
        "description": "This is my first NFT",
        "tokenURI": "https://gateway.pinata.cloud/ipfs/bafkreifgu6szhnwq5mm67lnp4zmh7lqiaibsr432wjycgwxew2c6qm3whe",
        "metadata": {
          "name": "My NFT",
          "image": "https://gateway.pinata.cloud/ipfs/bafybeibjwoulpishzfb4xfgtcvkosbwhn2pd55no74bd3ijxavqgjbx5la",
          "attributes": [
            {
              "value": "Blue",
              "trait_type": "Background"
            },
            {
              "value": "Green",
              "trait_type": "Eyes"
            }
          ],
          "description": "This is my first NFT"
        },
        "image": "https://gateway.pinata.cloud/ipfs/bafybeibjwoulpishzfb4xfgtcvkosbwhn2pd55no74bd3ijxavqgjbx5la",
        "attributes": [
          {
            "value": "Blue",
            "trait_type": "Background"
          },
          {
            "value": "Green",
            "trait_type": "Eyes"
          }
        ]
      },
      {
        "contractAddress": "0x17bee79a2698181e43b369b2af5ba39ffe3cb197",
        "tokenId": "4",
        "type": "ERC721",
        "name": "LifeTestNFT",
        "symbol": "LTNFT",
        "description": "This is my first NFT",
        "tokenURI": "https://gateway.pinata.cloud/ipfs/bafkreifgu6szhnwq5mm67lnp4zmh7lqiaibsr432wjycgwxew2c6qm3whe",
        "metadata": {
          "name": "My NFT",
          "image": "https://gateway.pinata.cloud/ipfs/bafybeibjwoulpishzfb4xfgtcvkosbwhn2pd55no74bd3ijxavqgjbx5la",
          "attributes": [
            {
              "value": "Blue",
              "trait_type": "Background"
            },
            {
              "value": "Green",
              "trait_type": "Eyes"
            }
          ],
          "description": "This is my first NFT"
        },
        "image": "https://gateway.pinata.cloud/ipfs/bafybeibjwoulpishzfb4xfgtcvkosbwhn2pd55no74bd3ijxavqgjbx5la",
        "attributes": [
          {
            "value": "Blue",
            "trait_type": "Background"
          },
          {
            "value": "Green",
            "trait_type": "Eyes"
          }
        ]
      },
      {
        "contractAddress": "0x17bee79a2698181e43b369b2af5ba39ffe3cb197",
        "tokenId": "3",
        "type": "ERC721",
        "name": "LifeTestNFT",
        "symbol": "LTNFT",
        "description": "This is my first NFT",
        "tokenURI": "https://gateway.pinata.cloud/ipfs/bafkreifgu6szhnwq5mm67lnp4zmh7lqiaibsr432wjycgwxew2c6qm3whe",
        "metadata": {
          "name": "My NFT",
          "image": "https://gateway.pinata.cloud/ipfs/bafybeibjwoulpishzfb4xfgtcvkosbwhn2pd55no74bd3ijxavqgjbx5la",
          "attributes": [
            {
              "value": "Blue",
              "trait_type": "Background"
            },
            {
              "value": "Green",
              "trait_type": "Eyes"
            }
          ],
          "description": "This is my first NFT"
        },
        "image": "https://gateway.pinata.cloud/ipfs/bafybeibjwoulpishzfb4xfgtcvkosbwhn2pd55no74bd3ijxavqgjbx5la",
        "attributes": [
          {
            "value": "Blue",
            "trait_type": "Background"
          },
          {
            "value": "Green",
            "trait_type": "Eyes"
          }
        ]
      },
      {
        "contractAddress": "0x17bee79a2698181e43b369b2af5ba39ffe3cb197",
        "tokenId": "1",
        "type": "ERC721",
        "name": "LifeTestNFT",
        "symbol": "LTNFT",
        "description": "This is my first NFT",
        "tokenURI": "https://gateway.pinata.cloud/ipfs/bafkreifgu6szhnwq5mm67lnp4zmh7lqiaibsr432wjycgwxew2c6qm3whe",
        "metadata": {
          "name": "My NFT",
          "image": "https://gateway.pinata.cloud/ipfs/bafybeibjwoulpishzfb4xfgtcvkosbwhn2pd55no74bd3ijxavqgjbx5la",
          "attributes": [
            {
              "value": "Blue",
              "trait_type": "Background"
            },
            {
              "value": "Green",
              "trait_type": "Eyes"
            }
          ],
          "description": "This is my first NFT"
        },
        "image": "https://gateway.pinata.cloud/ipfs/bafybeibjwoulpishzfb4xfgtcvkosbwhn2pd55no74bd3ijxavqgjbx5la",
        "attributes": [
          {
            "value": "Blue",
            "trait_type": "Background"
          },
          {
            "value": "Green",
            "trait_type": "Eyes"
          }
        ]
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 4,
      "totalPages": 1
    },
    "summary": {
      "totalNFTs": 4,
      "dataSource": "database",
      "queryTime": "2025-07-27T02:44:38.338Z"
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
|»» nfts|[object]|true|none||none|
|»»» contractAddress|string|true|none||none|
|»»» tokenId|string|true|none||none|
|»»» type|string|true|none||none|
|»»» name|string|true|none||none|
|»»» symbol|string|true|none||none|
|»»» description|string|true|none||none|
|»»» tokenURI|string|true|none||none|
|»»» metadata|object|true|none||none|
|»»»» name|string|true|none||none|
|»»»» image|string|true|none||none|
|»»»» attributes|[object]|true|none||none|
|»»»»» value|string|true|none||none|
|»»»»» trait_type|string|true|none||none|
|»»»» description|string|true|none||none|
|»»» image|string|true|none||none|
|»»» attributes|[object]|true|none||none|
|»»»» value|string|true|none||none|
|»»»» trait_type|string|true|none||none|
|»» pagination|object|true|none||none|
|»»» page|integer|true|none||none|
|»»» limit|integer|true|none||none|
|»»» total|integer|true|none||none|
|»»» totalPages|integer|true|none||none|
|»» summary|object|true|none||none|
|»»» totalNFTs|integer|true|none||none|
|»»» dataSource|string|true|none||none|
|»»» queryTime|string|true|none||none|
|»»» contractsQueried|integer|true|none||none|

# 数据模型

