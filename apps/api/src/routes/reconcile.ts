import { Hono } from 'hono'
import { validate } from '../lib/validate'
import { reconcileBody } from '../schemas/requests'
import type { Services } from '../services'

/** The daily job (cron in production): apply time-based changes between two dates. */
export const reconcileRoutes = (s: Services) =>
  new Hono().post('/time', validate('json', reconcileBody), async (c) => {
    const { from, to } = c.req.valid('json')
    return c.json(await s.time.run(from, to))
  })
