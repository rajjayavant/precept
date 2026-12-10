// Apply migrations in name order, each atomically with its record in _migrations.
// Used for bun:sqlite. On D1, `wrangler d1 migrations apply` does the same job.
import type { SqlClient } from './client'
import { splitSqlStatements } from './sql-split'

export interface Migration { name: string; sql: string }

/** Returns the names of the migrations it applied (empty when already up to date). */
export async function migrate(client: SqlClient, migrations: readonly Migration[]): Promise<string[]> {
  await client.run('CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)')
  const done = new Set((await client.all<{ name: string }>('SELECT name FROM _migrations')).map((r) => r.name))
  const applied: string[] = []
  for (const m of [...migrations].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (done.has(m.name)) continue
    await client.batch([
      ...splitSqlStatements(m.sql).map((sql) => ({ sql, params: [] })),
      { sql: 'INSERT INTO _migrations (name, applied_at) VALUES (?, ?)', params: [m.name, new Date().toISOString()] },
    ])
    applied.push(m.name)
  }
  return applied
}
