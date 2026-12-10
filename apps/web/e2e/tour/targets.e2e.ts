// Target lint: every step's target exists and is visible on its route, at desktop and phone sizes.
// A UI change that removes or hides a target fails here, before it breaks the tour.
import { expect, test } from '@playwright/test'
import { tourSelector } from '../../lib/tour/targets'
import { targetFor } from '../../lib/tour/tours'
import { STEPS, markWelcomed } from './helpers'

for (const size of [{ name: 'desktop', width: 1440, height: 900, mobile: false }, { name: 'phone', width: 375, height: 812, mobile: true }]) {
  test(`targets at ${size.name}`, async ({ page, context }) => {
    await markWelcomed(context)
    await page.setViewportSize({ width: size.width, height: size.height })
    for (const step of STEPS) {
      const id = targetFor(step.def, size.mobile)
      if (!id) continue
      await page.goto(step.route)
      await expect(page.locator(tourSelector(id)).first(), `${step.def.id}: [data-tour="${id}"] on ${step.route}`).toBeVisible()
    }
  })
}
