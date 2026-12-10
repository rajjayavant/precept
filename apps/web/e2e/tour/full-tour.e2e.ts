// The tour with the mouse, from the welcome dialog to Finish, on a fresh visit. Checks every step's
// title, count and spotlight; that only POST /preview is sent; that nothing logs an error or warning;
// and saves a screenshot of every step (1440, dark).
import { expect, test } from '@playwright/test'
import { DEMO } from '../../lib/tour/demo-fixtures'
import { SHOTS, STEPS, expectSpotlightOn, expectStep, markWelcomed, pad, storedProgress, tooltip, watchConsole, watchWrites } from './helpers'

test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 900 } })

const nextOrFinish = (i: number) => (i === STEPS.length - 1 ? 'Finish' : 'Next')

test('tour with the mouse: welcome to Finish, no writes, no console noise', async ({ page }) => {
  const problems = watchConsole(page)
  const writes = watchWrites(page)
  await page.goto('/employees')
  const welcome = page.getByRole('dialog', { name: 'Welcome to Precept' })
  await expect(welcome).toBeVisible()
  await welcome.getByRole('button', { name: 'Take the 1-minute tour' }).click()

  for (let i = 0; i < STEPS.length; i++) {
    const step = await expectStep(page, STEPS, i)
    await expectSpotlightOn(page, step, false)
    await page.screenshot({ path: `${SHOTS}/desktop-dark-${pad(i + 1)}-${step.def.id}.png` })
    await tooltip(page).getByRole('button', { name: nextOrFinish(i) }).click()
  }

  await expect(tooltip(page)).toHaveCount(0)
  const progress = await storedProgress(page)
  expect(progress.completed).toEqual(['intro'])
  expect(progress.last).toBeNull()
  expect(writes.filter((w) => !w.endsWith('/preview'))).toEqual([])

  await page.reload()
  await page.waitForLoadState('load')
  await page.waitForTimeout(1000)
  await expect(page.getByRole('dialog', { name: 'Welcome to Precept' })).toHaveCount(0)
  expect(problems).toEqual([])
})

test('the preview step leaves the edit form as it found it, with Save locked during the tour', async ({ page, context }) => {
  await markWelcomed(context)
  const i = STEPS.findIndex((s) => s.def.id === 'preview')
  await page.goto(`/employees/${DEMO.hourly.employeeId}/edit?tour=intro&step=${i + 1}`)
  await expectStep(page, STEPS, i)
  const workState = page.getByLabel('Work state', { exact: true })
  await expect(workState).toHaveValue(DEMO.hourly.newWorkState)
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  await tooltip(page).getByRole('button', { name: 'Exit tour' }).click()
  await expect(tooltip(page)).toHaveCount(0)
  await expect(workState).not.toHaveValue(DEMO.hourly.newWorkState)
  await workState.fill('WA')
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeEnabled()
})
