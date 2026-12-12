import { defineConfig, devices } from '@playwright/test';

/**
 * APE cost isolation — navigateur isolé, port 3014 par défaut (3013 occupé par un autre processus ; 3001 non touché).
 */
const PORT = Number(process.env.APE_PERF_PORT || 3014);
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: process.env.APE_PERF_MATCH || 'ape-perf-isolation.spec.js',
  timeout: 600 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    ...devices['Desktop Chrome'],
    screenshot: 'only-on-failure',
    trace: 'off',
    actionTimeout: 25 * 1000,
    video: 'off'
  },
  webServer: {
    command: `npx vite --host 127.0.0.1 --port ${PORT} --strictPort`,
    port: PORT,
    timeout: 120 * 1000,
    reuseExistingServer: process.env.APE_PERF_REUSE === '1',
    env: { NODE_ENV: 'test', VITE_AUTH_MODE: 'local' }
  }
});


