// Bun-only entry (@hr/db/bun): SqlClient over bun:sqlite, plus opening and bootstrapping a
// database file. The Worker bundle never imports this file.
import { Database } from 'bun:sqlite'
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { toSqlValue, type SqlClient } from './client'
import { migrate, type Migration } from './migrate'
import { splitSqlStatements } from './sql-split'

export function bunClient(db: Database): SqlClient {
  const bind = (params: unknown[] = []) => params.map(toSqlValue)
  return {
    async all<T>(sql: string, params?: unknown[]) {
      return db.prepare(sql).all(...bind(params)) as T[]
    },
    async first<T>(sql: string, params?: unknown[]) {
      return (db.prepare(sql).get(...bind(params)) as T | null) ?? null
    },
    async run(sql, params) {
      db.prepare(sql).run(...bind(params))
    },
    async batch(statements) {
      db.transaction(() => {
        for (const s of statements) db.prepare(s.sql).run(...bind(s.params))
      })()
    },
  }
}

/** Open (creating if needed) a database file, or ':memory:'. Foreign keys are enforced. */
export function openDatabase(path: string): Database {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new Database(path, { create: true })
  db.exec('PRAGMA foreign_keys = ON')
  if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL')
  return db
}

/** Every *.sql file in a directory, in name order. */
export function readMigrations(dir: string): Migration[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((name) => ({ name, sql: readFileSync(join(dir, name), 'utf8') }))
}

export const DB_PACKAGE_DIR = join(import.meta.dir, '..')
export const MIGRATIONS_DIR = join(DB_PACKAGE_DIR, 'migrations')
export const SEED_FILE = join(DB_PACKAGE_DIR, 'seed', 'seed.sql')

/** Run a SQL script (e.g. seed.sql) as one atomic batch. */
export async function runScript(client: SqlClient, script: string): Promise<number> {
  const statements = splitSqlStatements(script).map((sql) => ({ sql, params: [] }))
  await client.batch(statements)
  return statements.length
}

/**
 * Open a database, apply pending migrations, and seed it if the file did not exist before.
 * Returns the client and whether it was freshly seeded.
 */
export async function bootstrapDatabase(path: string, seedFile = SEED_FILE): Promise<{ db: Database; client: SqlClient; seeded: boolean }> {
  const isNew = path === ':memory:' || !existsSync(path)
  const db = openDatabase(path)
  const client = bunClient(db)
  await migrate(client, readMigrations(MIGRATIONS_DIR))
  if (isNew) await runScript(client, readFileSync(seedFile, 'utf8'))
  return { db, client, seeded: isNew }
}
