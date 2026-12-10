import { Hono } from 'hono'
import { validate } from '../lib/validate'
import { dateQuery } from '../schemas/common'
import { picksBody, saveGroupBody } from '../schemas/requests'
import type { Services } from '../services'

export const groupRoutes = (s: Services) =>
  new Hono()
    .get('/', validate('query', dateQuery), async (c) => c.json(await s.groups.list(c.req.valid('query').date ?? s.today())))
    .get('/:id/members', validate('query', dateQuery), async (c) =>
      c.json(await s.groups.members(c.req.param('id'), c.req.valid('query').date ?? s.today())))
    .get('/:id', validate('query', dateQuery), async (c) =>
      c.json(await s.groups.detail(c.req.param('id'), c.req.valid('query').date ?? s.today())))
    .post('/', validate('json', saveGroupBody), async (c) => {
      const { group, include, exclude, actorId } = c.req.valid('json')
      return c.json(await s.changes.saveGroup(group, { include, exclude }, actorId), 201)
    })
    .post('/:id/picks', validate('json', picksBody), async (c) => {
      const { actorId, ...picks } = c.req.valid('json')
      return c.json(await s.changes.changePicks(c.req.param('id'), picks, actorId))
    })
