import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import dts from 'vite-plugin-dts'

export default defineConfig({
  plugins: [vue(), dts({ tsconfigPath: './tsconfig.json', entryRoot: 'src' })],
  build: {
    lib: {
      entry: ['src/index.ts', 'src/resolver.ts'],
      formats: ['es'],
      cssFileName: 'style'
    },
    rollupOptions: {
      external: ['vue', 'naive-ui', '@lucide/vue'],
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js'
      }
    }
  }
})
