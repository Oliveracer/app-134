<template>
  <div class="page">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading">
      <div class="loading-text">加载中...</div>
    </div>
    
    <!-- 错误状态 -->
    <div v-else-if="error" class="error" @click="loadProducts">
      <div class="error-icon">📡</div>
      <div class="error-text">{{ error }}</div>
      <div class="error-hint">点击屏幕刷新</div>
      <div v-if="loading" class="loading-spinner-large"></div>
    </div>
    
            <!-- NFT产品列表 -->
            <div v-else-if="products.length > 0" class="nft-grid">
              <div 
                v-for="product in products" 
                :key="product.id" 
                class="nft-card"
                @click="showDetail(product)"
              >
                <!-- NFT图片区域 -->
                <div class="nft-image-section">
                  <div class="nft-image-container">
                    <img :src="product.image" :alt="product.name" />
                    <div v-if="!product.available" class="sold-out-overlay">已售罄</div>
                  </div>
                </div>
                
                <!-- 产品信息区域 -->
                <div class="nft-info-section">
                  <div class="nft-title">冰雪文旅NFT</div>
                  <div class="nft-limited-info">
                    <span class="limited-badge">限量</span>
                    <span class="limited-quantity">{{ product.supply.remaining }}份</span>
                  </div>
                  <div class="nft-price">
                    <svg class="usdt-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                      <circle cx="24" cy="24" r="20" fill="#26a69a"></circle>
                      <rect width="18" height="5" x="15" y="13" fill="#fff"></rect>
                      <path fill="#fff" d="M24,21c-4.457,0-12,0.737-12,3.5S19.543,28,24,28s12-0.737,12-3.5S28.457,21,24,21z M24,26 c-5.523,0-10-0.895-10-2c0-1.105,4.477-2,10-2s10,0.895,10,2C34,25.105,29.523,26,24,26z"></path>
                      <path fill="#fff" d="M24,24c1.095,0,2.093-0.037,3-0.098V13h-6v10.902C21.907,23.963,22.905,24,24,24z"></path>
                      <path fill="#fff" d="M25.723,25.968c-0.111,0.004-0.223,0.007-0.336,0.01C24.932,25.991,24.472,26,24,26 s-0.932-0.009-1.387-0.021c-0.113-0.003-0.225-0.006-0.336-0.01c-0.435-0.015-0.863-0.034-1.277-0.06V36h6V25.908 C26.586,25.934,26.158,25.953,25.723,25.968z"></path>
                    </svg>
                    <span class="price-value">{{ product.price }}{{ product.currency }}</span>
                  </div>
                </div>
              </div>
            </div>
    
    <!-- 空状态 -->
    <div v-else class="empty">
      <div class="empty-text">暂无NFT产品</div>
    </div>
    
    <!-- NFT详情弹窗 -->
    <div v-if="showDetailModal" class="modal-overlay" @click="closeDetail">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>{{ selectedProduct?.name }}</h2>
          <button class="close-btn" @click="closeDetail">×</button>
        </div>
        <div class="modal-body" v-if="selectedProduct">
          <!-- NFT卡片 -->
          <div class="nft-card-container">
            <div class="nft-stamp-card">
              <div class="stamp-image">
                <img :src="selectedProduct.image" :alt="selectedProduct.name" />
              </div>
              <div class="stamp-footer">
                <span class="stamp-title">冰雪文旅VIP</span>
                <div class="stamp-dots">•••</div>
              </div>
            </div>
          </div>
          
          <!-- NFT详情区域 -->
          <div class="nft-details-section">
            <div class="nft-title">冰雪文旅NFT</div>
            <div class="nft-limited-info">
              <span class="limited-tag">限量</span>
              <span class="limited-count">{{ selectedProduct.supply.total }}份</span>
            </div>
            <div class="nft-divider"></div>
            <div class="nft-benefits-link">NFT的权益</div>
          </div>
          
          <!-- 权益详情 -->
          <div class="benefits-detail-section">
            <div class="benefits-title">生态文明冰雪文旅VIP</div>
            <div class="benefits-description">
              20次免门票资格 (凭实体卡入场), 每次门票单价198元
            </div>
            <div class="benefits-list">
              <div class="benefit-item">
                <div class="benefit-check">✓</div>
                <div class="benefit-text">玉泉鹿鸣谷 (原玉泉国际狩猎场)</div>
              </div>
              <div class="benefit-item">
                <div class="benefit-check">✓</div>
                <div class="benefit-text">太平湖温泉酒店</div>
              </div>
              <div class="benefit-item">
                <div class="benefit-check">✓</div>
                <div class="benefit-text">上京国际滑雪场</div>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button 
            class="buy-now-btn" 
            :class="{ 'wallet-required': !isWalletConnected }"
            :disabled="!selectedProduct?.available || !isWalletConnected"
            @click="buyNFT"
          >
            {{ getBuyButtonText() }}
          </button>
        </div>
      </div>
    </div>
    
    <!-- 购买弹窗 -->
    <BuyModal 
      v-if="showBuyModal && selectedProduct"
      :product="selectedProduct"
      @close="showBuyModal = false"
      @success="handleBuySuccess"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { getNFTProducts } from '@/utils/api'
import { useUserStore } from '@/stores/user'
import BuyModal from '@/components/BuyModal.vue'

const userStore = useUserStore()
const products = ref([])
const loading = ref(false)
const error = ref('')
const showDetailModal = ref(false)
const selectedProduct = ref(null)
const showBuyModal = ref(false)

// 计算属性
const isWalletConnected = computed(() => !!userStore.walletAddress)

const loadProducts = async () => {
  loading.value = true
  error.value = ''
  try {
    const res = await getNFTProducts()
    products.value = res.data ? [res.data.product] : []
  } catch (e) {
    error.value = e.message || '加载失败'
  } finally {
    loading.value = false
  }
}

const showDetail = (product) => {
  selectedProduct.value = product
  showDetailModal.value = true
}

const closeDetail = () => {
  showDetailModal.value = false
  selectedProduct.value = null
}

const getBuyButtonText = () => {
  if (!isWalletConnected.value) {
    return '请先连接钱包'
  }
  if (!selectedProduct.value?.available) {
    return '已售罄'
  }
  return '立即购买'
}

const buyNFT = () => {
  if (!selectedProduct.value) return
  
  // 检查钱包连接状态
  if (!isWalletConnected.value) {
    return // 按钮已禁用，不会执行到这里
  }
  
  showBuyModal.value = true
}

// 格式化金额显示，避免过长的小数
const formatAmount = (amount) => {
  if (!amount) return '0'
  const num = parseFloat(amount)
  if (num >= 1000) {
    return num.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
  } else if (num >= 1) {
    return num.toFixed(2)
  } else {
    return num.toFixed(4)
  }
}

const handleBuySuccess = () => {
  // 购买成功后刷新产品列表
  loadProducts()
}

onMounted(loadProducts)
</script>

<style scoped>
.page {
  padding: 12px;
  min-height: 100vh;
}

.loading, .error, .empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  text-align: center;
}

.loading-text, .error-text, .empty-text {
  font-size: 16px;
  color: #606266;
  margin-bottom: 12px;
}

.error-text {
  color: #f56c6c;
}

.error {
  cursor: pointer;
  transition: background-color 0.2s;
}

.error:hover {
  background-color: rgba(0, 0, 0, 0.02);
}

.error-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.6;
}

.error-hint {
  font-size: 14px;
  color: #909399;
  margin-bottom: 16px;
}

.loading-spinner-large {
  width: 32px;
  height: 32px;
  border: 3px solid transparent;
  border-top: 3px solid #409eff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 16px auto 0;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.nft-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding: 0 12px;
}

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
  overflow: hidden;
}

.nft-image-container img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center;
}

.sold-out-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(245, 108, 108, 0.9);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
}

/* 产品信息区域 */
.nft-info-section {
  padding: 12px;
}

.nft-card .nft-title {
  font-size: 14px !important;
  font-weight: 500 !important;
  color: #1a1a1a !important;
  margin-bottom: 8px !important;
  line-height: 1.3 !important;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;
  text-align: left !important;
}

.nft-limited-info {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  margin-left: -6px;
}

.limited-badge {
  background: #4ade80;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 500;
  margin-left: -25px;
}

.limited-quantity {
  font-size: 12px;
  color: #1a1a1a;
  font-weight: 500;
}

.nft-price {
  display: flex;
  align-items: center;
  gap: 4px;
}

.usdt-icon {
  width: 16px;
  height: 16px;
}

.price-value {
  font-size: 12px;
  font-weight: 500;
  color: #4ade80;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 8px;
  max-width: 90vw;
  max-height: 90vh;
  overflow-y: auto;
  width: 100%;
  max-width: 500px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #ebeef5;
  position: sticky;
  top: 0;
  background: white;
  z-index: 10;
}

.modal-header h2 {
  margin: 0;
  font-size: 18px;
  color: #303133;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  color: #909399;
  cursor: pointer;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: sticky;
  top: 16px;
  z-index: 11;
}

.modal-body {
  padding: 0;
}

/* NFT卡片容器 */
.nft-card-container {
  padding: 24px 24px 0;
  text-align: center;
}

.nft-stamp-card {
  position: relative;
  display: inline-block;
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  border: 2px solid #e0e0e0;
}

/* 邮票边缘效果 */
.nft-stamp-card::before {
  content: '';
  position: absolute;
  top: -2px;
  left: -2px;
  right: -2px;
  bottom: -2px;
  background: repeating-linear-gradient(
    45deg,
    transparent,
    transparent 8px,
    #e0e0e0 8px,
    #e0e0e0 10px
  );
  z-index: -1;
  border-radius: 14px;
}

.stamp-image {
  width: 280px;
  height: 200px;
  overflow: hidden;
}

.stamp-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.stamp-footer {
  background: #1e3a8a;
  color: white;
  padding: 8px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stamp-title {
  font-size: 14px;
  font-weight: 600;
}

.stamp-dots {
  font-size: 12px;
  opacity: 0.8;
}

/* NFT详情区域 */
.nft-details-section {
  background: linear-gradient(135deg, #e0f2fe 0%, #ffffff 100%);
  padding: 20px 24px;
  text-align: center;
  position: relative;
}

.nft-details-section::before {
  content: '';
  position: absolute;
  top: -10px;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 10px solid transparent;
  border-right: 10px solid transparent;
  border-bottom: 10px solid #e0f2fe;
}

.nft-title {
  font-size: 24px;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 12px;
}

.nft-limited-info {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 12px;
}

.limited-tag {
  background: #4ade80;
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.limited-count {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a1a;
}

.nft-divider {
  width: 100%;
  height: 1px;
  background: #e0e0e0;
  margin: 12px 0;
}

.nft-benefits-link {
  font-size: 14px;
  color: #666;
  cursor: pointer;
  text-decoration: underline;
}

/* 权益详情区域 */
.benefits-detail-section {
  background: white;
  padding: 24px;
}

.benefits-title {
  font-size: 18px;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 8px;
}

.benefits-description {
  font-size: 14px;
  color: #666;
  margin-bottom: 16px;
  line-height: 1.4;
}

.benefits-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.benefit-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.benefit-check {
  width: 20px;
  height: 20px;
  background: #4ade80;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
}

.benefit-text {
  font-size: 14px;
  color: #1a1a1a;
  line-height: 1.4;
}

.modal-footer {
  padding: 20px 24px;
  border-top: 1px solid #ebeef5;
}

.buy-now-btn {
  width: 100%;
  height: 48px;
  background: #1a1a1a;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.buy-now-btn:hover:not(:disabled) {
  background: #333;
  transform: translateY(-1px);
}

.buy-now-btn:disabled {
  background: #c0c4cc;
  cursor: not-allowed;
  transform: none;
}

.buy-now-btn.wallet-required {
  background: #f56c6c;
  color: white;
}

.buy-now-btn.wallet-required:disabled {
  background: #f56c6c;
  opacity: 0.7;
}
</style>


