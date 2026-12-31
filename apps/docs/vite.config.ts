import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { env } from 'node:process'

export default defineConfig({
  base: env.VITE_BASE_PATH || '/',
  plugins: [vue()],
  resolve: {
    alias: {
      '@urink-core/naive-mobile/style.css': new URL('../../packages/mobile/src/style.css', import.meta.url).pathname,
      '@urink-core/naive-mobile': new URL('../../packages/mobile/src/index.ts', import.meta.url).pathname
    }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/vue/') || id.includes('/node_modules/@vue/')) return 'vue'
          if (id.includes('/node_modules/')) return 'vendor'
        }
      }
    }
  }
})
