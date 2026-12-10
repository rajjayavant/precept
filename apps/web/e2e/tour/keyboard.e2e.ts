// Keyboard only: open Help with Tab and Enter, start the tour, move with → Enter ←, keep Tab inside
// the tooltip, then Esc mid-tour. Focus is never lost to <body> and returns to Help.
import { expect, test, type Page } from '@playwright/test'
import { STEPS, expectStep, markWelcomed, tooltip } from './helpers'

const focusTour = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('data-tour'))
const focusIsBody = (page: Page) => page.evaluate(() => document.activeElement === document.body || document.activeElement === null)

test('keyboard only: Help menu, arrows, Enter, focus trap, Esc', async ({ page, context }) => {
  await markWelcomed(context)
  await page.goto('/employees')
  await page.waitForLoadState('networkidle')
  for (let i = 0; i < 40 && (await focusTour(page)) !== 'help-menu'; i++) await page.keyboard.press('Tab')
  expect(await focusTour(page)).toBe('help-menu')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem', { name: /Take the tour/ })).toBeFocused()
  await page.keyboard.press('Enter')

  await expectStep(page, STEPS, 0)
  await page.keyboard.press('ArrowRight')
  await expectStep(page, STEPS, 1)
  await expect(tooltip(page).getByRole('button', { name: 'Next' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expectStep(page, STEPS, 2)
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => !!document.activeElement?.closest('[data-tour-tooltip]'))).toBe(true)
  }
  await page.keyboard.press('ArrowLeft')
  await expectStep(page, STEPS, 1)
  expect(await focusIsBody(page)).toBe(false)
  await page.keyboard.press('Escape')
  await expect(tooltip(page)).toHaveCount(0)
  await expect.poll(() => focusTour(page)).toBe('help-menu')
})
