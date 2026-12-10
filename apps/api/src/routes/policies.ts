import { Hono } from 'hono'
import { validate } from '../lib/validate'
import { createPolicyBody, updateCategoryBody, updatePolicyBody } from '../schemas/requests'
import type { Services } from '../services'

/** Categories with their policies and how many people hold each one today; default and required changes. */
export const categoryRoutes = (s: Services) =>
  new Hono()
    .get('/', async (c) => c.json(await s.catalog.categories()))
    .patch('/:key', validate('json', updateCategoryBody), async (c) => {
      const { actorId, effectiveFrom, ...patch } = c.req.valid('json')
      return c.json(await s.policies.updateCategory(c.req.param('key'), patch, effectiveFrom, actorId))
    })

/** Create a policy; update its name, description, settings or active flag. */
export const policyRoutes = (s: Services) =>
  new Hono()
    .post('/', validate('json', createPolicyBody), async (c) => {
      const { policy, effectiveFrom, actorId } = c.req.valid('json')
      return c.json(await s.policies.createPolicy(policy, effectiveFrom, actorId), 201)
    })
    .patch('/:id', validate('json', updatePolicyBody), async (c) => {
      const { actorId, effectiveFrom, ...patch } = c.req.valid('json')
      return c.json(await s.policies.updatePolicy(c.req.param('id'), patch, effectiveFrom, actorId))
    })
