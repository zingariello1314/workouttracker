import { defineConfig, devices } from '@playwright/test';

/**
 * Livraison 1F — Calendrier E2E + croisé Aujourd’hui ↔ Calendrier (profil isolé).
 * Host localhost (pas 127.0.0.1), port dédié.
 */
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: /l1f-.*\.spec\.js/,
  timeout: 480 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'diagnostics/l1f-playwright-results.json' }]
  ],
  use: {
    baseURL: 'http://localhost:3016',
    ...devices['Desktop Chrome'],
    screenshot: 'on',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 25 * 1000
  },
  webServer: {
    command: 'npx vite --host localhost --port 3016 --strictPort',
    port: 3016,
    timeout: 120 * 1000,
    reuseExistingServer: false,
    env: {
      NODE_ENV: 'test',
      VITE_AUTH_MODE: 'local'
    }
  }
});
