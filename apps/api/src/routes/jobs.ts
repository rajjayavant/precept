import { Hono } from 'hono'
import type { Services } from '../services'

/** The daily update: recent runs, and a manual "run now". */
export const jobRoutes = (s: Services) =>
  new Hono()
    .get('/daily', async (c) => c.json(await s.daily.runs(10)))
    .post('/daily/run', async (c) => c.json(await s.daily.run()))
