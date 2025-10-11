import { defineStore } from 'pinia'
import { getUserProfile } from '@/utils/api'

export const useUserStore = defineStore('user', {
    state: () => ({
        walletAddress: '',
        profile: null,
        loading: false,
        error: ''
    }),
    actions: {
        // 缓存相关
        loadWalletFromCache() {
            try {
                const raw = localStorage.getItem('user_wallet_cache_v1')
                if (!raw) return ''
                const data = JSON.parse(raw)
                if (!data?.walletAddress || !data?.expiresAt) return ''
                if (Date.now() > Number(data.expiresAt)) {
                    localStorage.removeItem('user_wallet_cache_v1')
                    return ''
                }
                return data.walletAddress
            } catch {
                return ''
            }
        },
        saveWalletToCache(address) {
            if (!address) return
            const expiresAt = Date.now() + 40 * 24 * 60 * 60 * 1000 // 40天
            const payload = { walletAddress: address, expiresAt }
            localStorage.setItem('user_wallet_cache_v1', JSON.stringify(payload))
        },
        clearWalletCache() {
            localStorage.removeItem('user_wallet_cache_v1')
        },
        setWalletAddress(address) {
            this.walletAddress = address || ''
            if (this.walletAddress) this.saveWalletToCache(this.walletAddress)
        },
        async fetchProfile() {
            if (!this.walletAddress) {
                this.error = '请先设置钱包地址'
                return
            }
            this.loading = true
            this.error = ''
            try {
                const res = await getUserProfile(this.walletAddress)
                this.profile = res.data
                // 资料成功后也延长缓存有效期
                this.saveWalletToCache(this.walletAddress)
            } catch (e) {
                this.error = e.message || '获取资料失败'
            } finally {
                this.loading = false
            }
        },
        logout() {
            this.profile = null
            this.error = ''
            this.walletAddress = ''
            this.clearWalletCache()
        }
    }
})


