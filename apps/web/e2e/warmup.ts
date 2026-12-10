// Next.js dev compiles each route on first request; compile them one at a time before the
// parallel tests start, so a cold server doesn't make tests time out.
import { PAGES } from './pages'

export default async function warmup() {
  for (const p of PAGES) {
    await fetch(`http://localhost:3000${p.path}`).catch(() => undefined)
  }
}
