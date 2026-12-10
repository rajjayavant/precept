import { Hono } from 'hono'
import { validate } from '../lib/validate'
import { dateQuery } from '../schemas/common'
import { addEmployeeBody, updateEmployeeBody } from '../schemas/requests'
import type { Services } from '../services'

export const employeeRoutes = (s: Services) =>
  new Hono()
    .get('/', validate('query', dateQuery), async (c) => c.json(await s.queries.employees(c.req.valid('query').date ?? s.today())))
    .get('/:id', validate('query', dateQuery), async (c) =>
      c.json(await s.queries.employee(c.req.param('id'), c.req.valid('query').date ?? s.today())))
    .get('/:id/policies', validate('query', dateQuery), async (c) =>
      c.json(await s.queries.policies(c.req.param('id'), c.req.valid('query').date ?? s.today())))
    .get('/:id/policies/:policyId/explain', validate('query', dateQuery), async (c) =>
      c.json(await s.queries.explain(c.req.param('id'), c.req.param('policyId'), c.req.valid('query').date ?? s.today())))
    .get('/:id/assignments', async (c) => c.json(await s.queries.assignments(c.req.param('id'))))
    .post('/', validate('json', addEmployeeBody), async (c) => {
      const { employee, actorId } = c.req.valid('json')
      return c.json(await s.changes.addEmployee(employee, actorId), 201)
    })
    .patch('/:id', validate('json', updateEmployeeBody), async (c) => {
      const { changes, effectiveFrom, actorId } = c.req.valid('json')
      return c.json(await s.changes.updateEmployee(c.req.param('id'), changes, effectiveFrom, actorId))
    })
