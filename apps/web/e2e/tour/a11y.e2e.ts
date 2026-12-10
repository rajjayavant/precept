// axe at every tour step, with the tooltip open, in dark and light. Fails on serious or critical
// issues. The tooltip is a named dialog with a live step count.
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { STEPS, expectStep, markWelcomed, tooltip } from './helpers'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

for (const scheme of ['dark', 'light'] as const) {
  test.describe(scheme, () => {
    test.use({ colorScheme: scheme })
    test(`axe at every tour step (${scheme})`, async ({ page, context }) => {
      await markWelcomed(context)
      await page.goto('/employees?tour=intro')
      for (let i = 0; i < STEPS.length; i++) {
        const step = await expectStep(page, STEPS, i)
        await expect(page.getByRole('dialog', { name: step.def.title })).toBeVisible()
        const { violations } = await new AxeBuilder({ page }).withTags(TAGS).exclude('.film-grain').analyze()
        const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
        expect(blocking.map((v) => `${v.id}: ${v.help}`), `axe at ${step.def.id}`).toEqual([])
        await tooltip(page).getByRole('button', { name: i === STEPS.length - 1 ? 'Finish' : 'Next' }).click()
      }
    })
  })
}
