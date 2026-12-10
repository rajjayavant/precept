import { bootstrapDatabase } from '@hr/db/bun'
import { createRepository } from '@hr/db'
import { createApp } from '../src/app'

/** A fresh in-memory database, migrated and seeded from the real seed.sql. `today` may be a function to move time. */
export async function testApp(today: string | (() => string) = '2026-12-10') {
  const { client } = await bootstrapDatabase(':memory:')
  const app = createApp({ db: client, today: typeof today === 'string' ? () => today : today })
  const call = async <T = unknown>(method: string, path: string, body?: unknown): Promise<{ status: number; body: T }> => {
    const res = await app.request(path, {
      method, headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    return { status: res.status, body: (await res.json()) as T }
  }
  return { app, call, repo: createRepository(client) }
}
