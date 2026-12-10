// The tour on a phone (375×812, light): every tooltip fits the screen, nothing scrolls sideways,
// mobile targets are used. Saves a screenshot of every step.
import { expect, test } from '@playwright/test'
import { SHOTS, STEPS, expectSpotlightOn, expectStep, markWelcomed, pad, tooltip } from './helpers'

test.use({ viewport: { width: 375, height: 812 }, colorScheme: 'light', hasTouch: true, isMobile: true })

test('tour at 375×812', async ({ page, context }) => {
  await markWelcomed(context)
  await page.goto('/employees?tour=intro')
  for (let i = 0; i < STEPS.length; i++) {
    const step = await expectStep(page, STEPS, i)
    await expectSpotlightOn(page, step, true)
    const box = await tooltip(page).boundingBox()
    expect(box).not.toBeNull()
    if (box) {
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(375.5)
      expect(box.y + box.height).toBeLessThanOrEqual(812.5)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    await page.screenshot({ path: `${SHOTS}/phone-light-${pad(i + 1)}-${step.def.id}.png` })
    await tooltip(page).getByRole('button', { name: i === STEPS.length - 1 ? 'Finish' : 'Next' }).tap()
  }
  await expect(tooltip(page)).toHaveCount(0)
})
