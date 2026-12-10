import { Hono } from 'hono'
import { validate } from '../lib/validate'
import { resolveBody } from '../schemas/requests'
import type { Services } from '../services'

export const resolveRoutes = (s: Services) =>
  new Hono().post('/', validate('json', resolveBody), async (c) => {
    const { employeeIds, date } = c.req.valid('json')
    return c.json(await s.queries.resolve(employeeIds, date ?? s.today()))
  })
