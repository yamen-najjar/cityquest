import { defineConfig, devices } from '@playwright/test';

if (!process.env.CQ_LOGIN_EXPIRY || process.env.NEXT_PUBLIC_SUPABASE_URL !== 'http://127.0.0.1:55621') {
  throw Error('Use npm run test:login for the isolated local stack.');
}

export default defineConfig({
  preserveOutput: 'never',
  webServer: {
    command: 'node node_modules/next/dist/bin/next build && node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3100',
    url: 'http://127.0.0.1:3100/nl/account',
    reuseExistingServer: false,
    timeout: 240_000,
  },
  testDir: 'tests/login',
  outputDir: 'test-results/login',
  workers: 1,
  reporter: 'list',
  use: { channel: 'chrome', trace: 'off', screenshot: 'off', video: 'off' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
});
