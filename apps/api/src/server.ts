// Bun entry: bun:sqlite at ./.data/hr.sqlite (created, migrated and seeded on first run).
//   APP_TODAY=2026-12-10 bun --watch apps/api/src/server.ts
import { bootstrapDatabase } from '@hr/db/bun'
import { join, resolve } from 'node:path'
import { createApp } from './app'
import { resolveToday } from './lib/today'

const ROOT = resolve(import.meta.dir, '../../..')
const path = process.env.DB_PATH ?? join(ROOT, '.data', 'hr.sqlite')
const port = Number(process.env.PORT ?? 8787)

const { client, seeded } = await bootstrapDatabase(path)
const app = createApp({ db: client, today: () => resolveToday(process.env.APP_TODAY) })
Bun.serve({ port, fetch: app.fetch })
console.log(`API on http://localhost:${port} (db ${path}${seeded ? ', freshly seeded' : ''}, today ${resolveToday(process.env.APP_TODAY)})`)
