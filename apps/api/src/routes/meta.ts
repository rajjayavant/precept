import { Hono } from 'hono'
import type { Services } from '../services'

/** Registries for the rule builder, and a people list for pickers. */
export const metaRoutes = (s: Services) =>
  new Hono()
    .get('/attributes', (c) => c.json(s.catalog.attributes()))
    .get('/operators', (c) => c.json(s.catalog.operators()))
    .get('/people', async (c) => c.json(await s.catalog.people()))
    .get('/users', async (c) => c.json(await s.catalog.users()))
