import { Hono } from 'hono'
import { validate } from '../lib/validate'
import { actorBody, endRuleBody, reorderBody, rulesQuery, saveRuleBody } from '../schemas/requests'
import type { Services } from '../services'

export const ruleRoutes = (s: Services) =>
  new Hono()
    .get('/', validate('query', rulesQuery), async (c) => c.json(await s.catalog.rules(c.req.valid('query').category)))
    .get('/:ruleKey', async (c) => c.json(await s.catalog.ruleVersions(c.req.param('ruleKey'))))
    .post('/', validate('json', saveRuleBody), async (c) => {
      const { rule, actorId } = c.req.valid('json')
      return c.json(await s.changes.saveRule(rule, actorId), 201)
    })
    .post('/reorder', validate('json', reorderBody), async (c) => {
      const { actorId, ...body } = c.req.valid('json')
      return c.json(await s.changes.reorderRules(body, actorId))
    })
    .post('/:ruleKey/discard-draft', validate('json', actorBody), async (c) =>
      c.json(await s.changes.discardDraft(c.req.param('ruleKey'), c.req.valid('json').actorId)))
    .post('/:ruleKey/end', validate('json', endRuleBody), async (c) => {
      const { effectiveFrom, actorId } = c.req.valid('json')
      return c.json(await s.changes.endRule(c.req.param('ruleKey'), effectiveFrom, actorId))
    })
