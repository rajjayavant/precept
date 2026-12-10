// Bun entry: bun:sqlite at ./.data/hr.sqlite (created, migrated and seeded on first run).
//   APP_TODAY=2026-12-10 bun --watch apps/api/src/server.ts
// The daily update runs once on startup (catch-up), then whenever the date changes.
import { bootstrapDatabase } from '@hr/db/bun'
import { join, resolve } from 'node:path'
import { createApp } from './app'
import { resolveToday } from './lib/today'
import { createServices } from './services'

const ROOT = resolve(import.meta.dir, '../../..')
const path = process.env.DB_PATH ?? join(ROOT, '.data', 'hr.sqlite')
const port = Number(process.env.PORT ?? 8787)
const today = () => resolveToday(process.env.APP_TODAY)
const CHECK_EVERY_MS = 15 * 60 * 1000

const { client, seeded } = await bootstrapDatabase(path)
const services = createServices({ db: client, today })
const app = createApp({ db: client, today }, services)
Bun.serve({ port, fetch: app.fetch })
console.log(`API on http://localhost:${port} (db ${path}${seeded ? ', freshly seeded' : ''}, today ${today()})`)

let lastRunFor: string | null = null
async function dailyUpdate() {
  const date = today()
  if (date === lastRunFor) return
  try {
    const { run, skipped } = await services.daily.run()
    lastRunFor = date
    console.log(skipped ? `Daily update: already up to date (${date})` : `Daily update ${run?.fromDate} → ${run?.toDate}: ${run?.employeesSynced ?? 0} people updated`)
  } catch (e) {
    console.error('Daily update failed; will retry at the next check', e)
  }
}

if (process.env.NODE_ENV !== 'test') {
  await dailyUpdate()
  setInterval(dailyUpdate, CHECK_EVERY_MS)
}
