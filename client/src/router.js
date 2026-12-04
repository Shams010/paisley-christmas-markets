import { createRouter, createWebHashHistory } from 'vue-router'
import { analytics } from '@/lib/analytics'
import { api } from '@/lib/api'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/components/pages/HomeView.vue'),
    meta: { title: 'Home' },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/components/pages/LoginView.vue'),
    meta: { title: 'Log in', bare: true },
  },
  {
    path: '/apply',
    name: 'apply',
    component: () => import('@/components/pages/ApplyView.vue'),
    meta: { title: 'Apply' },
  },
  {
    path: '/account',
    name: 'account',
    component: () => import('@/components/pages/AccountView.vue'),
    meta: { title: 'My account' },
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('@/components/pages/AdminView.vue'),
    meta: { title: 'Admin' },
    // beforeEnter runs before the page opens; if the user isn't admin, they're redirrected home
    beforeEnter: async () => (await api.isAdmin()) || { name: 'home' },
  },
  {
    path: '/privacy',
    name: 'privacy',
    component: () => import('@/components/pages/PrivacyView.vue'),
    meta: { title: 'Privacy notice' },
  },
  {
    path: '/contact',
    name: 'contact',
    component: () => import('@/components/pages/ContactView.vue'),
    meta: { title: 'Contact' },
  },
  {
    path: '/traders',
    name: 'traders',
    component: () => import('@/components/pages/TradersView.vue'),
    meta: { title: 'Traders' },
  },
  {
    path: '/map',
    name: 'map',
    component: () => import('@/components/pages/StallMapView.vue'),
    meta: { title: 'Stall map' },
  },

  // '/:pathMatch(.*)*' = any unspecified route
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  // Hash mode: addresses look like /#/login (works with vercel without having to change a bunch of stuff)
  history: createWebHashHistory(),
  routes,
  // Start each new page at the top
  scrollBehavior: () => ({ top: 0 }),
})

// After every page change, record a page view in the statistics.
router.afterEach((to) => analytics.view(to.path, to.meta.title))

export default router