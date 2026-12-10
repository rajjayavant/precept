// With reduced motion the tour completes and neither the tooltip nor the spotlight transitions.
import { expect, test } from '@playwright/test'
import { STEPS, expectStep, markWelcomed, tooltip } from './helpers'

test.use({ reducedMotion: 'reduce' })

test('reduced motion: no tooltip or spotlight transitions, tour completes', async ({ page, context }) => {
  await markWelcomed(context)
  await page.goto('/employees?tour=intro')
  for (let i = 0; i < STEPS.length; i++) {
    await expectStep(page, STEPS, i)
    const durations = await page.evaluate(() => [
      document.querySelector('[data-tour-tooltip]'),
      document.querySelector('.react-joyride__floater'),
      ...document.querySelectorAll('.react-joyride__spotlight path'),
    ].filter((e): e is Element => !!e).map((e) => getComputedStyle(e).transitionDuration))
    for (const d of durations) expect(d.split(',').every((x) => parseFloat(x) === 0), `transition ${d} at step ${i + 1}`).toBe(true)
    await page.keyboard.press(i === STEPS.length - 1 ? 'Enter' : 'ArrowRight')
  }
  await expect(tooltip(page)).toHaveCount(0)
})
