import { defineConfig, devices } from '@playwright/test';

/**
 * Recette UI-W1 navigation hebdomadaire — isolée du profil réel.
 * Port 3015 pour ne pas croiser APE :3013 / Vite :3001.
 */
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'ui-w1-week-nav.spec.js',
  timeout: 300 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'diagnostics/ape-baseline/recette/ui-w1-playwright-results.json' }]
  ],
  use: {
    baseURL: 'http://127.0.0.1:3015',
    ...devices['Desktop Chrome'],
    screenshot: 'on',
    trace: 'retain-on-failure',
    actionTimeout: 25 * 1000,
    video: 'off'
  },
  webServer: {
    command: 'npx vite --host 127.0.0.1 --port 3015 --strictPort',
    port: 3015,
    timeout: 180 * 1000,
    reuseExistingServer: false,
    env: {
      NODE_ENV: 'test',
      VITE_AUTH_MODE: 'local'
    }
  }
});
