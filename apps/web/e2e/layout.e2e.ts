import { expect, test } from '@playwright/test'
import { PAGES } from './pages'

const WIDTHS = [320, 375, 768, 1024, 1440]

// Reflow (1.4.10): nothing scrolls sideways at any width. Run once (dark project) to keep it quick.
for (const width of WIDTHS) {
  test(`no horizontal scroll at ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'dark', 'layout is theme-independent')
    await page.setViewportSize({ width, height: 900 })
    for (const p of PAGES) {
      await page.goto(p.path)
      await page.waitForLoadState('networkidle')
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, `${p.path} overflows by ${overflow}px at ${width}px`).toBeLessThanOrEqual(0)
    }
  })
}

test('reduced motion: nothing animates', async ({ browser }, info) => {
  test.skip(info.project.name !== 'dark', 'once is enough')
  const page = await browser.newPage({ reducedMotion: 'reduce', colorScheme: 'dark' })
  await page.goto('/employees/emp_maya')
  await page.getByRole('button', { name: 'Why does Maya Chen have Exec Vacation?' }).click()
  await page.waitForTimeout(600)
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)
  expect(running).toBe(0)
  await expect(page.locator('.beam-dot')).toHaveCount(0)
  await page.close()
})
