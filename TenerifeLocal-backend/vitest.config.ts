import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/__tests__/**/*.spec.ts'],
    exclude: ['src/constants/**', 'src/seeds/**', 'src/utils/**'],
    // La primera ejecución de mongodb-memory-server descarga el binario de MongoDB
    hookTimeout: 120_000,
    testTimeout: 30_000
  }
});
