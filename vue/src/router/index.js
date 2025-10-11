import { createRouter, createWebHistory } from 'vue-router'

const routes = [
    { path: '/', redirect: '/home' },
    {
        path: '/home',
        name: 'home',
        component: () => import('@/views/Home.vue'),
        meta: { title: '首页' }
    },
    {
        path: '/orders',
        name: 'orders',
        component: () => import('@/views/Orders.vue'),
        meta: { title: '订单' }
    },
    {
        path: '/my-nfts',
        name: 'my-nfts',
        component: () => import('@/views/Ads.vue'),
        meta: { title: '我的NFT' }
    },
    {
        path: '/me',
        name: 'me',
        component: () => import('@/views/Profile.vue'),
        meta: { title: '我的' }
    },
    {
        path: '/me/addresses',
        name: 'me-addresses',
        component: () => import('@/views/Addresses.vue'),
        meta: { title: '收货地址管理' }
    },
    {
        path: '/me/referrals',
        name: 'me-referrals',
        component: () => import('@/views/Referrals.vue'),
        meta: { title: '推荐详情' }
    },
    {
        path: '/404',
        name: '404',
        component: () => import('@/views/404.vue')
    },
    { path: '/:pathMatch(.*)*', redirect: '/404' }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})


export default router