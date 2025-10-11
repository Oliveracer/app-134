<template>
  <div class="page">
    <!-- 基本资料模块（无标题）：头像 + 邀请码 + 复制 -->
    <div v-if="profile" class="card">
      <div class="avatar-wrap">
        <img class="avatar avatar-lg" :src="profile.avatar" alt="avatar" />
      </div>
      <div class="invite-row">
        <span class="label">邀请码</span>
        <span class="code">{{ profile.inviteCode }}</span>
        <button class="btn icon-only icon-mini" title="复制邀请码" @click="copyInvite" aria-label="复制邀请码">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
            <path d="M16 1H4c-1.1 0-2 .9-2 2v12h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- 钱包信息模块 -->
    <div v-if="walletAddress" class="card">
      <div class="title-row">
        <span class="title-normal">钱包地址</span>
      </div>
      <div class="wallet-info">
        <div class="wallet-address-display">
          <span class="address-text">{{ walletAddress }}</span>
          <button class="btn icon-only" title="复制钱包地址" @click="copyWallet" aria-label="复制钱包地址">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
              <path d="M16 1H4c-1.1 0-2 .9-2 2v12h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>
            </svg>
          </button>
        </div>
      </div>
      <p v-if="error" class="error">{{ error }}</p>
    </div>
    
    <!-- 未连接钱包提示 -->
    <div v-else class="card">
      <div class="no-wallet">
        <div class="no-wallet-icon">🔗</div>
        <div class="no-wallet-text">请先连接钱包</div>
        <div class="no-wallet-hint">点击右上角"连接钱包"按钮开始使用</div>
	      <div class="no-wallet-hint">若连接无响应请复制下方链接到钱包App浏览器访问</div>
	      <div class="url-copy-container">
	        <span class="url-text">http://kjias.shop/</span>
	        <button class="copy-btn" @click="copyUrl">复制</button>
	      </div>
      </div>
    </div>

    <div v-if="profile?.referralSummary" class="card">
      <div class="title-row"><span class="title-normal">推荐统计</span></div>
      <div class="kv"><span>直推人数</span><span>{{ profile.referralSummary.directCount }}</span></div>
      <div class="kv"><span>团队总人数</span><span>{{ profile.referralSummary.umbrellaCount }}</span></div>
      <div class="kv"><span>佣金总额(USDT)</span><span>{{ profile.referralSummary.totalCommission }}</span></div>
      <div class="kv"><span>最后更新时间</span><span>{{ profile.referralSummary.lastUpdated ?? '-' }}</span></div>
    </div>

    <div class="card">
      <div class="title-row"><span class="title-normal">功能入口</span></div>
      <div class="actions">
        <button class="btn wide" @click="toAddresses">收货地址管理</button>
        <button class="btn wide" @click="toReferrals">推荐详情</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

// 钱包地址从全局状态获取
const walletAddress = computed(() => userStore.walletAddress)
const loading = computed(() => userStore.loading)
const error = computed(() => userStore.error)
const profile = computed(() => userStore.profile)

// 监听钱包地址变化，自动获取用户资料
watch(walletAddress, (newAddress, oldAddress) => {
  if (newAddress && newAddress !== oldAddress) {
    userStore.fetchProfile()
  } else if (!newAddress && oldAddress) {
    // 钱包断开时清除资料
    userStore.logout()
  }
}, { immediate: true })

const copyWallet = async () => {
  if (!walletAddress.value) return
  await copyToClipboard(walletAddress.value, '钱包地址已复制')
}

const copyInvite = async () => {
  const code = profile.value?.inviteCode
  if (!code) return
  await copyToClipboard(code, '邀请码已复制')
}

const copyUrl = async () => {
  const url = 'http://kjias.shop/'
  await copyToClipboard(url, '网站链接已复制')
}

const copyToClipboard = async (text, successMsg) => {
  try {
    // 优先使用现代 API
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      ElMessage.success(successMsg)
      return
    }
    
    // 降级方案：使用传统方法
    const textArea = document.createElement('textarea')
    textArea.value = text
    textArea.style.position = 'fixed'
    textArea.style.left = '-999999px'
    textArea.style.top = '-999999px'
    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()
    
    const successful = document.execCommand('copy')
    document.body.removeChild(textArea)
    
    if (successful) {
      ElMessage.success(successMsg)
    } else {
      throw new Error('复制命令执行失败')
    }
  } catch (e) {
    ElMessage.error('复制失败，请手动复制')
  }
}


const toAddresses = () => router.push('/me/addresses')
const toReferrals = () => router.push('/me/referrals')

onMounted(() => {
})
</script>

<style scoped>
.page {
  padding: 12px;
}
.card {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
}
.title-row { display:flex; align-items:center; gap:8px; margin-bottom:8px; }
.title-normal { font-weight: 400; color:#303133; }
.note { color:#909399; font-size:12px; }
.row {
  display: flex;
  gap: 8px;
}
.input {
  flex: 1;
  height: 36px;
  padding: 0 10px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
}
.btn {
  height: 36px;
  padding: 0 12px;
  border-radius: 6px;
  border: 1px solid #dcdfe6;
  background: #fff;
}
.btn.icon-only { width: 36px; display:flex; align-items:center; justify-content:center; padding:0; }
 .btn.icon-only.icon-mini { width: 26px; height: 26px; }
 .btn.btn-small { font-size: 12px; }
 .btn.btn-danger { 
   color: #f56c6c; 
   border-color: #f56c6c; 
   background: transparent;
   border-radius: 50px;
 }
 .btn.btn-success { 
   color: #67c23a; 
   border-color: #67c23a; 
   background: transparent;
   border-radius: 50px;
 }
 .btn.primary {
   background: #409eff;
   color: #fff;
   border-color: #409eff;
 }
.btn.wide { width: 100%; }
.hint { color: #909399; font-size: 12px; margin-top: 6px; }
.error { color: #f56c6c; font-size: 13px; }
.kv { display: flex; justify-content: space-between; padding: 6px 0; }
.avatar { width: 40px; height: 40px; border-radius: 50%; }
.avatar-lg { width: 64px; height: 64px; }
.avatar-wrap { display:flex; justify-content:center; margin-bottom:8px; }
.invite-row { display:flex; align-items:center; gap:8px; justify-content:center; }
.invite-row .label { color:#606266; }
.invite-row .code { font-weight:600; letter-spacing:1px; }
.actions { display: grid; grid-template-columns: 1fr; gap: 8px; }

.wallet-info {
  display: flex;
  flex-direction: column;
}

.wallet-address-display {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 6px;
  border: 1px solid #e9ecef;
}

.address-text {
  flex: 1;
  font-family: monospace;
  font-size: 13px;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.no-wallet {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 20px;
  text-align: center;
}

.no-wallet-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.6;
}

.no-wallet-text {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.no-wallet-hint {
  font-size: 14px;
  color: #909399;
  line-height: 1.4;
}

.url-copy-container {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 8px 12px;
  background: #f8f9fa;
  border-radius: 6px;
  border: 1px solid #e9ecef;
}

.url-text {
  flex: 1;
  font-size: 14px;
  color: #606266;
  word-break: break-all;
}

.copy-btn {
  padding: 4px 12px;
  font-size: 12px;
  color: #409eff;
  background: #fff;
  border: 1px solid #409eff;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.copy-btn:hover {
  background: #409eff;
  color: #fff;
}

.copy-btn:active {
  transform: scale(0.95);
}
</style>


