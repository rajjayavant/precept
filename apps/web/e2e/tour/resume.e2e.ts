// Skip at step 3, reload: a "Resume tour" toast offers step 3, and resuming lands there. Dismissing
// the toast forgets the unfinished tour.
import { expect, test } from '@playwright/test'
import { STEPS, expectStep, markWelcomed, storedProgress, tooltip } from './helpers'

test('skip, reload, resume from the same step; dismiss clears it', async ({ page, context }) => {
  await markWelcomed(context)
  await page.goto('/employees?tour=intro&step=3')
  await expectStep(page, STEPS, 2)
  await tooltip(page).getByRole('button', { name: 'Skip tour' }).click()
  await expect(tooltip(page)).toHaveCount(0)

  await page.reload()
  await expect(page.getByText('Resume tour from step 3?')).toBeVisible()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expectStep(page, STEPS, 2)

  await page.keyboard.press('Escape')
  await page.reload()
  await page.getByRole('button', { name: 'Dismiss' }).click()
  await expect(page.getByText('Resume tour from step 3?')).toHaveCount(0)
  expect((await storedProgress(page)).last).toBeNull()
})
