import { defineConfig, devices } from '@playwright/test';

/**
 * Recette APE verticale — navigateur isolé (pas le profil Chrome personnel).
 * Port 3013 pour ne pas perturber Vite :3001 ni P8 :3012.
 */
const PORT = Number(process.env.APE_E2E_PORT || 3013);

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: ['ape-vertical-recette.spec.js', 'ui-w1-week-nav.spec.js'],
  timeout: 300 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: process.env.APE_E2E_JSON || 'diagnostics/ape-baseline/recette/ape-vertical-playwright-results.json' }]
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
    reuseExistingServer: process.env.APE_E2E_REUSE === '1',
    env: {
      NODE_ENV: 'test',
      VITE_AUTH_MODE: 'local'
    }
  }
});
