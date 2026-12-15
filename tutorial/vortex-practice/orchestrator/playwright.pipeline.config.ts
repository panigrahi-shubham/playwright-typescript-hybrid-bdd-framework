// Part 17, step 6: the normal config plus the two reporters the pipeline needs.
// JUnit with embedded annotations is the format Xray imports (test_key and requirements become properties).
import { defineConfig } from '@playwright/test';
import base from '../playwright.config';

const out = process.env.PIPELINE_OUT ?? 'qa-runs/latest';
export default defineConfig({
  ...base,
  testDir: '../tests',
  globalSetup: '../fixtures/global-setup.ts',
  reporter: [
    ['json', { outputFile: `${out}/results.json` }],
    ['junit', { outputFile: `${out}/junit.xml`, embedAnnotationsAsProperties: true }]
  ],
  use: {
    ...base.use,
    // Only needed where Chromium is installed in a non-standard place (some containers).
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}
  }
});
