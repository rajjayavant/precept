// Screenshots of every page at 1440 and 375 (in each theme project), plus the page's cumulative layout
// shift. Only runs when asked: SHOTS=before|after bun run test:ui -g screens
// Output: e2e/__screenshots__/borders/<phase>/ (gitignored), with cls.jsonl.
import { appendFileSync, mkdirSync } from 'node:fs'
import { test } from '@playwright/test'
import { PAGES } from './pages'

const phase = process.env.SHOTS
const dir = `e2e/__screenshots__/borders/${phase}`

for (const width of [1440, 375]) {
  for (const p of PAGES) {
    test(`screens: ${p.name} at ${width}`, async ({ page }, info) => {
      test.skip(!phase, 'set SHOTS=before or SHOTS=after')
      mkdirSync(dir, { recursive: true })
      await page.setViewportSize({ width, height: width === 1440 ? 900 : 812 })
      await page.addInitScript(() => {
        const w = window as unknown as { __cls: number }
        w.__cls = 0
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.__cls += e.value
        }).observe({ type: 'layout-shift', buffered: true })
      })
      await page.goto(p.path)
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(600)
      const name = `${info.project.name}-${width}-${p.name}`
      await page.screenshot({ path: `${dir}/${name}.png`, fullPage: true })
      const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls)
      appendFileSync(`${dir}/cls.jsonl`, `${JSON.stringify({ name, cls: Math.round(cls * 10000) / 10000 })}\n`)
    })
  }
}
