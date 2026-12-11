import { defineConfig, devices } from '@playwright/test';

/**
 * Recette APE verticale — navigateur isolé (pas le profil Chrome personnel).
 * Port 3013 pour ne pas perturber Vite :3001 ni P8 :3012.
 */
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'ape-vertical-recette.spec.js',
  timeout: 300 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'diagnostics/ape-baseline/recette/ape-vertical-playwright-results.json' }]
  ],
  use: {
    baseURL: 'http://127.0.0.1:3013',
    ...devices['Desktop Chrome'],
    screenshot: 'on',
    trace: 'retain-on-failure',
    actionTimeout: 25 * 1000,
    video: 'off'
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
