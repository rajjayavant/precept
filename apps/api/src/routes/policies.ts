import { Hono } from 'hono'
import type { Services } from '../services'

/** Categories with their policies and how many people hold each one today. */
export const categoryRoutes = (s: Services) => new Hono().get('/', async (c) => c.json(await s.catalog.categories()))
