import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// Local mkcert cert (see certs/generate.sh), issued from the same local CA
// as the Laravel API's cert so both share a trusted https://laravel12.test
// origin family without the two repos depending on each other's files.
const certPath = fileURLToPath(new URL('./certs/laravel12.test.pem', import.meta.url))
const keyPath = fileURLToPath(new URL('./certs/laravel12.test-key.pem', import.meta.url))
const hasCerts = fs.existsSync(certPath) && fs.existsSync(keyPath)

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true,
    port: 5173,
    https: hasCerts ? { cert: fs.readFileSync(certPath), key: fs.readFileSync(keyPath) } : undefined,
  },
})
