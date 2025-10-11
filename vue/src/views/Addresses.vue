<template>
  <div class="page">
    <div class="card">
      <h3>收货地址列表</h3>
      <p class="hint">默认地址排在最前</p>
      <p v-if="!wallet" class="error">请先在“我的”页保存钱包地址</p>
      <div class="list" v-else>
        <div v-for="addr in addresses" :key="addr.id" class="item" :class="{ def: addr.isDefault }">
          <!-- 显示模式 -->
          <div v-if="editingId !== addr.id" class="view-mode">
            <div class="item-header">
              <button class="delete-icon" @click="remove(addr)" title="删除地址">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                  <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                </svg>
              </button>
            </div>
            <div v-if="addr.isDefault" class="default-badge">
              默认地址
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true">
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
              </svg>
            </div>
            <div class="line"><span class="tag">收货人</span><span>{{ addr.recipientName }}</span></div>
            <div class="line"><span class="tag">手机号</span><span>{{ addr.phoneNumber }}</span></div>
            <div class="line"><span class="tag">地址</span><span>{{ fullAddress(addr) }}</span></div>
            <div class="line"><span class="tag">邮编</span><span class="empty-text">{{ addr.postalCode || '暂无' }}</span></div>
            <div class="ops">
              <button class="btn" @click="startEdit(addr)">编辑</button>
            </div>
          </div>
          
          <!-- 编辑模式 -->
          <div v-else class="edit-mode">
            <div class="line">
              <span class="tag">收货人</span>
              <input class="inline-input" v-model="editingForm.recipient_name" placeholder="收货人姓名" />
            </div>
            <div class="line">
              <span class="tag">手机号</span>
              <input class="inline-input" v-model="editingForm.phone_number" placeholder="手机号" />
            </div>
            <div class="line">
              <span class="tag">地址</span>
              <input class="inline-input" v-model="editingForm.address_detail" placeholder="详细地址" />
            </div>
            <div class="line">
              <span class="tag">邮编</span>
              <input class="inline-input" v-model="editingForm.postal_code" placeholder="邮政编码(可选)" />
            </div>
            <div class="line">
              <span class="tag">备注</span>
              <input class="inline-input" v-model="editingForm.remark" placeholder="备注(可选)" />
            </div>
            <div class="line">
              <span class="tag">默认</span>
              <label class="inline-check"><input type="checkbox" v-model="editingForm.is_default" /> 设为默认地址</label>
            </div>
            <div class="ops">
              <button class="btn" @click="cancelEdit">取消</button>
              <button class="btn primary" @click="saveEdit" :disabled="saving">{{ saving ? '保存中...' : '保存' }}</button>
            </div>
          </div>
        </div>
        <p v-if="!loading && addresses.length === 0" class="hint">暂无地址，请新增一个</p>
      </div>
    </div>

    <div class="card">
      <h3>{{ form.id ? '编辑地址' : '新增地址' }}</h3>
      <div class="form">
        <input class="input" v-model="form.recipient_name" placeholder="收货人姓名" />
        <input class="input" v-model="form.phone_number" placeholder="手机号" />
        <input class="input" v-model="form.country" placeholder="国家(可选)" />
        <input class="input" v-model="form.province" placeholder="省(可选)" />
        <input class="input" v-model="form.city" placeholder="市(可选)" />
        <input class="input" v-model="form.district" placeholder="区/县(可选)" />
        <input class="input" v-model="form.address_detail" placeholder="详细地址" />
        <input class="input" v-model="form.postal_code" placeholder="邮政编码(可选)" />
        <input class="input" v-model="form.remark" placeholder="备注(可选)" />
        <label class="check"><input type="checkbox" v-model="form.is_default" /> 设为默认</label>
        <div class="row">
          <button class="btn" @click="reset">重置</button>
          <button class="btn primary" @click="submit" :disabled="!wallet || saving">{{ saving ? '提交中...' : '提交' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed, onMounted } from 'vue'
import { ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { getShippingAddresses, createShippingAddress, updateShippingAddress, deleteShippingAddress } from '@/utils/api'

const userStore = useUserStore()
const wallet = computed(() => userStore.walletAddress)
const addresses = ref([])
const loading = ref(false)
const saving = ref(false)
const editingId = ref(null)

const form = reactive({
  id: null,
  recipient_name: '',
  phone_number: '',
  country: '',
  province: '',
  city: '',
  district: '',
  address_detail: '',
  postal_code: '',
  remark: '',
  is_default: false
})

const editingForm = reactive({
  recipient_name: '',
  phone_number: '',
  country: '',
  province: '',
  city: '',
  district: '',
  address_detail: '',
  postal_code: '',
  remark: '',
  is_default: false
})

const fullAddress = (a) => {
  const arr = [a.country, a.province, a.city, a.district, a.addressDetail]
  return arr.filter(Boolean).join(' ')
}

const load = async () => {
  if (!wallet.value) return
  loading.value = true
  try {
    const res = await getShippingAddresses(wallet.value)
    addresses.value = res.data || []
  } finally {
    loading.value = false
  }
}

const reset = () => {
  form.id = null
  form.recipient_name = ''
  form.phone_number = ''
  form.country = ''
  form.province = ''
  form.city = ''
  form.district = ''
  form.address_detail = ''
  form.postal_code = ''
  form.remark = ''
  form.is_default = false
}

const startEdit = (addr) => {
  editingId.value = addr.id
  editingForm.recipient_name = addr.recipientName
  editingForm.phone_number = addr.phoneNumber
  editingForm.country = addr.country || ''
  editingForm.province = addr.province || ''
  editingForm.city = addr.city || ''
  editingForm.district = addr.district || ''
  editingForm.address_detail = addr.addressDetail
  editingForm.postal_code = addr.postalCode || ''
  editingForm.remark = addr.remark || ''
  editingForm.is_default = !!addr.isDefault
}

const cancelEdit = () => {
  editingId.value = null
  // 清空编辑表单
  Object.keys(editingForm).forEach(key => {
    editingForm[key] = key === 'is_default' ? false : ''
  })
}

const saveEdit = async () => {
  if (!wallet.value) return
  saving.value = true
  try {
    if (!editingForm.recipient_name || !editingForm.phone_number || !editingForm.address_detail) {
      throw new Error('请填写必填项：收货人、手机号、详细地址')
    }
    
    const payload = {
      wallet_address: wallet.value,
      recipient_name: editingForm.recipient_name,
      phone_number: editingForm.phone_number,
      address_detail: editingForm.address_detail,
      country: editingForm.country || undefined,
      province: editingForm.province || undefined,
      city: editingForm.city || undefined,
      district: editingForm.district || undefined,
      postal_code: editingForm.postal_code || undefined,
      remark: editingForm.remark || undefined,
      is_default: editingForm.is_default
    }
    
    await updateShippingAddress(editingId.value, payload)
    await load()
    cancelEdit()
  } catch (e) {
    alert(e.message)
  } finally {
    saving.value = false
  }
}

const submit = async () => {
  if (!wallet.value) return
  saving.value = true
  try {
    if (!form.recipient_name || !form.phone_number || !form.address_detail) {
      throw new Error('请填写必填项：收货人、手机号、详细地址')
    }
    if (form.id) {
      const payload = {
        wallet_address: wallet.value,
        recipient_name: form.recipient_name,
        phone_number: form.phone_number,
        address_detail: form.address_detail,
        country: form.country || undefined,
        province: form.province || undefined,
        city: form.city || undefined,
        district: form.district || undefined,
        postal_code: form.postal_code || undefined,
        remark: form.remark || undefined,
        is_default: form.is_default
      }
      await updateShippingAddress(form.id, payload)
    } else {
      const payload = {
        wallet_address: wallet.value,
        recipient_name: form.recipient_name,
        phone_number: form.phone_number,
        address_detail: form.address_detail,
        country: form.country || undefined,
        province: form.province || undefined,
        city: form.city || undefined,
        district: form.district || undefined,
        postal_code: form.postal_code || undefined,
        remark: form.remark || undefined,
        is_default: form.is_default
      }
      await createShippingAddress(payload)
    }
    await load()
    reset()
  } catch (e) {
    alert(e.message)
  } finally {
    saving.value = false
  }
}

const remove = async (addr) => {
  if (!wallet.value) return
  
  try {
    await ElMessageBox.confirm('确定删除该地址吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await deleteShippingAddress(addr.id, wallet.value)
    await load()
  } catch (error) {
    // 用户取消删除
  }
}

onMounted(load)
</script>

<style scoped>
.page { padding: 12px; }
.card { background:#fff; border:1px solid #ebeef5; border-radius:8px; padding:12px; margin-bottom:12px; }
.hint { color:#909399; font-size:12px; }
.error { color:#f56c6c; font-size:13px; }
.list { display:flex; flex-direction:column; gap:8px; }
.item { border:1px solid #ebeef5; border-radius:8px; padding:10px; background:#fff; position:relative; }
.item.def { border-color:#409eff; }
.item-header { position:absolute; top:8px; right:8px; z-index:2; }
.delete-icon { width:24px; height:24px; padding:0; display:flex; align-items:center; justify-content:center; color:#f56c6c; background:transparent; border:none; cursor:pointer; }
.delete-icon:hover { color:#e74c3c; }
.default-badge { position:absolute; top:8px; right:40px; background:#409eff; color:white; padding:2px 6px; border-radius:4px; font-size:10px; font-weight:500; display:flex; align-items:center; gap:3px; }
.default-badge svg { color:white; }
.line { display:flex; gap:8px; align-items:flex-start; padding:2px 0; }
.tag { width:64px; color:#909399; font-size:12px; flex-shrink:0; }
.ops { display:flex; gap:8px; margin-top:6px; }
.btn { height:32px; padding:0 10px; border-radius:6px; border:1px solid #dcdfe6; background:#fff; }
.btn.danger { color:#f56c6c; border-color:#f56c6c; }
.form { display:grid; grid-template-columns: 1fr; gap:8px; margin-top:8px; }
.form-row { display:grid; grid-template-columns: 1fr 1fr; gap:8px; }
.input { height:36px; padding:0 10px; border:1px solid #dcdfe6; border-radius:6px; }
.form-input { height:32px; padding:0 8px; border:1px solid #dcdfe6; border-radius:4px; font-size:13px; }
.inline-input { flex:1; height:28px; padding:0 6px; border:1px solid #dcdfe6; border-radius:4px; font-size:13px; }
.row { display:flex; gap:8px; }
.btn.primary { background:#409eff; color:#fff; border-color:#409eff; }
.check { color:#606266; font-size:13px; display:flex; align-items:center; gap:6px; }
.inline-check { color:#606266; font-size:13px; display:flex; align-items:center; gap:6px; }
.empty-text { font-size:11px; color:#c0c4cc; }
</style>


