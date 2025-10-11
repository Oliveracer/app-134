<template>
  <div class="modal-overlay" @click="$emit('close')">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h2>购买 {{ product.name }}</h2>
        <button class="close-btn" @click="$emit('close')">×</button>
      </div>
      
      <div class="modal-body">
        <!-- 状态提示 -->
        <div v-if="status" class="status-alert" :class="statusClass">
          {{ status }}
        </div>
        
        <!-- 产品信息 -->
        <div class="product-info">
          <div class="info-item">
            <span class="label">💰 价格:</span>
            <span class="value">{{ product.price }} {{ product.currency }}</span>
          </div>
          <div class="info-item">
            <span class="label">🎁 赠送:</span>
            <span class="value">{{ formatAmount(product.rewards.isa.amount) }} ISA + {{ formatAmount(product.rewards.lif.amount) }} LIF</span>
          </div>
          <div class="info-item">
            <span class="label">📦 库存:</span>
            <span class="value">{{ product.supply.remaining }} 件</span>
          </div>
        </div>
        
        <!-- 表单 -->
        <div class="form-section">
          <div class="form-group">
            <div class="form-label-row">
              <label class="form-label">邀请码 *</label>
              <span v-if="inviteLocked" class="auto-fill-tag">已购买用户</span>
            </div>
            <div v-if="inviteLocked" class="auto-fill-hint">您已购买过NFT，邀请码已锁定不可修改</div>
            <div v-else class="auto-fill-hint">首次购买用户，请输入邀请码</div>
            <input
              v-model="form.inviteCode"
              type="text"
              class="form-input"
              :class="{ 'auto-filled': inviteLocked }"
              placeholder="请输入邀请码"
              maxlength="20"
              :disabled="loading || inviteLocked"
              :readonly="inviteLocked"
            />
          </div>
          
          <!-- 收货地址选择 -->
          <div class="form-group">
            <div class="address-header">
              <label class="form-label">收货地址 *</label>
              <button type="button" class="btn-manage-address" @click="showAddressManager = true" :disabled="loading">
                管理地址
              </button>
            </div>
            
            <!-- 地址选择 -->
            <div v-if="addresses.length > 0" class="address-selector">
              <div 
                v-for="addr in addresses" 
                :key="addr.id"
                class="address-option"
                :class="{ active: selectedAddressId === addr.id }"
                @click="selectAddress(addr)"
              >
                <div class="address-info">
                  <div class="address-main">
                    <span class="recipient">{{ addr.recipientName }}</span>
                    <span class="phone">{{ addr.phoneNumber }}</span>
                    <span v-if="addr.isDefault" class="default-tag">默认</span>
                  </div>
                  <div class="address-detail">{{ formatAddress(addr) }}</div>
                </div>
                <div class="address-radio">
                  <input type="radio" :checked="selectedAddressId === addr.id" />
                </div>
              </div>
            </div>
            
            <!-- 无地址提示 -->
            <div v-else class="no-address">
              <div class="no-address-text">暂无收货地址</div>
              <button type="button" class="btn-add-address" @click="showAddressManager = true" :disabled="loading">
                添加地址
              </button>
            </div>
          </div>
        </div>
        
        <!-- 地址管理弹窗 -->
        <div v-if="showAddressManager" class="address-manager-overlay" @click="showAddressManager = false">
          <div class="address-manager-modal" @click.stop>
            <div class="address-manager-header">
              <h3>收货地址管理</h3>
              <button class="close-btn" @click="showAddressManager = false">×</button>
            </div>
            <div class="address-manager-body">
              <div class="address-list">
                <div v-for="addr in addresses" :key="addr.id" class="address-item">
                  <div class="address-content">
                    <div class="address-main">
                      <span class="recipient">{{ addr.recipientName }}</span>
                      <span class="phone">{{ addr.phoneNumber }}</span>
                      <span v-if="addr.isDefault" class="default-tag">默认</span>
                    </div>
                    <div class="address-detail">{{ formatAddress(addr) }}</div>
                  </div>
                  <div class="address-actions">
                    <button class="btn-edit" @click="editAddress(addr)">编辑</button>
                    <button class="btn-delete" @click="deleteAddress(addr)">删除</button>
                  </div>
                </div>
              </div>
              <div class="address-manager-footer">
                <button class="btn-add-new" @click="addNewAddress">添加新地址</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="modal-footer">
        <button class="btn btn-cancel" @click="$emit('close')" :disabled="loading">
          取消
        </button>
        <button class="btn btn-buy" @click="handleBuy" :disabled="loading || !canBuy">
          <span v-if="loading" class="loading-spinner"></span>
          {{ loading ? '处理中...' : '确认购买' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { createOrder, confirmPayment, validateInviteCode, getUserProfile, getShippingAddresses, createShippingAddress, updateShippingAddress, deleteShippingAddress } from '@/utils/api'
import { 
  checkWallet, 
  connectWallet, 
  switchToBNBChain, 
  checkUserBalance,
  checkUSDTAllowance, 
  approveUSDT, 
  callPaymentContract, 
  pollPaymentStatus,
  validateConfig,
  testRpcConnection
} from '@/utils/web3'

const props = defineProps({
  product: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['close', 'success'])

// 用户状态
const userStore = useUserStore()

// 响应式数据
const loading = ref(false)
const status = ref('')
const addresses = ref([])
const selectedAddressId = ref(null)
const showAddressManager = ref(false)
const autoFilledInviteCode = ref('')

const form = ref({
  inviteCode: '',
  shippingName: '',
  shippingPhone: '',
  shippingAddress: ''
})

// 计算属性
const canBuy = computed(() => {
  // 新用户必须手动填写邀请码；已购买用户则允许锁定状态下直接购买
  const hasInviteInput = form.value.inviteCode.trim().length > 0
  return (!!hasInviteInput) && !!selectedAddressId.value
})

const selectedAddress = computed(() => {
  return addresses.value.find(addr => addr.id === selectedAddressId.value)
})

// 显式的邀请锁定标志：当用户资料存在 referrerInviteCode 时锁定
const inviteLocked = ref(false)

const statusClass = computed(() => {
  if (status.value.includes('失败') || status.value.includes('错误')) {
    return 'error'
  } else if (status.value.includes('成功') || status.value.includes('完成')) {
    return 'success'
  } else {
    return 'info'
  }
})

// 方法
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

// 格式化地址显示
const formatAddress = (addr) => {
  const parts = [addr.country, addr.province, addr.city, addr.district, addr.addressDetail]
  return parts.filter(Boolean).join(' ')
}

// 加载收货地址
const loadAddresses = async () => {
  if (!userStore.walletAddress) return
  
  try {
    const res = await getShippingAddresses(userStore.walletAddress)
    addresses.value = res.data || []
    
    // 自动选择默认地址
    const defaultAddr = addresses.value.find(addr => addr.isDefault)
    if (defaultAddr) {
      selectedAddressId.value = defaultAddr.id
    } else if (addresses.value.length > 0) {
      selectedAddressId.value = addresses.value[0].id
    }
  } catch (error) {
  }
}

// 选择地址
const selectAddress = (addr) => {
  selectedAddressId.value = addr.id
}

// 编辑地址
const editAddress = (addr) => {
  // 这里可以打开编辑弹窗，暂时先关闭管理弹窗
  showAddressManager.value = false
  ElMessage.info('编辑功能开发中，请到"我的"页面管理地址')
}

// 删除地址
const deleteAddress = async (addr) => {
  try {
    await ElMessageBox.confirm('确定删除该地址吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await deleteShippingAddress(addr.id, userStore.walletAddress)
    await loadAddresses()
    ElMessage.success('地址删除成功')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

// 添加新地址
const addNewAddress = () => {
  showAddressManager.value = false
  ElMessage.info('请到"我的"页面添加新地址')
}

const handleBuy = async () => {
  if (!canBuy.value) {
    ElMessage.error('请填写完整信息')
    return
  }

  try {
    loading.value = true
    status.value = ''

    // 1. 验证邀请码
    status.value = '正在验证邀请码...'
    const inviteCode = form.value.inviteCode.trim().toUpperCase()
    const validateRes = await validateInviteCode(inviteCode)
    
    if (!validateRes.data?.valid) {
      throw new Error(`邀请码无效: ${validateRes.data?.reason || '未知错误'}`)
    }
    
    status.value = `邀请码验证成功 (${validateRes.data.type === 'total' ? '系统码' : '普通码'})`

    // 2. 验证配置
    status.value = '正在验证配置...'
    validateConfig()
    
    // 3. 测试 RPC 连接
    status.value = '正在测试网络连接...'
    const rpcConnected = await testRpcConnection('https://bsc-mainnet.nodereal.io/v1/a702c428f1ff4b20a63513e180e02ea9')
    if (!rpcConnected) {
      throw new Error('网络连接失败，请检查网络或稍后重试')
    }
    
    // 4. 检查钱包
    checkWallet()
    
    // 5. 连接钱包并切换到 BNB Chain
    status.value = '正在连接钱包...'
    const { signer, wallet } = await connectWallet()
    
    status.value = '正在切换到 BNB Chain...'
    await switchToBNBChain()
    
    // 6. 检查用户是否已有推荐关系
    status.value = '正在检查用户推荐关系...'
    try {
      // 先尝试获取用户资料，检查是否已有推荐人
      const userProfile = await getUserProfile(wallet)
      if (userProfile.data?.referrerAddress) {
        // 用户已有推荐人，检查邀请码是否匹配
        const validateRes = await validateInviteCode(inviteCode)
        if (validateRes.data?.valid && validateRes.data?.referrerAddress) {
          if (validateRes.data.referrerAddress.toLowerCase() !== userProfile.data.referrerAddress.toLowerCase()) {
            throw new Error(`邀请码与已绑定的推荐人不一致。\n当前推荐人: ${userProfile.data.referrerAddress}\n邀请码推荐人: ${validateRes.data.referrerAddress}\n\n请使用正确的邀请码或联系客服处理`)
          }
        }
      }
    } catch (profileError) {
      // 如果获取用户资料失败，可能是新用户，继续创建订单
    }

    // 7. 创建订单
    status.value = '正在创建订单...'
    const selectedAddr = selectedAddress.value
    
    // 严格验证收货地址信息
    if (!selectedAddr) {
      throw new Error('请选择收货地址')
    }
    
    if (!selectedAddr.recipientName || !selectedAddr.recipientName.trim()) {
      throw new Error('收货人姓名不能为空，请在地址管理中完善信息')
    }
    
    if (!selectedAddr.phoneNumber || !selectedAddr.phoneNumber.trim()) {
      throw new Error('收货人手机号不能为空，请在地址管理中完善信息')
    }
    
    const formattedAddress = formatAddress(selectedAddr)
    if (!formattedAddress || !formattedAddress.trim()) {
      throw new Error('收货地址不完整，请在地址管理中完善信息')
    }
    
    // 打印调试信息（可选）
    console.log('创建订单参数:', {
      wallet_address: wallet,
      invite_code: inviteCode,
      shipping_name: selectedAddr.recipientName,
      shipping_phone: selectedAddr.phoneNumber,
      shipping_address: formattedAddress
    })
    
    const orderRes = await createOrder({
      wallet_address: wallet,
      invite_code: inviteCode,
      shipping_name: selectedAddr.recipientName.trim(),
      shipping_phone: selectedAddr.phoneNumber.trim(),
      shipping_address: formattedAddress.trim()
    })
    
    const orderNo = orderRes.data?.orderNo || orderRes.data?.order_no
    if (!orderNo) {
      throw new Error('订单创建失败')
    }
    
    // 8. 检查用户余额
    status.value = '正在检查用户余额...'
    await checkUserBalance(signer, wallet, props.product.price)
    
    // 9. 检查 USDT 授权
    status.value = '正在检查 USDT 授权...'
    const hasAllowance = await checkUSDTAllowance(signer, wallet, props.product.price)
    
    if (!hasAllowance) {
      status.value = '正在授权 USDT...'
      await approveUSDT(signer, props.product.price)
    }
    
    // 10. 调用支付合约
    status.value = '正在调用支付合约...'
    const txHash = await callPaymentContract(signer, props.product.price)
    
    // 11. 提交支付凭证
    status.value = '正在提交支付凭证...'
    try {
      await confirmPayment(orderNo, {
        buyer_address: wallet,
        payment_tx_hash: txHash,
        paid_amount: parseFloat(props.product.price),
        confirmer: 'frontend'
      })
      
      status.value = '支付确认成功！'
      ElMessage.success('购买成功！')
      
      // 保存邀请码到用户资料，供下次购买使用
      try {
        // 这里可以调用更新用户资料的接口，保存 referrerInviteCode
        // 暂时先记录到控制台，实际实现需要后端支持
      } catch (saveError) {
      }
      
      setTimeout(() => {
        emit('success')
        emit('close')
      }, 1500)
      
    } catch (confirmError) {
      
      // 如果提交失败，尝试轮询确认
      status.value = '正在确认支付状态...'
      try {
        await pollPaymentStatus(orderNo, wallet, 20)
        status.value = '支付已确认！'
        ElMessage.success('购买成功！')
        
        setTimeout(() => {
          emit('success')
          emit('close')
        }, 1500)
      } catch (pollError) {
        status.value = '支付凭证提交失败，但交易已完成。请稍后在订单列表中查看状态。'
        ElMessage.warning('交易已完成，请稍后查看订单状态')
        
        setTimeout(() => {
          emit('success')
          emit('close')
        }, 4000)
      }
    }
    
  } catch (error) {
    // 优化错误提示，使其更易懂
    let userFriendlyMessage = '购买失败，请重试'
    
    const errorMsg = error.message || ''
    
    // 邀请码相关
    if (errorMsg.includes('邀请码')) {
      userFriendlyMessage = errorMsg
    }
    // 网络相关
    else if (errorMsg.includes('网络') || errorMsg.includes('连接')) {
      userFriendlyMessage = '网络连接失败，请检查网络后重试'
    }
    // 钱包相关
    else if (errorMsg.includes('钱包') || errorMsg.includes('MetaMask')) {
      userFriendlyMessage = '请先安装并连接钱包'
    }
    // 余额相关
    else if (errorMsg.includes('余额') || errorMsg.includes('不足')) {
      userFriendlyMessage = errorMsg // 余额提示已经很友好
    }
    // 授权相关
    else if (errorMsg.includes('授权')) {
      userFriendlyMessage = errorMsg // 授权提示已优化
    }
    // 订单相关
    else if (errorMsg.includes('订单')) {
      userFriendlyMessage = '订单创建失败，请稍后重试'
    }
    // 用户取消
    else if (errorMsg.includes('取消') || errorMsg.includes('拒绝') || errorMsg.includes('denied') || errorMsg.includes('rejected')) {
      userFriendlyMessage = '您取消了操作'
    }
    // 超时
    else if (errorMsg.includes('超时') || errorMsg.includes('timeout')) {
      userFriendlyMessage = '操作超时，请稍后重试'
    }
    // 其他错误
    else if (errorMsg) {
      userFriendlyMessage = `购买失败: ${errorMsg}`
    }
    
    status.value = userFriendlyMessage
    ElMessage.error(userFriendlyMessage)
  } finally {
    loading.value = false
  }
}

// 自动填充邀请码
const autoFillInviteCode = async () => {
  if (!userStore.walletAddress) return
  
  try {
    const res = await getUserProfile(userStore.walletAddress)
    
    // 如果用户有推荐人邀请码，说明已经买过了，自动填充并禁用编辑
    if (res.data?.referrerInviteCode) {
      form.value.inviteCode = res.data.referrerInviteCode
      autoFilledInviteCode.value = res.data.referrerInviteCode
      inviteLocked.value = true
      console.log('已购买用户，使用推荐人邀请码:', res.data.referrerInviteCode)
    } 
    // 如果用户使用了系统邀请码（TOTAL），也应该锁定并使用TOTAL
    else if (res.data?.isTotalCodeUser && res.data?.referrerAddress === null) {
      // 从环境变量或配置中获取TOTAL邀请码，这里假设是'TOTAL2024'
      const totalCode = 'TOTAL2024' // 你需要替换成实际的系统邀请码
      form.value.inviteCode = totalCode
      autoFilledInviteCode.value = totalCode
      inviteLocked.value = true
      console.log('已购买用户（使用系统码），锁定为系统邀请码:', totalCode)
    } 
    // 如果用户有推荐人地址但没有邀请码（老数据），尝试通过推荐人地址获取邀请码
    else if (res.data?.referrerAddress && !res.data?.referrerInviteCode) {
      try {
        const referrerProfile = await getUserProfile(res.data.referrerAddress)
        if (referrerProfile.data?.inviteCode) {
          form.value.inviteCode = referrerProfile.data.inviteCode
          autoFilledInviteCode.value = referrerProfile.data.inviteCode
          inviteLocked.value = true
          console.log('已购买用户，通过推荐人地址获取邀请码:', referrerProfile.data.inviteCode)
        } else {
          // 无法获取推荐人邀请码，允许用户填写
          form.value.inviteCode = ''
          autoFilledInviteCode.value = ''
          inviteLocked.value = false
        }
      } catch (e) {
        // 获取推荐人信息失败，允许用户填写
        form.value.inviteCode = ''
        autoFilledInviteCode.value = ''
        inviteLocked.value = false
      }
    }
    else {
      // 如果用户没有推荐人邀请码，说明是首次购买，清空邀请码让用户填写
      form.value.inviteCode = ''
      autoFilledInviteCode.value = ''
      inviteLocked.value = false
      console.log('首次购买用户，需要手动填写邀请码')
    }
  } catch (error) {
    // 获取用户资料失败，可能是新用户，允许填写邀请码
    form.value.inviteCode = ''
    autoFilledInviteCode.value = ''
    inviteLocked.value = false
    console.log('获取用户资料失败，允许手动填写邀请码')
  }
}

// 监听邀请码变化，清除自动填充标记
watch(() => form.value.inviteCode, (newCode, oldCode) => {
  // 仅当 inviteLocked 为真时阻止修改
  if (inviteLocked.value && autoFilledInviteCode.value && newCode !== autoFilledInviteCode.value) {
    form.value.inviteCode = autoFilledInviteCode.value
    ElMessage.warning('您已购买过NFT，邀请码不可修改')
  }
})

// 组件挂载时加载地址和自动填充邀请码
onMounted(() => {
  loadAddresses()
  autoFillInviteCode()
})
</script>

<style scoped>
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
}

.modal-body {
  padding: 24px;
}

.status-alert {
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 20px;
  font-size: 14px;
  line-height: 1.4;
}

.status-alert.info {
  background: #e1f3ff;
  color: #1890ff;
  border: 1px solid #91d5ff;
}

.status-alert.success {
  background: #f6ffed;
  color: #52c41a;
  border: 1px solid #b7eb8f;
}

.status-alert.error {
  background: #fff2f0;
  color: #ff4d4f;
  border: 1px solid #ffccc7;
}

.product-info {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 24px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-item .label {
  color: #606266;
  font-size: 14px;
}

.info-item .value {
  color: #303133;
  font-weight: 500;
  font-size: 14px;
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-label {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 6px;
}

.form-input {
  height: 40px;
  padding: 0 12px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.2s;
}

.form-input:focus {
  outline: none;
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
}

/* 邀请码自动填充样式 */
.form-label-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.auto-fill-tag {
  background: #67c23a;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 500;
}

.form-input.auto-filled {
  background: #f0f9ff;
  border-color: #67c23a;
}

.form-input:read-only {
  background: #f5f7fa;
  color: #606266;
  cursor: not-allowed;
  user-select: none;
}

.auto-fill-hint {
  font-size: 11px;
  color: #909399;
  margin-bottom: 4px;
  margin-top: -4px;
}

/* 地址选择样式 */
.address-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.btn-manage-address {
  padding: 4px 8px;
  font-size: 12px;
  color: #409eff;
  background: transparent;
  border: 1px solid #409eff;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-manage-address:hover:not(:disabled) {
  background: #409eff;
  color: white;
}

.address-selector {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.address-option {
  display: flex;
  align-items: center;
  padding: 12px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.address-option:hover {
  border-color: #409eff;
  background: #f0f9ff;
}

.address-option.active {
  border-color: #409eff;
  background: #f0f9ff;
}

.address-info {
  flex: 1;
}

.address-main {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.recipient {
  font-weight: 600;
  color: #303133;
}

.phone {
  color: #909399;
  font-size: 13px;
}

.default-tag {
  background: #409eff;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 500;
}

.address-detail {
  color: #606266;
  font-size: 13px;
  line-height: 1.4;
}

.address-radio {
  margin-left: 12px;
}

.no-address {
  text-align: center;
  padding: 20px;
  color: #909399;
}

.no-address-text {
  margin-bottom: 12px;
}

.btn-add-address {
  padding: 8px 16px;
  background: #409eff;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}

.btn-add-address:hover:not(:disabled) {
  background: #337ecc;
}

/* 地址管理弹窗样式 */
.address-manager-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 20px;
}

.address-manager-modal {
  background: white;
  border-radius: 12px;
  max-width: 90vw;
  max-height: 80vh;
  overflow: hidden;
  width: 100%;
  max-width: 500px;
}

.address-manager-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #ebeef5;
}

.address-manager-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.address-manager-body {
  padding: 20px;
  max-height: 400px;
  overflow-y: auto;
}

.address-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.address-item {
  display: flex;
  align-items: center;
  padding: 12px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
}

.address-content {
  flex: 1;
}

.address-actions {
  display: flex;
  gap: 8px;
  margin-left: 12px;
}

.btn-edit, .btn-delete {
  padding: 4px 8px;
  font-size: 12px;
  border-radius: 4px;
  cursor: pointer;
  border: none;
}

.btn-edit {
  background: #409eff;
  color: white;
}

.btn-delete {
  background: #f56c6c;
  color: white;
}

.address-manager-footer {
  text-align: center;
}

.btn-add-new {
  padding: 10px 20px;
  background: #409eff;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
}

.btn-add-new:hover {
  background: #337ecc;
}

.form-input:disabled {
  background: #f5f7fa;
  color: #c0c4cc;
  cursor: not-allowed;
}

.modal-footer {
  display: flex;
  gap: 12px;
  padding: 20px 24px;
  border-top: 1px solid #ebeef5;
}

.btn {
  flex: 1;
  height: 40px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-cancel {
  background: #f5f7fa;
  color: #606266;
  border: 1px solid #dcdfe6;
}

.btn-cancel:hover:not(:disabled) {
  background: #ecf5ff;
  color: #409eff;
  border-color: #409eff;
}

.btn-buy {
  background: #67c23a;
  color: white;
  border: none;
}

.btn-buy:hover:not(:disabled) {
  background: #5daf34;
}

.loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid transparent;
  border-top: 2px solid currentColor;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>
