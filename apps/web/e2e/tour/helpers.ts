import { expect, type BrowserContext, type Locator, type Page } from '@playwright/test'
import { targetFor, tourSteps, type FlatStep } from '../../lib/tour/tours'

export const STORAGE_KEY = 'precept.tour.v1'
export const SHOTS = 'e2e/__screenshots__/tour'

export const tooltip = (page: Page): Locator => page.locator('[data-tour-tooltip]')

/** Skip the first-visit welcome (for tests that start tours another way). */
export async function markWelcomed(context: BrowserContext) {
  await context.addInitScript((key: string) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ completed: [], dismissed: true, last: null }))
  }, STORAGE_KEY)
}

export async function storedProgress(page: Page): Promise<{ completed: string[]; dismissed: boolean; last: { run: string; index: number } | null }> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), STORAGE_KEY)
}

/** Waits until step `index` of `steps` is on screen, and checks its title and "Step N of M". */
export async function expectStep(page: Page, steps: FlatStep[], index: number) {
  const step = steps[index]
  if (!step) throw new Error(`no step ${index}`)
  const t = tooltip(page)
  await expect(t.locator('h2')).toHaveText(step.def.title)
  await expect(t.locator('[aria-live="polite"]')).toHaveText(`Step ${index + 1} of ${steps.length}`)
  // Joyride fades the tooltip in; wait for it to settle and take focus.
  await expect(page.locator('.react-joyride__floater')).toHaveCSS('opacity', '1')
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[data-tour-tooltip]'))).toBe(true)
  return step
}

/** The spotlight's on-screen box (the outline path), or null for a centred step. */
async function spotlightBox(page: Page) {
  return page.evaluate(() => {
    const paths = document.querySelectorAll('.react-joyride__spotlight path')
    const outline = paths[paths.length - 1]
    if (!outline || paths.length < 2) return null
    const r = outline.getBoundingClientRect()
    return { x: r.x, y: r.y, width: r.width, height: r.height }
  })
}

/** The spotlight sits on the step's target (their boxes overlap). Skipped for centred steps. */
export async function expectSpotlightOn(page: Page, step: FlatStep, mobile: boolean) {
  const id = targetFor(step.def, mobile)
  if (!id) return
  const target = page.locator(`[data-tour="${id}"]`).first()
  await expect.poll(async () => {
    const [a, b] = [await spotlightBox(page), await target.boundingBox()]
    if (!a || !b) return false
    return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
  }, { message: `spotlight on ${id} (${step.def.id})` }).toBe(true)
}

/** The tour's steps, as the app builds them. */
export const STEPS: FlatStep[] = tourSteps()

/** Collects console errors and warnings, and page errors. */
export function watchConsole(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`) })
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  return problems
}

/** Records every request that could write: anything but GET/HEAD/OPTIONS. */
export function watchWrites(page: Page): string[] {
  const writes: string[] = []
  page.on('request', (r) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(r.method())) writes.push(`${r.method()} ${new URL(r.url()).pathname}`)
  })
  return writes
}

export const pad = (n: number) => String(n).padStart(2, '0')
