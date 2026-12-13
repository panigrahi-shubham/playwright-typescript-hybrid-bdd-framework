import { defineConfig, devices } from '@playwright/test';
import { env } from './config/environment';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  globalSetup: './fixtures/global-setup.ts',
  use: {
    baseURL: env.baseURL,
    testIdAttribute: 'data-testid',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'db', testDir: './tests/db' },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: [/api\//, /db\//, /-mobile\.spec/] },
    // Part 9: run with --project=firefox / --project=webkit after `npx playwright install firefox webkit`
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testIgnore: [/api\//, /db\//, /-mobile\.spec/], grep: /@cross-browser/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testIgnore: [/api\//, /db\//, /-mobile\.spec/], grep: /@cross-browser/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /-mobile\.spec\.ts/ }
  ]
});
