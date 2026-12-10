import { Hono } from 'hono'
import type { Services } from '../services'

export const healthRoutes = (s: Services) => new Hono().get('/', (c) => c.json({ ok: true, name: 'Precept', today: s.today() }))
