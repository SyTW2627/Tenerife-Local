import { fileURLToPath } from 'node:url'
import { defineConfig, mergeConfig } from 'vite'
import viteConfig from './vite.config.ts'

declare module 'vite' {
  interface UserConfig {
    test?: {
      environment?: string
      exclude?: string[]
      root?: string
    }
  }
}

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      exclude: ['**/node_modules/**', '**/.git/**', 'e2e/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
    },
  }),
)
