import { createRouter, createWebHashHistory } from 'vue-router'
import { analytics } from '@/lib/analytics'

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