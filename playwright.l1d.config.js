import { defineConfig, devices } from '@playwright/test';

/**
 * Livraison 1D — AHP + huit horizons (profil isolé).
 * Host : localhost (pas 127.0.0.1), port dédié pour ne pas toucher au :3001 personnel.
 */
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: /l1d-ahp-horizons-ui\.spec\.js/,
  timeout: 420 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'diagnostics/l1d-playwright-results.json' }]
  ],
  use: {
    baseURL: 'http://localhost:3014',
    ...devices['Desktop Chrome'],
    screenshot: 'on',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 25 * 1000
  },
  webServer: {
    command: 'npx vite --host localhost --port 3014 --strictPort',
    port: 3014,
    timeout: 120 * 1000,
    reuseExistingServer: false,
    env: {
      NODE_ENV: 'test',
      VITE_AUTH_MODE: 'local'
    }
  }
});
