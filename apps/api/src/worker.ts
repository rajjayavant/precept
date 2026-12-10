// Cloudflare Workers entry: D1 binding DB; today from the APP_TODAY var or the UTC date.
import { d1Client, type D1Like } from '@hr/db'
import type { Hono } from 'hono'
import { createApp } from './app'
import { resolveToday } from './lib/today'

interface Env { DB: D1Like; APP_TODAY?: string }

let app: Hono | undefined

export default {
  fetch(request: Request, env: Env): Response | Promise<Response> {
    app ??= createApp({ db: d1Client(env.DB), today: () => resolveToday(env.APP_TODAY) })
    return app.fetch(request, env)
  },
}
