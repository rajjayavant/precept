import { defineConfig } from '@playwright/test'

// Guided-tour suite (e2e/tour). Runs against its own servers so it never touches your dev data:
// the API on 8799 with a freshly seeded database, and Next on 3100 (build folder .next-e2e) proxying
// /__api to it. Both start and stop with the run. `bun run test:e2e` from the repo root.
// Playwright's own headless Chromium (`bunx playwright install chromium-headless-shell`): installed
// Chrome can be newer than this Playwright supports, and then hangs now and then creating a context.
// PW_CHANNEL=chrome uses installed Chrome instead.
const channel = process.env.PW_CHANNEL ?? ''
const API_PORT = 8799
const WEB_PORT = 3100
const DB = '.data/e2e-tour.sqlite'

export default defineConfig({
  testDir: './e2e/tour',
  testMatch: '**/*.e2e.ts',
  globalSetup: './e2e/tour/warmup.ts',
  fullyParallel: true,
  workers: 3,
  reporter: [['list']],
  timeout: 180_000,
  expect: { timeout: 10_000 },
  use: { baseURL: `http://localhost:${WEB_PORT}`, ...(channel ? { channel } : {}), headless: true, viewport: { width: 1440, height: 900 } },
  projects: [{ name: 'tour' }],
  webServer: [
    {
      command: `rm -f ${DB} ${DB}-wal ${DB}-shm && DB_PATH=${DB} PORT=${API_PORT} APP_TODAY=2026-12-10 bun apps/api/src/server.ts`,
      cwd: '../..',
      url: `http://localhost:${API_PORT}/health`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `bunx next dev -p ${WEB_PORT}`,
      env: { NEXT_DIST_DIR: '.next-e2e', NEXT_PUBLIC_API_URL: `http://localhost:${WEB_PORT}/__api`, E2E_API_PROXY: `http://localhost:${API_PORT}` },
      url: `http://localhost:${WEB_PORT}/employees`,
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
})
