import { Hono } from 'hono'
import type { Services } from '../services'

/** The admin setup checklist. */
export const setupRoutes = (s: Services) => new Hono().get('/status', async (c) => c.json(await s.setup.status()))
