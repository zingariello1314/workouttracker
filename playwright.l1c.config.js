import { defineConfig, devices } from '@playwright/test';

/**
 * Livraison 1C — recette produit isolée (pas le profil Chrome personnel).
 */
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: /l1c-prevu-realise-ui\.spec\.js/,
  timeout: 300 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'diagnostics/l1c-playwright-results.json' }]
  ],
  use: {
    baseURL: 'http://127.0.0.1:3013',
    ...devices['Desktop Chrome'],
    screenshot: 'on',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 25 * 1000
  },
  webServer: {
    command: 'npx vite --host 127.0.0.1 --port 3013 --strictPort',
    port: 3013,
    timeout: 120 * 1000,
    reuseExistingServer: false,
    env: {
      NODE_ENV: 'test',
      VITE_AUTH_MODE: 'local'
    }
  }
});
