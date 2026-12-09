import { defineConfig, devices } from '@playwright/test';

/**
 * Livraison 1E — autofill / séries Aujourd’hui + Calendrier (profil isolé).
 * Host localhost (pas 127.0.0.1), port dédié.
 */
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: /l1e-autofill-integrity-ui\.spec\.js/,
  timeout: 420 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'diagnostics/l1e-playwright-results.json' }]
  ],
  use: {
    baseURL: 'http://localhost:3015',
    ...devices['Desktop Chrome'],
    screenshot: 'on',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 25 * 1000
  },
  webServer: {
    command: 'npx vite --host localhost --port 3015 --strictPort',
    port: 3015,
    timeout: 120 * 1000,
    reuseExistingServer: false,
    env: {
      NODE_ENV: 'test',
      VITE_AUTH_MODE: 'local'
    }
  }
});
