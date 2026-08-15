import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'

import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'

// Local mkcert cert (see certs/generate.sh), issued from the same local CA
// as the Laravel API's cert so both share a trusted https://helpdesk.test
// origin family without the two repos depending on each other's files.
const certPath = fileURLToPath(new URL('./certs/helpdesk.test.pem', import.meta.url))
const keyPath = fileURLToPath(new URL('./certs/helpdesk.test-key.pem', import.meta.url))
const hasCerts = fs.existsSync(certPath) && fs.existsSync(keyPath)

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    // Tailwind v4 is a Vite plugin rather than a PostCSS step, and needs no
    // tailwind.config.js — the theme is declared in CSS, in main.css.
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    // Stores are plain functions over refs, so they need no DOM — but jsdom
    // costs little and keeps the door open for component tests later.
    environment: 'jsdom',
    include: ['src/**/*.spec.ts'],
  },
  server: {
    host: true,
    port: 443,
    https: hasCerts ? { cert: fs.readFileSync(certPath), key: fs.readFileSync(keyPath) } : undefined,
  },
})
