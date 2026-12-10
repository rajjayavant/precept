// Cloudflare Workers entry: D1 binding DB; today from the APP_TODAY var or the UTC date.
// The cron trigger in wrangler.jsonc runs the daily update (about 00:01 IST).
import { d1Client, type D1Like } from '@hr/db'
import type { Hono } from 'hono'
import { createApp } from './app'
import { resolveToday } from './lib/today'
import { createServices, type Services } from './services'

/** WEB_ORIGIN: the deployed dashboard's origin(s), comma separated, allowed by CORS. */
interface Env { DB: D1Like; APP_TODAY?: string; WEB_ORIGIN?: string }
/** The parts of Cloudflare's ExecutionContext this file uses (avoids the global workers types). */
interface WaitUntil { waitUntil(promise: Promise<unknown>): void }

let cached: { services: Services; app: Hono } | undefined

function setup(env: Env) {
  if (!cached) {
    const webOrigins = (env.WEB_ORIGIN ?? '').split(',').map((o) => o.trim()).filter(Boolean)
    const deps = { db: d1Client(env.DB), today: () => resolveToday(env.APP_TODAY), webOrigins }
    const services = createServices(deps)
    cached = { services, app: createApp(deps, services) }
  }
  return cached
}

export default {
  fetch(request: Request, env: Env): Response | Promise<Response> {
    return setup(env).app.fetch(request, env)
  },
  scheduled(_controller: unknown, env: Env, ctx: WaitUntil): void {
    ctx.waitUntil(setup(env).services.daily.run())
  },
}
