import { defineConfig } from '@playwright/test'

// Records the demo video (e2e/demo). Not part of the test suites. Start the isolated servers first
// (API on 8799 with a fresh database, Next on 3100, as in playwright.tour.config.ts), then:
//   bunx playwright test -c playwright.demo.config.ts
// The raw .webm lands in test-results/; encode it to MP4 with ffmpeg.
export default defineConfig({
  testDir: './e2e/demo',
  testMatch: '**/*.demo.ts',
  workers: 1,
  reporter: [['list']],
  timeout: 600_000,
  use: { baseURL: process.env.DEMO_URL ?? 'http://localhost:3100', headless: true, actionTimeout: 20_000 },
})
