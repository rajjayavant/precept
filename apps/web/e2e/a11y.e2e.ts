import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { PAGES } from './pages'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async function audit(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).exclude('.film-grain').analyze()
  for (const v of violations) console.log(`[axe] ${label} ${v.impact} ${v.id}: ${v.help} (${v.nodes.length} nodes) ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
  const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(blocking.map((v) => `${v.id}: ${v.help}`), `serious/critical axe violations on ${label}`).toEqual([])
}

for (const p of PAGES) {
  test(`axe: ${p.name}`, async ({ page }, info) => {
    await page.goto(p.path)
    await page.waitForLoadState('networkidle')
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page).toHaveTitle(/Policy assignments/)
    await audit(page, `${info.project.name} ${p.name}`)
  })
}

test('axe: why sheet open', async ({ page }, info) => {
  await page.goto('/employees/emp_maya')
  await page.getByRole('button', { name: 'Why does Maya Chen have Exec Vacation?' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await audit(page, `${info.project.name} why-sheet`)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Why does Maya Chen have Exec Vacation?' })).toBeFocused()
})

test('axe: command palette open (Ctrl+K and the search button)', async ({ page }, info) => {
  await page.goto('/employees')
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+k')
  await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible()
  await page.keyboard.type('priya')
  await audit(page, `${info.project.name} palette`)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/emp_priya/)
  await page.getByRole('button', { name: 'Search (Command K)', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible()
})

test('axe: add people dialog with a preview', async ({ page }, info) => {
  await page.goto('/groups/pilot-program')
  await page.getByRole('button', { name: 'Add people' }).click()
  await page.locator('#pick-people').click()
  await page.getByRole('option', { name: 'Sofia Alvarez' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Preview impact' }).click()
  await expect(page.getByText('Gains Notion AI')).toBeVisible()
  await audit(page, `${info.project.name} add-people`)
})

test('axe: end rule dialog with a preview', async ({ page }, info) => {
  await page.goto('/rules/senior_vacation')
  await page.getByRole('button', { name: 'End rule' }).click()
  await page.getByRole('button', { name: 'Preview impact' }).click()
  await expect(page.getByText('Preview ready')).toBeVisible()
  await audit(page, `${info.project.name} end-rule`)
})

test('axe: reorder mode with a preview', async ({ page }, info) => {
  await page.goto('/rules')
  await page.getByRole('button', { name: 'Reorder Vacation rules' }).click()
  await page.getByRole('button', { name: 'Move Senior Vacation up' }).click()
  await expect(page.getByRole('button', { name: 'Move Senior Vacation down' })).toBeFocused()
  await page.getByRole('button', { name: 'Preview impact' }).click()
  await expect(page.getByText('Preview ready')).toBeVisible()
  await audit(page, `${info.project.name} reorder`)
})

test('axe: category default dialog with a preview', async ({ page }, info) => {
  await page.goto('/settings/policies')
  await page.getByRole('button', { name: 'Change default and required for Vacation' }).click()
  await page.getByLabel('Default policy').click()
  await page.getByRole('option', { name: 'Senior Vacation' }).click()
  await page.getByRole('button', { name: 'Preview impact' }).click()
  await expect(page.getByText('Preview ready')).toBeVisible()
  await audit(page, `${info.project.name} category-default`)
})

test('axe: new policy dialog with the settings editor', async ({ page }, info) => {
  await page.goto('/settings/policies')
  await page.getByRole('button', { name: 'New policy' }).first().click()
  await page.getByRole('button', { name: 'Add setting' }).click()
  await expect(page.getByLabel('Setting 2: name')).toBeVisible()
  await audit(page, `${info.project.name} new-policy`)
})

test('skip link is the first focusable element', async ({ page }) => {
  await page.goto('/employees')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
})
