import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@naive-mobile/components/style.css': new URL('../../packages/mobile/src/style.css', import.meta.url).pathname,
      '@naive-mobile/components': new URL('../../packages/mobile/src/index.ts', import.meta.url).pathname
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
