<template>
  <div class="page">
    <div class="card">
      <h3>推荐统计</h3>
      <p v-if="!wallet" class="error">请先在“我的”页保存钱包地址</p>
      <div v-else class="stats">
        <div class="kv"><span>直推人数</span><span>{{ summary?.directCount ?? '-' }}</span></div>
        <div class="kv"><span>团队总人数</span><span>{{ summary?.umbrellaCount ?? '-' }}</span></div>
        <div class="kv"><span>佣金总额(USDT)</span><span>{{ summary?.totalCommission ?? '-' }}</span></div>
        <div class="kv"><span>最后更新时间</span><span>{{ summary?.lastUpdated ?? '-' }}</span></div>
      </div>
    </div>

    <div class="card">
      <h3>佣金记录</h3>
      <div class="filters">
        <div class="filter-buttons">
          <button 
            class="filter-btn" 
            :class="{ active: commissionType === '' }"
            @click="setFilter('')"
          >
            全部类型
          </button>
          <button 
            class="filter-btn" 
            :class="{ active: commissionType === 'direct' }"
            @click="setFilter('direct')"
          >
            直推
          </button>
          <button 
            class="filter-btn" 
            :class="{ active: commissionType === 'umbrella' }"
            @click="setFilter('umbrella')"
          >
            团队
          </button>
        </div>
      </div>
      <div class="list">
        <div v-for="r in records" :key="r.id" class="item">
          <div class="line"><span class="tag">订单号</span><span>{{ r.orderNo }}</span></div>
          <div class="line"><span class="tag">购买者</span><span class="address-text" @click="copyAddress(r.buyerAddress)">{{ formatAddress(r.buyerAddress) }}</span></div>
          <div class="line"><span class="tag">类型</span><span>{{ r.commissionType }}</span></div>
          <div class="line"><span class="tag">金额(USDT)</span><span>{{ r.commissionAmount }}</span></div>
          <div class="line"><span class="tag">层级</span><span>{{ r.referralLevel }}</span></div>
          <div class="line"><span class="tag">团队人数</span><span>{{ r.umbrellaCount }}</span></div>
          <div class="line"><span class="tag">状态</span><span>{{ r.distributionStatus }}</span></div>
          <div class="line"><span class="tag">交易哈希</span><span class="hash-text" @click="copyHash(r.txHash)" v-if="r.txHash">{{ formatHash(r.txHash) }}</span><span v-else>-</span></div>
          <div class="line"><span class="tag">发放时间</span><span>{{ r.distributedAt ?? '-' }}</span></div>
          <div class="line"><span class="tag">创建时间</span><span>{{ r.createdAt }}</span></div>
        </div>
        <p v-if="!loading && records.length === 0" class="hint">暂无记录</p>
      </div>

      <div class="pager">
        <button class="btn" :disabled="page<=1" @click="prev">上一页</button>
        <span>{{ page }} / {{ totalPages }}</span>
        <button class="btn" :disabled="page>=totalPages" @click="next">下一页</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { getReferralSummary } from '@/utils/api'

const userStore = useUserStore()
const wallet = computed(() => userStore.walletAddress)

const summary = ref(null)
const records = ref([])
const page = ref(1)
const pageSize = ref(10)
const totalPages = ref(1)
const loading = ref(false)
const commissionType = ref('')

const load = async () => {
  if (!wallet.value) return
  loading.value = true
  try {
    const res = await getReferralSummary({
      walletAddress: wallet.value,
      page: page.value,
      pageSize: pageSize.value,
      commissionType: commissionType.value || undefined
    })
    const data = res.data || {}
    summary.value = {
      walletAddress: data.walletAddress,
      directCount: data.directCount,
      umbrellaCount: data.umbrellaCount,
      totalCommission: data.totalCommission,
      lastUpdated: data.lastUpdated
    }
    records.value = data.commissionRecords?.records || []
    totalPages.value = data.commissionRecords?.pagination?.totalPages || 1
  } finally {
    loading.value = false
  }
}

const setFilter = (type) => {
  commissionType.value = type
  page.value = 1
  load()
}

const reload = async () => { page.value = 1; await load() }
const prev = async () => { if (page.value>1) { page.value -= 1; await load() } }
const next = async () => { if (page.value<totalPages.value) { page.value += 1; await load() } }

// 格式化地址
const formatAddress = (address) => {
  if (!address) return '-'
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

// 格式化交易哈希
const formatHash = (hash) => {
  if (!hash) return '-'
  return `${hash.slice(0, 10)}...${hash.slice(-8)}`
}

// 复制地址
const copyAddress = async (address) => {
  if (!address) return
  try {
    await navigator.clipboard.writeText(address)
    ElMessage.success('地址已复制')
  } catch (e) {
    ElMessage.error('复制失败')
  }
}

// 复制交易哈希
const copyHash = async (hash) => {
  if (!hash) return
  try {
    await navigator.clipboard.writeText(hash)
    ElMessage.success('交易哈希已复制')
  } catch (e) {
    ElMessage.error('复制失败')
  }
}

onMounted(load)
</script>

<style scoped>
.page { padding: 12px; }
.card { background:#fff; border:1px solid #ebeef5; border-radius:8px; padding:12px; margin-bottom:12px; }
.error { color:#f56c6c; font-size:13px; }
.stats .kv { display:flex; justify-content:space-between; padding:4px 0; }
.filters { margin-top:5px; margin-bottom:8px; }
.filter-buttons { display:flex; gap:8px; }
.filter-btn { height:32px; padding:0 12px; border:1px solid #dcdfe6; border-radius:6px; background:#fff; color:#606266; font-size:13px; cursor:pointer; transition:all 0.2s; }
.filter-btn:hover { border-color:#409eff; color:#409eff; }
.filter-btn.active { background:#409eff; color:#fff; border-color:#409eff; }
.list { display:flex; flex-direction:column; gap:8px; }
.item { border:1px solid #ebeef5; border-radius:8px; padding:10px; background:#fff; }
.line { display:flex; gap:8px; align-items:center; padding:2px 0; }
.tag { width:80px; color:#909399; font-size:12px; flex-shrink:0; }
.line > span:last-child { flex:1; overflow:hidden; }
.address-text, .hash-text { 
  color:inherit; 
  cursor:pointer; 
  transition:color 0.2s;
  font-family:inherit;
  font-size:inherit;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.address-text:hover, .hash-text:hover { color:#409eff; }
.hint { color:#909399; font-size:12px; }
.pager { display:flex; align-items:center; justify-content:center; gap:12px; margin-top:8px; }
.btn { height:32px; padding:0 10px; border-radius:6px; border:1px solid #dcdfe6; background:#fff; }
</style>


