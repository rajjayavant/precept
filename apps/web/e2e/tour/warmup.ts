// Next.js dev compiles each route on first request: compile every tour route once, one at a time,
// before the parallel tests start.
import { tourSteps } from '../../lib/tour/tours'

export default async function warmup() {
  const routes = new Set(tourSteps().map((s) => s.route))
  for (const r of routes) await fetch(`http://localhost:3100${r}`).catch(() => undefined)
}
