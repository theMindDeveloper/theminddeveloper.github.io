import { defineConfig } from '@playwright/test';

const chrome = { channel: 'chrome', launchOptions: { args: ['--use-angle=metal'] } };

/** Uses the page and the brain in a real Chrome and in Safari's engine, on the built site: build first, then test:e2e. */
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4498' },
  webServer: { command: 'pnpm astro preview --port 4498', url: 'http://localhost:4498', reuseExistingServer: false },
  projects: [
    { name: 'desktop', use: { ...chrome, viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...chrome, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: 'safari', use: { browserName: 'webkit', viewport: { width: 1440, height: 900 } } },
    { name: 'safari-phone', use: { browserName: 'webkit', viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true } },
  ],
});
