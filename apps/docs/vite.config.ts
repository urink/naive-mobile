import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => ({
  base: loadEnv(mode, '.', 'VITE_BASE_PATH').VITE_BASE_PATH || '/',
  plugins: [vue()],
  resolve: {
    alias: {
      'naive-mobile/style.css': new URL('../../packages/mobile/src/style.css', import.meta.url).pathname,
      'naive-mobile': new URL('../../packages/mobile/src/index.ts', import.meta.url).pathname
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
}))
