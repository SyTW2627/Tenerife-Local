import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://172.16.154.2:4173',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: 'npm run dev -- --host 172.16.154.2 --port 4173',
    url: 'http://172.16.154.2:4173',
    reuseExistingServer: !process.env.CI,
  },
})