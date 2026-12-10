// The one database interface the repository talks to. D1 and bun:sqlite implement it.

export interface SqlStatement { sql: string; params: unknown[] }

export interface SqlClient {
  all<T>(sql: string, params?: unknown[]): Promise<T[]>
  first<T>(sql: string, params?: unknown[]): Promise<T | null>
  run(sql: string, params?: unknown[]): Promise<void>
  /** Atomic: every statement applies, or none does. */
  batch(statements: SqlStatement[]): Promise<void>
}

export type SqlValue = string | number | null

/** Normalise a parameter for SQLite: undefined -> NULL, booleans -> 0/1. Anything else is a bug. */
export function toSqlValue(value: unknown): SqlValue {
  if (value === undefined || value === null) return null
  if (typeof value === 'boolean') return value ? 1 : 0
  if (typeof value === 'string' || typeof value === 'number') return value
  throw new TypeError(`Cannot bind ${typeof value} as a SQL parameter; serialise it first`)
}
