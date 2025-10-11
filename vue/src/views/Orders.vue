<template>
  <div class="page">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading">
      <div class="loading-text">加载中...</div>
    </div>
    
    <!-- 错误状态 -->
    <div v-else-if="error" class="error" @click="loadOrders">
      <div class="error-icon">📡</div>
      <div class="error-text">{{ error }}</div>
      <div class="error-hint">点击屏幕刷新</div>
      <div v-if="loading" class="loading-spinner-large"></div>
    </div>
    
    <!-- 订单列表 -->
    <div v-else-if="orders.length > 0" class="orders-list">
      <div 
        v-for="order in orders" 
        :key="order.orderNo || order.order_no" 
        class="order-card"
        @click="showOrderDetail(order)"
      >
        <div class="order-header">
          <div class="order-info">
            <div class="order-no">订单号: {{ order.orderNo || order.order_no }}</div>
            <div class="order-time">{{ formatTime(order.createdAt || order.created_at) }}</div>
          </div>
          <div class="order-status" :class="getStatusClass(order.paymentStatus || order.payment_status)">
            {{ getStatusText(order.paymentStatus || order.payment_status, order.orderStatus || order.order_status) }}
          </div>
        </div>
        
        <div class="order-content">
          <div class="product-info">
            <div class="product-name">{{ order.productName || '旅游卡NFT' }}</div>
            <div class="product-price">{{ order.amount || order.totalAmount }} USDT</div>
          </div>
          
          <div class="shipping-info">
            <div class="shipping-item">
              <span class="label">收货人:</span>
              <span class="value">{{ order.shippingName || order.shipping_name }}</span>
            </div>
            <div class="shipping-item">
              <span class="label">联系电话:</span>
              <span class="value">{{ order.shippingPhone || order.shipping_phone }}</span>
            </div>
          </div>
          
          <div v-if="order.paymentTxHash || order.payment_tx_hash" class="tx-info">
            <span class="label">交易哈希:</span>
            <span class="tx-hash" @click.stop="copyTxHash(order.paymentTxHash || order.payment_tx_hash)">
              {{ formatTxHash(order.paymentTxHash || order.payment_tx_hash) }}
            </span>
          </div>
        </div>
        
        <div class="order-actions">
          <button 
            v-if="order.paymentStatus === 'pending' || order.payment_status === 'pending'"
            class="btn btn-pay" 
            @click.stop="continuePayment(order)"
          >
            继续支付
          </button>
          <button 
            v-if="order.paymentTxHash || order.payment_tx_hash"
            class="btn btn-view" 
            @click.stop="viewOnBscScan(order.paymentTxHash || order.payment_tx_hash)"
          >
            查看交易
          </button>
        </div>
      </div>
    </div>
    
    <!-- 空状态 -->
    <div v-else class="empty">
      <div class="empty-icon">📦</div>
      <div class="empty-text">暂无订单</div>
      <div class="empty-hint">购买NFT后订单将显示在这里</div>
    </div>
    
    <!-- 订单详情弹窗 -->
    <div v-if="showDetailModal && selectedOrder" class="modal-overlay" @click="closeDetail">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>订单详情</h2>
          <button class="close-btn" @click="closeDetail">×</button>
        </div>
        <div class="modal-body">
          <div class="detail-section">
            <h3>订单信息</h3>
            <div class="detail-item">
              <span class="label">订单号:</span>
              <span class="value">{{ selectedOrder.orderNo || selectedOrder.order_no }}</span>
            </div>
            <div class="detail-item">
              <span class="label">创建时间:</span>
              <span class="value">{{ formatTime(selectedOrder.createdAt || selectedOrder.created_at) }}</span>
            </div>
            <div class="detail-item">
              <span class="label">支付状态:</span>
              <span class="value" :class="getStatusClass(selectedOrder.paymentStatus || selectedOrder.payment_status)">
                {{ getStatusText(selectedOrder.paymentStatus || selectedOrder.payment_status, selectedOrder.orderStatus || selectedOrder.order_status) }}
              </span>
            </div>
            <div class="detail-item">
              <span class="label">订单金额:</span>
              <span class="value">{{ selectedOrder.amount || selectedOrder.totalAmount }} USDT</span>
            </div>
          </div>
          
          <div class="detail-section">
            <h3>收货信息</h3>
            <div class="detail-item">
              <span class="label">收货人:</span>
              <span class="value">{{ selectedOrder.shippingName || selectedOrder.shipping_name }}</span>
            </div>
            <div class="detail-item">
              <span class="label">联系电话:</span>
              <span class="value">{{ selectedOrder.shippingPhone || selectedOrder.shipping_phone }}</span>
            </div>
            <div class="detail-item">
              <span class="label">收货地址:</span>
              <span class="value">{{ selectedOrder.shippingAddress || selectedOrder.shipping_address }}</span>
            </div>
          </div>
          
          <div v-if="selectedOrder.paymentTxHash || selectedOrder.payment_tx_hash" class="detail-section">
            <h3>交易信息</h3>
            <div class="detail-item">
              <span class="label">交易哈希:</span>
              <span class="value tx-hash" @click="copyTxHash(selectedOrder.paymentTxHash || selectedOrder.payment_tx_hash)">
                {{ selectedOrder.paymentTxHash || selectedOrder.payment_tx_hash }}
              </span>
            </div>
            <div class="detail-item">
              <span class="label">支付金额:</span>
              <span class="value">{{ selectedOrder.paidAmount || selectedOrder.paid_amount }} USDT</span>
            </div>
          </div>
          
          <div v-if="selectedOrder.rewards" class="detail-section">
            <h3>购买权益</h3>
            <div class="rewards-list">
              <div class="reward-item">
                <span class="reward-icon">💰</span>
                <span class="reward-text">{{ formatAmount(selectedOrder.rewards.isa?.amount) }} ISA</span>
              </div>
              <div class="reward-item">
                <span class="reward-icon">⚡</span>
                <span class="reward-text">{{ formatAmount(selectedOrder.rewards.lif?.amount) }} LIF</span>
              </div>
              <div class="reward-item">
                <span class="reward-icon">🎫</span>
                <span class="reward-text">1张旅游卡NFT</span>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-close" @click="closeDetail">关闭</button>
          <button 
            v-if="selectedOrder.paymentTxHash || selectedOrder.payment_tx_hash"
            class="btn btn-primary" 
            @click="viewOnBscScan(selectedOrder.paymentTxHash || selectedOrder.payment_tx_hash)"
          >
            查看交易
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { getOrders, getOrderDetail } from '@/utils/api'

const userStore = useUserStore()
const orders = ref([])
const loading = ref(false)
const error = ref('')
const showDetailModal = ref(false)
const selectedOrder = ref(null)

// 计算属性
const walletAddress = computed(() => userStore.walletAddress)

// 加载订单列表
const loadOrders = async () => {
  if (!walletAddress.value) {
    error.value = '请先连接钱包'
    return
  }
  
  loading.value = true
  error.value = ''
  try {
    const res = await getOrders(walletAddress.value)
    console.log('订单API响应:', res)
    console.log('订单数据:', res.data)
    
    // 根据testbuy.html的实现，尝试不同的数据结构
    const items = res?.data?.items || res?.data?.orders || res?.data || []
    console.log('解析的订单列表:', items)
    
    orders.value = items
  } catch (e) {
    console.error('获取订单失败:', e)
    error.value = e.message || '加载失败'
  } finally {
    loading.value = false
  }
}

// 显示订单详情
const showOrderDetail = async (order) => {
  try {
    const res = await getOrderDetail(order.orderNo || order.order_no, walletAddress.value)
    selectedOrder.value = res.data
    showDetailModal.value = true
  } catch (e) {
    ElMessage.error('获取订单详情失败: ' + e.message)
  }
}

// 关闭详情弹窗
const closeDetail = () => {
  showDetailModal.value = false
  selectedOrder.value = null
}

// 继续支付
const continuePayment = (order) => {
  ElMessage.info('请返回首页重新购买')
}

// 查看BSC交易
const viewOnBscScan = (txHash) => {
  window.open(`https://bscscan.com/tx/${txHash}`, '_blank')
}

// 复制交易哈希
const copyTxHash = async (txHash) => {
  try {
    await navigator.clipboard.writeText(txHash)
    ElMessage.success('交易哈希已复制')
  } catch (e) {
    ElMessage.error('复制失败')
  }
}

// 格式化时间
const formatTime = (timestamp) => {
  if (!timestamp) return '-'
  const date = new Date(timestamp)
  return date.toLocaleString('zh-CN')
}

// 格式化交易哈希
const formatTxHash = (txHash) => {
  if (!txHash) return '-'
  return `${txHash.slice(0, 10)}...${txHash.slice(-8)}`
}

// 格式化金额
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

// 获取状态样式类
const getStatusClass = (paymentStatus) => {
  switch (paymentStatus) {
    case 'confirmed':
      return 'status-confirmed'
    case 'pending':
      return 'status-pending'
    case 'failed':
      return 'status-failed'
    default:
      return 'status-unknown'
  }
}

// 获取状态文字
const getStatusText = (paymentStatus, orderStatus) => {
  switch (paymentStatus) {
    case 'confirmed':
      return orderStatus === 'completed' ? '已完成' : '支付成功'
    case 'pending':
      return '待支付'
    case 'failed':
      return '支付失败'
    default:
      return '已取消'
  }
}

onMounted(() => {
  loadOrders()
})
</script>

<style scoped>
.page {
  padding: 12px;
}

/* 加载状态 */
.loading {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
}

.loading-text {
  font-size: 16px;
  color: #909399;
}

/* 错误状态 */
.error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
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

.error-text {
  font-size: 16px;
  color: #f56c6c;
  margin-bottom: 8px;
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
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 订单列表 */
.orders-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.order-card {
  background: white;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: transform 0.2s;
}

.order-card:hover {
  transform: translateY(-2px);
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.order-info {
  flex: 1;
}

.order-no {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}

.order-time {
  font-size: 12px;
  color: #909399;
}

.order-status {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.status-confirmed {
  background: #f0f9ff;
  color: #67c23a;
}

.status-pending {
  background: #fef0f0;
  color: #e6a23c;
}

.status-failed {
  background: #fef0f0;
  color: #f56c6c;
}

.status-unknown {
  background: #f5f7fa;
  color: #909399;
}

.order-content {
  margin-bottom: 12px;
}

.product-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.product-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.product-price {
  font-size: 16px;
  font-weight: 600;
  color: #409eff;
}

.shipping-info {
  margin-bottom: 8px;
}

.shipping-item {
  display: flex;
  gap: 8px;
  margin-bottom: 4px;
}

.shipping-item .label {
  font-size: 12px;
  color: #909399;
  width: 60px;
}

.shipping-item .value {
  font-size: 12px;
  color: #606266;
}

.tx-info {
  display: flex;
  gap: 8px;
  align-items: center;
}

.tx-info .label {
  font-size: 12px;
  color: #909399;
}

.tx-hash {
  font-size: 12px;
  color: #409eff;
  cursor: pointer;
  font-family: monospace;
}

.tx-hash:hover {
  text-decoration: underline;
}

.order-actions {
  display: flex;
  gap: 8px;
}

.btn {
  padding: 6px 12px;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
}

.btn-pay {
  background: #409eff;
  color: white;
}

.btn-pay:hover {
  background: #337ecc;
}

.btn-view {
  background: #f5f7fa;
  color: #606266;
  border: 1px solid #dcdfe6;
}

.btn-view:hover {
  background: #ecf5ff;
  color: #409eff;
}

/* 空状态 */
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: #909399;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
  opacity: 0.6;
}

.empty-text {
  font-size: 16px;
  margin-bottom: 8px;
}

.empty-hint {
  font-size: 14px;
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
  border-radius: 12px;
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
  padding: 20px 24px;
  border-bottom: 1px solid #ebeef5;
  position: sticky;
  top: 0;
  background: white;
  z-index: 10;
}

.modal-header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  font-size: 20px;
  cursor: pointer;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
}

.close-btn:hover {
  background: #f5f7fa;
  color: #606266;
}

.modal-body {
  padding: 24px;
}

.detail-section {
  margin-bottom: 24px;
}

.detail-section h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.detail-item {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
  align-items: flex-start;
}

.detail-item .label {
  font-size: 14px;
  color: #909399;
  width: 80px;
  flex-shrink: 0;
}

.detail-item .value {
  font-size: 14px;
  color: #303133;
  word-break: break-all;
}

.rewards-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.reward-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #f8f9fa;
  border-radius: 6px;
}

.reward-icon {
  font-size: 16px;
}

.reward-text {
  font-size: 14px;
  color: #303133;
}

.modal-footer {
  display: flex;
  gap: 12px;
  padding: 16px 24px;
  border-top: 1px solid #ebeef5;
  justify-content: flex-end;
}

.btn-close {
  background: #f5f7fa;
  color: #606266;
  border: 1px solid #dcdfe6;
}

.btn-close:hover {
  background: #ecf5ff;
  color: #409eff;
}

.btn-primary {
  background: #409eff;
  color: white;
}

.btn-primary:hover {
  background: #337ecc;
}
</style>


