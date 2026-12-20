import { defineConfig } from '@playwright/test';

// Uses the installed Edge; swiftshader makes WebGL render headless.
const use = {
  channel: 'msedge',
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
};

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 3,
  use: { baseURL: 'http://localhost:8787' },
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:8787',
    reuseExistingServer: false,
    timeout: 120000,
  },
  projects: [
    { name: 'desktop', use: { ...use, viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...use, viewport: { width: 390, height: 844 } } },
  ],
});
