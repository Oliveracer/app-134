# NFT查询接口变更文档

## 📋 变更概述

为支持**批量购买NFT功能**，用户的NFT查询接口返回结构已优化。单个订单购买多个NFT时，现在会展开成多个独立的NFT对象。

**变更日期**: 2025-10-12
**影响接口**: `GET /api/nfts/my-collection`

---

## 🔗 接口信息

### 基本信息
- **接口地址**: `/api/nfts/my-collection`
- **请求方法**: `GET`
- **是否需要认证**: 否（通过参数传递钱包地址）

### 请求参数

| 参数名 | 类型 | 必填 | 说明 | 示例 |
|--------|------|------|------|------|
| wallet_address | string | 是 | 用户钱包地址 | 0x8f4a4725f018efce0977ac2865b4f2a18c867de4 |
| page | number | 否 | 页码，默认1 | 1 |
| page_size | number | 否 | 每页数量，默认10 | 10 |

### 请求示例
```bash
curl "https://iaskj.work/api/nfts/my-collection?wallet_address=0x8f4a4725f018efce0977ac2865b4f2a18c867de4&page=1&page_size=10"
```

---

## 🔄 响应结构（最新版本）

### 实际响应示例

**批量购买订单自动展开**：每个tokenId独立成一个NFT对象

```json
{
  "code": 200,
  "success": true,
  "message": "ok",
  "data": {
    "walletAddress": "0x8f4a4725f018efce0977ac2865b4f2a18c867de4",
    "total": 5,          // ✅ NFT总数（展开后）
    "orderCount": 1,     // ✅ 订单总数
    "page": 1,
    "pageSize": 10,
    "totalPages": 1,
    "nfts": [
      {
        "tokenId": "109",  // ✅ 单个tokenId（字符串类型）
        "orderNo": "ORD20251011224800459903",
        "name": "测试NFT名称",
        "description": "测试NFT描述",
        "image": "https://iaskj.work/images/nft.png",
        "metadata": "https://iaskj.work/nft-metadata/metadata.json",
        "contractAddress": "0xF22ff4a9d7f7735AE77B1f4c1c9423Da79f98804",
        "chain": "life",
        "mintTime": "2025-10-11T14:49:13.000Z",  // ✅ 铸造时间（ISO格式）
        "txHash": "0xaa1cd987ad3d4ffb8974aaa0caef67bc4a664283e7ffef6a01fedffd02d96b82",
        "quantity": 5,    // ✅ 该订单购买的NFT总数
        "attributes": [
          {
            "trait_type": "Card Type",
            "value": "TravelCard"
          },
          {
            "trait_type": "Token ID",
            "value": "109"
          },
          {
            "trait_type": "Mint Date",
            "value": "2025-10-11"
          }
        ]
      },
      {
        "tokenId": "110",
        "orderNo": "ORD20251011224800459903",
        "name": "测试NFT名称",
        "description": "测试NFT描述",
        "image": "https://iaskj.work/images/nft.png",
        "metadata": "https://iaskj.work/nft-metadata/metadata.json",
        "contractAddress": "0xF22ff4a9d7f7735AE77B1f4c1c9423Da79f98804",
        "chain": "life",
        "mintTime": "2025-10-11T14:49:13.000Z",
        "txHash": "0xaa1cd987ad3d4ffb8974aaa0caef67bc4a664283e7ffef6a01fedffd02d96b82",
        "quantity": 5,
        "attributes": [...]
      },
      {
        "tokenId": "111",
        "orderNo": "ORD20251011224800459903",
        "quantity": 5
        // ... 其他字段相同
      },
      {
        "tokenId": "112",
        "orderNo": "ORD20251011224800459903",
        "quantity": 5
        // ... 其他字段相同
      },
      {
        "tokenId": "113",
        "orderNo": "ORD20251011224800459903",
        "quantity": 5
        // ... 其他字段相同
      }
    ]
  }
}
```

---

## 📊 响应字段说明

### 外层字段

| 字段名 | 类型 | 说明 |
|--------|------|------|
| `code` | number | 状态码，200表示成功 |
| `success` | boolean | 是否成功 |
| `message` | string | 响应消息 |

### data 对象字段

| 字段名 | 类型 | 说明 |
|--------|------|------|
| `walletAddress` | string | 钱包地址（小写格式） |
| `total` | number | NFT总数（展开后的实际数量） |
| `orderCount` | number | 订单总数 |
| `page` | number | 当前页码 |
| `pageSize` | number | 每页数量 |
| `totalPages` | number | 总页数 |
| `nfts` | array | NFT对象数组 |

### NFT 对象字段

| 字段名 | 类型 | 说明 | 示例 |
|--------|------|------|------|
| `tokenId` | string | NFT的Token ID | "109" |
| `orderNo` | string | 订单号 | "ORD20251011224800459903" |
| `name` | string | NFT名称 | "测试NFT名称" |
| `description` | string | NFT描述 | "测试NFT描述" |
| `image` | string | NFT图片URL | "https://iaskj.work/images/nft.png" |
| `metadata` | string | 元数据URL | "https://iaskj.work/nft-metadata/metadata.json" |
| `contractAddress` | string | NFT合约地址 | "0xF22ff4a9..." |
| `chain` | string | 区块链类型 | "life" |
| `mintTime` | string | 铸造时间（ISO 8601格式） | "2025-10-11T14:49:13.000Z" |
| `txHash` | string | 铸造交易哈希 | "0xaa1cd987..." |
| `quantity` | number | 该订单购买的NFT总数 | 5 |
| `attributes` | array | NFT属性数组 | [...] |

---

## 🎯 关键特性

### 1. 批量购买自动展开
- **单个购买**（quantity=1）：返回1个NFT对象
- **批量购买**（quantity=5）：返回5个独立的NFT对象
- 每个NFT对象都有独立的 `tokenId`
- 所有NFT对象共享相同的 `orderNo` 和 `quantity`

### 2. 统计信息
- `total`: 实际拥有的NFT总数
- `orderCount`: 产生这些NFT的订单总数

### 3. 唯一标识
使用 `orderNo + tokenId` 组合作为唯一标识符

---

## 💻 前端实现示例

### Vue 3 完整示例

```vue
<template>
  <div class="nft-collection">
    <!-- 头部统计 -->
    <div class="header">
      <h2>🎨 我的NFT收藏</h2>
      <div class="stats">
        <span>NFT总数: {{ nftData.total }}</span>
        <span>订单数: {{ nftData.orderCount }}</span>
      </div>
    </div>

    <!-- NFT网格 -->
    <div class="nft-grid">
      <div
        v-for="nft in nftData.nfts"
        :key="`${nft.orderNo}-${nft.tokenId}`"
        class="nft-card"
      >
        <img :src="nft.image" :alt="nft.name" />
        <div class="nft-info">
          <h3>{{ nft.name }}</h3>
          <p class="description">{{ nft.description }}</p>
          <div class="meta">
            <p><strong>Token ID:</strong> #{{ nft.tokenId }}</p>
            <p><strong>订单号:</strong> {{ nft.orderNo.slice(0, 16) }}...</p>
            <p v-if="nft.quantity > 1" class="quantity">
              <strong>批量购买:</strong> {{ nft.quantity }}个
            </p>
            <p class="mint-time">
              {{ new Date(nft.mintTime).toLocaleString('zh-CN') }}
            </p>
          </div>
          <a
            :href="`https://explorer.life-chain.com/tx/${nft.txHash}`"
            target="_blank"
            class="view-tx"
          >
            查看交易 →
          </a>
        </div>
      </div>
    </div>

    <!-- 分页 -->
    <div class="pagination" v-if="nftData.totalPages > 1">
      <button
        @click="loadPage(currentPage - 1)"
        :disabled="currentPage === 1"
      >
        上一页
      </button>
      <span>{{ currentPage }} / {{ nftData.totalPages }}</span>
      <button
        @click="loadPage(currentPage + 1)"
        :disabled="currentPage === nftData.totalPages"
      >
        下一页
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'

const props = defineProps({
  walletAddress: {
    type: String,
    required: true
  }
})

const nftData = ref({
  total: 0,
  orderCount: 0,
  nfts: [],
  totalPages: 0
})

const currentPage = ref(1)
const pageSize = 10

const loadNFTs = async (page = 1) => {
  try {
    const response = await axios.get('/api/nfts/my-collection', {
      params: {
        wallet_address: props.walletAddress,
        page: page,
        page_size: pageSize
      }
    })

    if (response.data.code === 200) {
      nftData.value = response.data.data
      currentPage.value = page
    }
  } catch (error) {
    console.error('加载NFT失败:', error)
  }
}

const loadPage = (page) => {
  if (page >= 1 && page <= nftData.value.totalPages) {
    loadNFTs(page)
  }
}

onMounted(() => {
  loadNFTs()
})
</script>

<style scoped>
.nft-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;
  margin: 20px 0;
}

.nft-card {
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  overflow: hidden;
  transition: transform 0.2s;
}

.nft-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

.nft-card img {
  width: 100%;
  height: 200px;
  object-fit: cover;
}

.nft-info {
  padding: 16px;
}

.description {
  font-size: 0.9em;
  color: #666;
  margin: 8px 0;
}

.meta p {
  font-size: 0.85em;
  margin: 4px 0;
}

.quantity {
  color: #667eea;
  font-weight: 600;
}

.mint-time {
  color: #999;
  font-size: 0.8em;
}

.view-tx {
  display: inline-block;
  margin-top: 12px;
  color: #667eea;
  text-decoration: none;
  font-size: 0.9em;
}

.view-tx:hover {
  text-decoration: underline;
}

.stats {
  display: flex;
  gap: 20px;
  color: #666;
}
</style>
```

### React 完整示例

```jsx
import React, { useState, useEffect } from 'react'
import axios from 'axios'
import './NFTCollection.css'

function NFTCollection({ walletAddress }) {
  const [nftData, setNftData] = useState({
    total: 0,
    orderCount: 0,
    nfts: [],
    totalPages: 0
  })
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  useEffect(() => {
    loadNFTs(1)
  }, [walletAddress])

  const loadNFTs = async (page) => {
    try {
      const response = await axios.get('/api/nfts/my-collection', {
        params: {
          wallet_address: walletAddress,
          page: page,
          page_size: pageSize
        }
      })

      if (response.data.code === 200) {
        setNftData(response.data.data)
        setCurrentPage(page)
      }
    } catch (error) {
      console.error('加载NFT失败:', error)
    }
  }

  return (
    <div className="nft-collection">
      {/* 头部统计 */}
      <div className="header">
        <h2>🎨 我的NFT收藏</h2>
        <div className="stats">
          <span>NFT总数: {nftData.total}</span>
          <span>订单数: {nftData.orderCount}</span>
        </div>
      </div>

      {/* NFT网格 */}
      <div className="nft-grid">
        {nftData.nfts.map((nft) => (
          <div
            key={`${nft.orderNo}-${nft.tokenId}`}
            className="nft-card"
          >
            <img src={nft.image} alt={nft.name} />
            <div className="nft-info">
              <h3>{nft.name}</h3>
              <p className="description">{nft.description}</p>
              <div className="meta">
                <p><strong>Token ID:</strong> #{nft.tokenId}</p>
                <p><strong>订单号:</strong> {nft.orderNo.slice(0, 16)}...</p>
                {nft.quantity > 1 && (
                  <p className="quantity">
                    <strong>批量购买:</strong> {nft.quantity}个
                  </p>
                )}
                <p className="mint-time">
                  {new Date(nft.mintTime).toLocaleString('zh-CN')}
                </p>
              </div>
              <a
                href={`https://explorer.life-chain.com/tx/${nft.txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="view-tx"
              >
                查看交易 →
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* 分页 */}
      {nftData.totalPages > 1 && (
        <div className="pagination">
          <button
            onClick={() => loadNFTs(currentPage - 1)}
            disabled={currentPage === 1}
          >
            上一页
          </button>
          <span>{currentPage} / {nftData.totalPages}</span>
          <button
            onClick={() => loadNFTs(currentPage + 1)}
            disabled={currentPage === nftData.totalPages}
          >
            下一页
          </button>
        </div>
      )}
    </div>
  )
}

export default NFTCollection
```

---

## 🎨 UI展示建议

### 1. 按订单分组显示

如果想按订单分组展示，可以在前端做数据处理：

```javascript
// 将NFT按订单分组
const groupByOrder = (nfts) => {
  const groups = {}

  nfts.forEach(nft => {
    if (!groups[nft.orderNo]) {
      groups[nft.orderNo] = {
        orderNo: nft.orderNo,
        quantity: nft.quantity,
        mintTime: nft.mintTime,
        nfts: []
      }
    }
    groups[nft.orderNo].nfts.push(nft)
  })

  return Object.values(groups)
}

// 使用示例
const orderedGroups = groupByOrder(nftData.nfts)
```

**展示效果**：
```
📦 订单 ORD20251011224800459903 (购买5个)
   ├─ NFT #109
   ├─ NFT #110
   ├─ NFT #111
   ├─ NFT #112
   └─ NFT #113
```

### 2. 平铺显示

直接遍历`nfts`数组，每个NFT独立展示（如上面的示例代码）。

---

## ⚠️ 重要注意事项

### 1. 唯一标识符

**必须使用 `orderNo + tokenId` 组合作为key**：

```vue
<!-- ✅ 正确 -->
<div v-for="nft in nfts" :key="`${nft.orderNo}-${nft.tokenId}`">

<!-- ❌ 错误：tokenId可能重复（不同订单） -->
<div v-for="nft in nfts" :key="nft.tokenId">
```

### 2. 字段名称（重要！）

**使用实际的字段名**：
- ✅ `image` (不是 imageUrl)
- ✅ `mintTime` (不是 mintedAt)
- ✅ `tokenId` (字符串类型)

### 3. 时间格式处理

`mintTime` 是 ISO 8601 格式字符串：

```javascript
// 格式化显示
new Date(nft.mintTime).toLocaleString('zh-CN')
// 输出: "2025/10/11 22:49:13"

// 仅显示日期
new Date(nft.mintTime).toLocaleDateString('zh-CN')
// 输出: "2025/10/11"
```

### 4. 分页逻辑

- `total`: NFT总数（展开后）
- `totalPages`: 基于订单数计算
- 翻页时，同一订单的所有NFT在同一页显示

---

## 🧪 测试建议

### 测试场景

1. **单个NFT订单**
   - quantity = 1
   - 返回1个NFT对象

2. **批量NFT订单（5个）**
   - quantity = 5
   - 返回5个独立NFT对象
   - 每个tokenId不同
   - 所有orderNo相同

3. **混合订单**
   - 同时有单个和批量订单
   - 验证total和orderCount正确

### 测试命令

```bash
# 测试API
curl "https://iaskj.work/api/nfts/my-collection?wallet_address=0x8f4a4725f018efce0977ac2865b4f2a18c867de4&page=1&page_size=10"
```

---

