const { defineConfig } = require('@playwright/test');

const live = process.env.E2E_TARGET === 'live';
const localURL = 'http://127.0.0.1:3001';

module.exports = defineConfig({
  testDir: './tests/e2e',
  // Only explicitly marked, read-only smoke specs may run against production.
  testMatch: live ? '**/*.smoke.spec.js' : '**/*.spec.js',
  workers: 2,
  projects: [{ name: live ? 'live-chromium' : 'local-chromium' }],
  reporter: [['list'], ['html', { open: 'never' }]],
  expect: { timeout: 10_000 },
  use: {
    browserName: 'chromium',
    baseURL: live ? 'https://fiscal-insights.ca' : localURL,
    locale: 'en-CA',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: live ? undefined : {
    command: 'npm run serve',
    url: localURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
