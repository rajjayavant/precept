import { Hono } from 'hono'
import { validate } from '../lib/validate'
import { previewBody } from '../schemas/requests'
import type { Services } from '../services'

/** What a change would do. Validates like a save; writes nothing. */
export const previewRoutes = (s: Services) =>
  new Hono().post('/', validate('json', previewBody), async (c) => c.json(await s.changes.preview(c.req.valid('json').change)))
