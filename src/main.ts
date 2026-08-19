import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import i18n from '@/i18n'
import { installSessionExpiryHandler } from '@/lib/sessionExpiry'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(i18n)

// After Pinia and the router, since it reaches for both when a 401 arrives.
installSessionExpiryHandler(router)

app.mount('#app')
