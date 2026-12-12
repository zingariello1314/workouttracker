import { defineConfig, devices } from '@playwright/test';

/**
 * Recette Today Integrity — navigateur + IndexedDB isolés (pas le profil personnel).
 */
const PORT = Number(process.env.TODAY_INTEGRITY_E2E_PORT || 3028);

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: ['today-integrity-save.spec.js'],
  timeout: 300 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [
    ['list'],
    [
      'json',
      {
        outputFile:
          process.env.TODAY_INTEGRITY_E2E_JSON ||
          'diagnostics/today-integrity/playwright-results.json'
      }
    ]
  ],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    ...devices['Desktop Chrome'],
    screenshot: 'on',
    trace: 'retain-on-failure',
    actionTimeout: 25 * 1000,
    video: 'off'
  },
  webServer: {
    command: `npx vite --host 127.0.0.1 --port ${PORT} --strictPort`,
    port: PORT,
    timeout: 120 * 1000,
    reuseExistingServer: process.env.TODAY_INTEGRITY_E2E_REUSE === '1',
    env: {
      NODE_ENV: 'test',
      VITE_AUTH_MODE: 'local'
    }
  }
});
