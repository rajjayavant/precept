// createApp: the whole HTTP API, independent of runtime. server.ts (Bun) and worker.ts
// (Cloudflare) only differ in the SqlClient and where "today" comes from.
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { handleError, handleNotFound } from './lib/errors'
import { categoryRoutes, policyRoutes } from './routes/policies'
import { setupRoutes } from './routes/setup'
import { changeRoutes } from './routes/changes'
import { employeeRoutes } from './routes/employees'
import { groupRoutes } from './routes/groups'
import { healthRoutes } from './routes/health'
import { jobRoutes } from './routes/jobs'
import { metaRoutes } from './routes/meta'
import { previewRoutes } from './routes/preview'
import { reconcileRoutes } from './routes/reconcile'
import { resolveRoutes } from './routes/resolve'
import { ruleRoutes } from './routes/rules'
import { createServices, type AppDeps } from './services'

export type { AppDeps }

const LOCAL_WEB = ['http://localhost:3000', 'http://127.0.0.1:3000']

export function createApp(deps: AppDeps, services = createServices(deps)): Hono {
  const s = services
  return new Hono()
    .use('*', cors({ origin: [...LOCAL_WEB, ...(deps.webOrigins ?? [])], allowMethods: ['GET', 'POST', 'PATCH', 'OPTIONS'], allowHeaders: ['Content-Type'] }))
    .onError(handleError)
    .notFound(handleNotFound)
    .route('/health', healthRoutes(s))
    .route('/meta', metaRoutes(s))
    .route('/employees', employeeRoutes(s))
    .route('/resolve', resolveRoutes(s))
    .route('/preview', previewRoutes(s))
    .route('/categories', categoryRoutes(s))
    .route('/policies', policyRoutes(s))
    .route('/setup', setupRoutes(s))
    .route('/rules', ruleRoutes(s))
    .route('/groups', groupRoutes(s))
    .route('/changes', changeRoutes(s))
    .route('/reconcile', reconcileRoutes(s))
    .route('/jobs', jobRoutes(s))
}
