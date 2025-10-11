<template>
  <div class="app-mobile">
    <header class="topbar">
      <button v-if="showBack" class="back-btn" aria-label="返回" @click="goBack">
        <!-- 简单返回图标 -->
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
          <path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z"/>
        </svg>
      </button>
      <button v-else class="avatar-btn" @click="goToProfile" :title="walletAddress ? `钱包: ${walletAddress}` : '点击连接钱包'">
        <img v-if="walletAddress && userProfile?.avatar" :src="userProfile.avatar" :alt="userProfile.nickname || '用户头像'" class="user-avatar" />
        <div v-else class="default-avatar" :class="{ 'not-connected': !walletAddress }">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
        </div>
      </button>
      <span class="topbar-title">{{ currentTitle }}</span>
      <button v-if="!showBack" class="wallet-btn" :class="{ disconnect: walletAddress, connecting: connecting }" @click="handleWalletClick" :disabled="connecting">
        <span v-if="connecting" class="loading-spinner-small"></span>
        {{ getWalletButtonText() }}
      </button>
    </header>
    <main class="content-wrapper">
      <router-view />
    </main>
    <nav class="tabbar">
      <button
        v-for="tab in tabs"
        :key="tab.path"
        class="tab-item"
        :class="{ active: route.path === tab.path }"
        @click="go(tab.path)"
      >
        <span class="tab-label">{{ tab.title }}</span>
      </button>
    </nav>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ethers } from 'ethers'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const tabs = [
  { path: '/home', title: '首页' },
  { path: '/orders', title: '订单' },
  { path: '/my-nfts', title: '我的NFT' },
  { path: '/me', title: '我的' }
]

const currentTitle = computed(() => route.meta.title || tabs.find(t => t.path === route.path)?.title || '页面')

const go = (path) => {
  if (route.path !== path) router.push(path)
}

const showBack = computed(() => route.path === '/me/addresses' || route.path === '/me/referrals')
const goBack = () => router.push('/me')

// 跳转到个人资料页面
const goToProfile = () => {
  router.push('/me')
}

// 钱包相关状态
const walletAddress = computed(() => userStore.walletAddress)
const userProfile = computed(() => userStore.profile)
const connecting = ref(false)

// 获取钱包按钮文字
const getWalletButtonText = () => {
  if (connecting.value) {
    return '连接中...'
  }
  if (walletAddress.value) {
    return '断开连接'
  }
  return '连接钱包'
}

// 处理钱包按钮点击
const handleWalletClick = () => {
  if (walletAddress.value) {
    disconnectWallet()
  } else {
    connectWalletHandler()
  }
}

// 检测是否为移动端
const isMobile = () => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
}

// 尝试唤醒移动端MetaMask
const tryWakeUpMobileMetaMask = () => {
  return new Promise((resolve, reject) => {
    // 尝试通过URL Scheme唤醒MetaMask
    const metamaskUrl = 'metamask://dapp/' + window.location.hostname
    const startTime = Date.now()
    
    // 创建隐藏的iframe来尝试唤醒
    const iframe = document.createElement('iframe')
    iframe.style.display = 'none'
    iframe.src = metamaskUrl
    document.body.appendChild(iframe)
    
    // 监听页面可见性变化，判断是否成功唤醒
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // 页面被隐藏，可能成功唤醒了MetaMask
        document.removeEventListener('visibilitychange', handleVisibilityChange)
        document.body.removeChild(iframe)
        resolve(true)
      }
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    // 3秒后如果还没有唤醒，则认为失败
    setTimeout(() => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe)
      }
      reject(new Error('无法唤醒MetaMask，请确保已安装MetaMask App'))
    }, 3000)
  })
}

// 连接钱包
const connectWalletHandler = async () => {
  if (connecting.value) {
    return
  }
  
  try {
    connecting.value = true
    
    // 检查是否为移动端
    const mobile = isMobile()
    
    // 检查钱包
    if (!window.ethereum) {
      if (mobile) {
        // 移动端尝试唤醒MetaMask
        try {
          // 显示连接指导
          ElMessage({
            message: '正在尝试连接钱包...\n如果钱包App已打开，请在其中确认连接',
            type: 'info',
            duration: 5000,
            showClose: true
          })
          
          await tryWakeUpMobileMetaMask()
          
          // 显示等待用户操作的提示
          ElMessage({
            message: '钱包App已打开，请在钱包中确认连接，然后返回此页面',
            type: 'warning',
            duration: 0, // 不自动关闭
            showClose: true
          })
          
          // 等待用户操作，最多等待30秒
          let attempts = 0
          const maxAttempts = 30 // 30秒
          
          while (attempts < maxAttempts && !window.ethereum) {
            await new Promise(resolve => setTimeout(resolve, 1000))
            attempts++
          }
          
          // 重新检查是否连接成功
          if (!window.ethereum) {
            throw new Error('连接超时，请确保在钱包App中确认了连接')
          }
          
          // 清除等待提示
          ElMessage.closeAll()
          
          // 移动端钱包唤醒后，主动请求连接
          ElMessage({
            message: '钱包已唤醒，正在请求连接...',
            type: 'info',
            duration: 3000
          })
          
        } catch (error) {
          // 清除之前的提示
          ElMessage.closeAll()
          
          // 显示更详细的移动端连接指导
          ElMessage({
            message: '钱包连接失败，请尝试以下方法：\n1. 在MetaMask App中打开浏览器\n2. 访问此网站\n3. 点击连接钱包按钮\n4. 在钱包中确认连接',
            type: 'error',
            duration: 10000,
            showClose: true
          })
          throw new Error('移动端钱包连接失败，请查看操作指导')
        }
      } else {
        throw new Error('未检测到钱包，请安装 MetaMask')
      }
    }
    
    // 连接钱包
    const provider = new ethers.providers.Web3Provider(window.ethereum)
    await window.ethereum.request({ method: 'eth_requestAccounts' })
    const signer = provider.getSigner()
    const wallet = await signer.getAddress()
    
    userStore.setWalletAddress(wallet)
    
    // 切换到 BNB Chain
    const currentChainId = await window.ethereum.request({ method: 'eth_chainId' })
    
    if (currentChainId !== '0x38') {
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x38' }]
        })
      } catch (switchError) {
        if (switchError.code === 4902) {
          // 链不存在，添加链
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: '0x38',
              chainName: 'BNB Smart Chain',
              rpcUrls: ['https://bsc-mainnet.nodereal.io/v1/a702c428f1ff4b20a63513e180e02ea9'],
              blockExplorerUrls: ['https://bscscan.com'],
              nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 }
            }]
          })
        } else {
          throw switchError
        }
      }
    }
    
    ElMessage.success('钱包连接成功')
    
  } catch (error) {
    let errorMessage = '连接钱包失败'
    
    if (error.code === 4001) {
      errorMessage = '用户拒绝了连接请求'
    } else if (error.code === -32002) {
      errorMessage = '连接请求已在进行中'
    } else if (error.message) {
      errorMessage = error.message
    }
    
    ElMessage.error(errorMessage)
  } finally {
    connecting.value = false
  }
}

// 断开钱包连接
const disconnectWallet = async () => {
  try {
    await ElMessageBox.confirm('确定要断开钱包连接吗？', '确认断开', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    // 断开连接
    userStore.logout()
    
    // 清除 MetaMask 中的账户连接状态（如果支持）
    if (window.ethereum && window.ethereum.disconnect) {
      try {
        await window.ethereum.disconnect()
      } catch (e) {
        // MetaMask disconnect 不支持或失败
      }
    }
    
    ElMessage.success('钱包已断开连接')
    
  } catch (error) {
    // 用户取消断开
  }
}

// 检查已连接的钱包
const checkConnectedWallet = async () => {
  if (!window.ethereum) return
  
  try {
    const accounts = await window.ethereum.request({ method: 'eth_accounts' })
    if (accounts.length > 0) {
      // 只有在用户没有主动断开连接的情况下才自动连接
      const cached = userStore.loadWalletFromCache()
      if (cached && cached === accounts[0]) {
        userStore.setWalletAddress(accounts[0])
      }
    }
  } catch (error) {
    // 检查钱包连接失败
  }
}

// 监听钱包账户变化
const setupWalletListeners = () => {
  if (!window.ethereum) return
  
  window.ethereum.on('accountsChanged', (accounts) => {
    if (accounts[0]) {
      userStore.setWalletAddress(accounts[0])
    } else {
      userStore.logout()
      ElMessage.info('钱包已断开连接')
    }
  })
  
  window.ethereum.on('chainChanged', () => {
    window.location.reload()
  })
}

// 监听页面可见性变化，用于移动端钱包连接检测
const setupVisibilityListener = () => {
  document.addEventListener('visibilitychange', async () => {
    if (!document.hidden && connecting.value) {
      // 页面重新可见且正在连接中，检查钱包连接状态
      if (window.ethereum) {
        try {
          // 先检查已有账户
          let accounts = await window.ethereum.request({ method: 'eth_accounts' })
          
          // 如果没有账户，主动请求连接
          if (accounts.length === 0) {
            ElMessage({
              message: '正在请求钱包连接...',
              type: 'info',
              duration: 3000
            })
            accounts = await window.ethereum.request({ method: 'eth_requestAccounts' })
          }
          
          if (accounts.length > 0) {
            userStore.setWalletAddress(accounts[0])
            ElMessage.closeAll()
            ElMessage.success('钱包连接成功！')
            connecting.value = false
          } else {
            ElMessage.warning('钱包连接被拒绝，请重试')
            connecting.value = false
          }
        } catch (error) {
          console.error('钱包连接失败:', error)
          ElMessage.error('钱包连接失败，请重试')
          connecting.value = false
        }
      } else {
        // 如果钱包对象不存在，等待一下再检查
        setTimeout(async () => {
          if (window.ethereum && connecting.value) {
            try {
              const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' })
              if (accounts.length > 0) {
                userStore.setWalletAddress(accounts[0])
                ElMessage.closeAll()
                ElMessage.success('钱包连接成功！')
                connecting.value = false
              }
            } catch (error) {
              console.error('延迟连接失败:', error)
              connecting.value = false
            }
          }
        }, 1000)
      }
    }
  })
}

// 监听钱包地址变化，自动获取用户资料
watch(walletAddress, (newAddress, oldAddress) => {
  if (newAddress && newAddress !== oldAddress) {
    userStore.fetchProfile()
  }
}, { immediate: true })

// 监听用户资料变化
watch(userProfile, (newProfile, oldProfile) => {
  // 用户资料变化监听
}, { immediate: true })

onMounted(() => {
  // 检查钱包连接状态（包含缓存验证）
  checkConnectedWallet()
  setupWalletListeners()
  setupVisibilityListener()
  setupFocusListener()
})

// 监听页面焦点变化，用于移动端钱包连接检测
const setupFocusListener = () => {
  window.addEventListener('focus', async () => {
    if (connecting.value && window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' })
        if (accounts.length > 0) {
          userStore.setWalletAddress(accounts[0])
          ElMessage.closeAll()
          ElMessage.success('钱包连接成功！')
          connecting.value = false
        }
      } catch (error) {
        console.error('焦点连接检测失败:', error)
      }
    }
  })
}
</script>

<style scoped>
.app-mobile {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
  overflow: hidden;
}

/* 隐藏移动端滚动条和滚动指示器 */
.app-mobile * {
  -webkit-overflow-scrolling: touch;
}

.app-mobile ::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

.app-mobile ::-webkit-scrollbar-track {
  display: none;
}

.app-mobile ::-webkit-scrollbar-thumb {
  display: none;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 10;
  height: 48px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  background: #ffffff;
  border-bottom: 1px solid #ebeef5;
  overflow: hidden;
}

.back-btn {
  position: absolute;
  left: 8px;
  top: 0;
  height: 48px;
  width: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: #606266;
}

.avatar-btn {
  position: absolute;
  left: 22px;
  top: 50%;
  transform: translateY(-50%);
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  cursor: pointer;
  border-radius: 50%;
  overflow: hidden;
  transition: transform 0.2s;
}

.avatar-btn:hover {
  transform: translateY(-50%) scale(1.1);
}

.user-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}

.default-avatar {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  border-radius: 50%;
  color: #909399;
}

.default-avatar.not-connected {
  background: #f0f2f5;
  color: #c0c4cc;
}

.topbar-title { 
  pointer-events: none; 
}

.wallet-btn {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  height: 32px;
  padding: 0 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  color: #409eff;
  border: 1px solid #409eff;
  border-radius: 50px;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  gap: 4px;
}

.wallet-btn:hover:not(:disabled) {
  background: #409eff;
  color: white;
}

.wallet-btn.disconnect {
  background: transparent;
  color: #e74c3c;
  border: 1px solid #e74c3c;
  border-radius: 50px;
}

.wallet-btn.disconnect:hover:not(:disabled) {
  background: #e74c3c;
  color: white;
}

.wallet-btn.connecting {
  background: transparent;
  color: #e6a23c;
  border: 1px solid #e6a23c;
  border-radius: 50px;
}

.wallet-btn.connecting:hover:not(:disabled) {
  background: #e6a23c;
  color: white;
}

.wallet-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.loading-spinner-small {
  width: 12px;
  height: 12px;
  border: 2px solid transparent;
  border-top: 2px solid currentColor;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.content-wrapper {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 8px 0 8px;
}

.tabbar {
  position: sticky;
  bottom: 0;
  z-index: 10;
  height: 56px;
  background: #ffffff;
  border-top: 1px solid #ebeef5;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
}

.tab-item {
  border: 0;
  background: transparent;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #606266;
  font-size: 14px;
}

.tab-item.active {
  color: #409eff;
  font-weight: 600;
}

.tab-label {
  line-height: 1;
}
</style>