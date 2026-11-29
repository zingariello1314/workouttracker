import { defineConfig, devices } from '@playwright/test';

/**
 * Recette P8 — navigateur isolé (pas le profil Chrome personnel).
 * Port dédié pour éviter collision avec le dev server habituel.
 */
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: /p8-(recette-produit-isolated|journal-asof-reload)\.spec\.js/,
  timeout: 300 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'diagnostics/p8-recette-playwright-results.json' }]
  ],
  use: {
    baseURL: 'http://127.0.0.1:3012',
    ...devices['Desktop Chrome'],
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    actionTimeout: 20 * 1000
  },
  webServer: {
    command: 'npx vite --host 127.0.0.1 --port 3012 --strictPort',
    port: 3012,
    timeout: 120 * 1000,
    reuseExistingServer: false,
    env: {
      NODE_ENV: 'test',
      VITE_AUTH_MODE: 'local'
    }
  }
});
