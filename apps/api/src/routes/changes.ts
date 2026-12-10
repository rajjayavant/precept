import { Hono } from 'hono'
import { validate } from '../lib/validate'
import { changesQuery } from '../schemas/requests'
import type { Services } from '../services'

export const changeRoutes = (s: Services) =>
  new Hono()
    .get('/', validate('query', changesQuery), async (c) => {
      const { objectType, objectId } = c.req.valid('query')
      return c.json(await s.queries.changesFor(objectType, objectId))
    })
    .get('/:id/effects', async (c) => c.json((await s.queries.changeEffects(c.req.param('id'))).effects))
