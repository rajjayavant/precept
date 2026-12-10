import { Hono } from 'hono'
import { validate } from '../lib/validate'
import { changesQuery } from '../schemas/requests'
import type { Services } from '../services'

export const changeRoutes = (s: Services) =>
  new Hono()
    // Newest first. Without objectType + objectId: top-level changes only, each with its effect count.
    .get('/', validate('query', changesQuery), async (c) => c.json(await s.activity.feed(c.req.valid('query'))))
    .get('/:id', async (c) => c.json(await s.activity.detail(c.req.param('id'))))
    .get('/:id/effects', async (c) => c.json((await s.queries.changeEffects(c.req.param('id'))).effects))
