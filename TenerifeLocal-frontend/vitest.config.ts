import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

declare module 'vite' {
  interface UserConfig {
    test?: {
      environment?: string
      exclude?: string[]
      root?: string
      setupFiles?: string[]
    }
  }
}

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    exclude: ['**/node_modules/**', '**/.git/**', 'e2e/**','src/constants/**', 'src/utils/**', 'src/api/**'],
    root: fileURLToPath(new URL('./', import.meta.url)),
    setupFiles: ['src/__tests__/setup.ts'],
  },
})
