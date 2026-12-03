import { createApp } from 'vue'
import router from './router.js'

import '@fontsource/fraunces/600.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import './style.css'

import App from './App.vue'
import { analytics } from './lib/analytics'

analytics.load()
createApp(App).use(router).mount('#app')
