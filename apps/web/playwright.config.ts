import { defineConfig } from '@playwright/test'

// UI checks (axe, reflow, reduced motion). Files end in .e2e.ts so `bun test` never picks them up.
// Uses installed Google Chrome by default; set PW_CHANNEL= (empty) after `bunx playwright install chromium` to use Playwright's build.
const channel = process.env.PW_CHANNEL ?? 'chrome'

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  testIgnore: 'tour/**', // the guided-tour suite has its own config: playwright.tour.config.ts
  globalSetup: './e2e/warmup.ts',
  fullyParallel: true,
  workers: 4,
  reporter: [['list']],
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:3000', ...(channel ? { channel } : {}), headless: true,
    // The first-visit tour welcome would cover every page: mark it answered.
    storageState: { cookies: [], origins: [{ origin: 'http://localhost:3000', localStorage: [{ name: 'precept.tour.v1', value: JSON.stringify({ completed: [], dismissed: true, last: null }) }] }] },
  },
  projects: [
    { name: 'dark', use: { colorScheme: 'dark' } },
    { name: 'light', use: { colorScheme: 'light' } },
  ],
  webServer: {
    command: 'bun scripts/dev.ts',
    cwd: '../..',
    url: 'http://localhost:3000/employees',
    reuseExistingServer: true,
    timeout: 180_000,
  },
})
