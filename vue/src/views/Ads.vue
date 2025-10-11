<template>
  <div class="page">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">
      <div class="loading-spinner"></div>
      <div class="loading-text">加载中...</div>
    </div>

    <!-- 空状态 -->
    <div v-else-if="!purchasedNFTs.length" class="empty-state">
      <div class="empty-icon">🎫</div>
      <div class="empty-text">暂无已购买的NFT</div>
      <div class="empty-hint">购买NFT后，您购买的NFT将在这里显示</div>
      <a class="buy-link" @click="goToHome">去购买NFT</a>
    </div>

    <!-- NFT列表 -->
    <div v-else class="nft-list">
      <div class="list-header">
        <h2 class="list-title">我的NFT收藏</h2>
        <div class="nft-count">共 {{ purchasedNFTs.length }} 个</div>
      </div>
      
      <div class="nft-grid">
        <div 
          v-for="nft in purchasedNFTs" 
          :key="nft.id" 
          class="nft-card"
          @click="viewNFTDetail(nft)"
        >
          <!-- NFT图片区域 -->
          <div class="nft-image-section">
            <div class="nft-image-container">
              <img :src="nft.image || nft.imageUrl" :alt="nft.name" @error="handleImageError" />
              <div class="nft-badge">已拥有</div>
            </div>
          </div>
          
          <!-- NFT信息区域 -->
          <div class="nft-info-section">
            <div class="nft-title">{{ nft.name }}</div>
            <div class="nft-meta-info">
              <span class="token-id">#{{ nft.tokenId }}</span>
            </div>
            <div class="nft-description">{{ nft.description }}</div>
            <div class="nft-details">
              <div class="detail-item">
                <span class="detail-label">订单号:</span>
                <span class="detail-value">{{ nft.orderNo }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">铸造时间:</span>
                <span class="detail-value">{{ formatDate(nft.mintedAt) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { getPurchasedNFTs } from '@/utils/api'

const router = useRouter()
const userStore = useUserStore()

const loading = ref(false)
const purchasedNFTs = ref([])

// 计算属性：钱包地址
const walletAddress = computed(() => userStore.walletAddress)

// 获取已购买的NFT
const fetchPurchasedNFTs = async () => {
  if (!walletAddress.value) {
    ElMessage.warning('请先连接钱包')
    return
  }

  try {
    loading.value = true
    const response = await getPurchasedNFTs(walletAddress.value)
    console.log('NFT API响应:', response)
    
    // 根据API返回的数据结构解析NFT列表
    const nfts = response.data?.nfts || []
    console.log('解析的NFT列表:', nfts)
    
    // 打印每个NFT的图片字段
    nfts.forEach((nft, index) => {
      console.log(`NFT ${index + 1}:`, {
        name: nft.name,
        image: nft.image,
        imageUrl: nft.imageUrl,
        id: nft.id,
        tokenId: nft.tokenId
      })
    })
    
    purchasedNFTs.value = nfts
  } catch (error) {
    console.error('获取已购买NFT失败:', error)
    ElMessage.error('获取NFT列表失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 处理图片加载错误
const handleImageError = (event) => {
  console.log('图片加载失败:', event.target.src)
  
  // 如果默认图片也加载失败，使用占位符
  if (event.target.src.includes('hat.png')) {
    event.target.style.display = 'none'
    // 检查是否已经有占位符
    if (!event.target.parentNode.querySelector('.image-placeholder')) {
      const placeholder = document.createElement('div')
      placeholder.className = 'image-placeholder'
      placeholder.innerHTML = `
        <div class="placeholder-icon">🖼️</div>
        <div class="placeholder-text">图片加载失败</div>
      `
      event.target.parentNode.appendChild(placeholder)
    }
  } else {
    // 第一次尝试加载默认图片
    console.log('尝试加载默认图片: /hat.png')
    event.target.src = '/hat.png'
  }
}

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return '未知'
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 查看NFT详情
const viewNFTDetail = (nft) => {
  // 这里可以跳转到NFT详情页面或显示详情弹窗
  ElMessage.info(`查看NFT详情：${nft.name}`)
}

// 跳转到首页购买NFT
const goToHome = () => {
  router.push('/home')
}

// 监听钱包地址变化
const watchWalletAddress = () => {
  if (walletAddress.value) {
    fetchPurchasedNFTs()
  } else {
    purchasedNFTs.value = []
  }
}

onMounted(() => {
  watchWalletAddress()
})

// 监听钱包地址变化
import { watch } from 'vue'
watch(walletAddress, watchWalletAddress)
</script>

<style scoped>
.page {
  padding: 0;
  min-height: 100vh;
  background: #f5f5f5;
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 400px;
  text-align: center;
  padding: 12px;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #409eff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

.loading-text {
  font-size: 14px;
  color: #909399;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 400px;
  text-align: center;
  color: #909399;
  padding: 12px;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
  opacity: 0.6;
}

.empty-text {
  font-size: 16px;
  font-weight: 500;
  color: #606266;
  margin-bottom: 8px;
}

.empty-hint {
  font-size: 14px;
  color: #909399;
  margin-bottom: 24px;
}

.buy-link {
  color: #606266;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
  transition: color 0.2s;
  border-bottom: 1px solid transparent;
}

.buy-link:hover {
  color: #303133;
  border-bottom-color: #303133;
}

/* NFT列表 */
.nft-list {
  width: 100%;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 12px 12px 0;
}

.list-title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.nft-count {
  font-size: 14px;
  color: #909399;
}

/* NFT网格 - 双列瀑布流布局 */
.nft-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding: 0 12px;
  width: 100%;
  box-sizing: border-box;
}

/* NFT卡片 */
.nft-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: all 0.3s ease;
}

.nft-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

/* NFT图片区域 */
.nft-image-section {
  position: relative;
  width: 100%;
  height: 140px;
  background: #f8f9fa;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px;
}

.nft-image-container {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nft-image-container img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  transition: transform 0.2s;
}

.image-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  color: #909399;
  border: 2px dashed #dcdfe6;
  border-radius: 8px;
}

.placeholder-icon {
  font-size: 48px;
  margin-bottom: 8px;
  opacity: 0.6;
}

.placeholder-text {
  font-size: 12px;
  text-align: center;
}

.nft-card:hover .nft-image-container img {
  transform: scale(1.02);
}

.nft-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  background: #67c23a;
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

/* NFT信息区域 */
.nft-info-section {
  padding: 12px;
}

.nft-title {
  font-size: 14px;
  font-weight: 500;
  color: #1a1a1a;
  margin-bottom: 8px;
  line-height: 1.3;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  text-align: left;
}

.nft-meta-info {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.token-id {
  background: #f0f9ff;
  color: #409eff;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
}

.nft-description {
  font-size: 12px;
  color: #64748b;
  margin-bottom: 8px;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.nft-details {
  border-top: 1px solid #f0f0f0;
  padding-top: 8px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
  font-size: 11px;
}

.detail-item:last-child {
  margin-bottom: 0;
}

.detail-label {
  color: #909399;
  font-weight: 500;
}

.detail-value {
  color: #303133;
  font-weight: 600;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .nft-grid {
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    padding: 0 8px;
  }
  
  .list-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .nft-image-section {
    height: 120px;
  }
  
  .nft-info-section {
    padding: 8px;
  }
}

@media (max-width: 480px) {
  .page {
    padding: 8px;
  }
  
  .nft-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .nft-image-section {
    height: 140px;
  }
}
</style>


