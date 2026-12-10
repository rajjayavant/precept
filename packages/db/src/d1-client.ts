// SqlClient over a Cloudflare D1 binding. Typed structurally so this package does not
// depend on @cloudflare/workers-types; a real D1Database satisfies these interfaces.
import { toSqlValue, type SqlClient } from './client'

export interface D1StatementLike {
  bind(...values: unknown[]): D1StatementLike
  all<T = unknown>(): Promise<{ results: T[] }>
  first<T = unknown>(): Promise<T | null>
  run(): Promise<unknown>
}

export interface D1Like {
  prepare(query: string): D1StatementLike
  batch(statements: D1StatementLike[]): Promise<unknown[]>
}

export function d1Client(db: D1Like): SqlClient {
  const prepare = (sql: string, params: unknown[] = []) => db.prepare(sql).bind(...params.map(toSqlValue))
  return {
    async all<T>(sql: string, params?: unknown[]) {
      return (await prepare(sql, params).all<T>()).results
    },
    async first<T>(sql: string, params?: unknown[]) {
      return prepare(sql, params).first<T>()
    },
    async run(sql, params) {
      await prepare(sql, params).run()
    },
    async batch(statements) {
      if (statements.length === 0) return
      // D1 runs a batch as one transaction.
      await db.batch(statements.map((s) => prepare(s.sql, s.params)))
    },
  }
}
