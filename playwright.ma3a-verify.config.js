import { defineConfig, devices } from '@playwright/test';

/**
 * Campagne de vérification MA3-A — rapports isolés (ne pas écraser playwright-report-perf/).
 */
export default defineConfig({
  testDir: './tests/ma3a-verify',
  timeout: 180 * 1000,
  expect: { timeout: 30 * 1000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'assistant/eval/ma3a-verify/playwright-report', open: 'never' }],
    ['json', { outputFile: 'assistant/eval/ma3a-verify/playwright-results.json' }],
  ],
  use: {
    baseURL: 'http://127.0.0.1:3001',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',
    actionTimeout: 30 * 1000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 3001',
      port: 3001,
      timeout: 120 * 1000,
      reuseExistingServer: true,
      env: { NODE_ENV: 'development' },
    },
  ],
});
