// Records the product demo video (under 150 s) with captions explaining each step.
// Runs against its own freshly seeded servers (see playwright.demo.config.ts), so dev data is untouched.
import { test, type Locator } from '@playwright/test'
import { OVERLAY_SCRIPT } from './overlay'

const DAY = '2026-12-10'
const t0 = Date.now()
const log = (what: string) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}s  ${what}`)

test('demo video', async ({ browser }, info) => {
  test.setTimeout(600_000)
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
    recordVideo: { dir: info.outputPath('video'), size: { width: 1440, height: 900 } },
  })
  await context.addInitScript(() => {
    localStorage.setItem('precept.tour.v1', JSON.stringify({ completed: ['intro'], dismissed: true, last: null }))
    localStorage.setItem('hr-theme', 'dark')
  })
  await context.addInitScript(OVERLAY_SCRIPT)
  const page = await context.newPage()

  const set = (patch: Record<string, unknown>) => page.evaluate((p) => (window as unknown as { __demoSet: (x: unknown) => void }).__demoSet(p), patch)
  const say = async (step: string, caption: string) => { log(`${step}: ${caption.replace(/<[^>]+>/g, '')}`); await set({ step, caption }) }
  const hold = (ms: number) => page.waitForTimeout(ms)
  const go = async (path: string, ready: Locator) => {
    await page.goto(path)
    await ready.first().waitFor({ state: 'visible', timeout: 30_000 })
    await hold(300)
  }
  const point = async (target: Locator, ms = 700) => {
    const el = target.filter({ visible: true }).first()
    // Keep the target clear of the top bar and the caption at the bottom: scroll it to the middle.
    const before = await el.boundingBox()
    if (!before || before.y < 70 || before.y + before.height > 900 - 150) {
      await el.evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' }))
      await hold(700)
    }
    const box = await el.boundingBox()
    if (!box) throw new Error('no box for target')
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: Math.max(8, Math.round(ms / 25)) })
  }
  const click = async (target: Locator) => { await point(target); await hold(200); await target.filter({ visible: true }).first().click() }

  // ── 0. Title ─────────────────────────────────────────────────────────────────────────────────
  await go('/employees', page.getByRole('table').or(page.getByRole('list')))
  await set({ card: { title: 'Precept', text: 'HR policies assigned by rules, for any date, with the reason for every decision.', small: 'Product demo · Raj Jayavant' }, caption: '' })
  log('title')
  await hold(4500)
  await set({ card: null })
  await page.mouse.move(700, 450)

  // ── 1. Employees ─────────────────────────────────────────────────────────────────────────────
  await say('Employees', 'Every employee of the sample company, <b>as of a date</b> chosen at the top.')
  await point(page.getByLabel('As of').filter({ visible: true }), 900)
  await hold(2200)
  const maya = page.getByRole('link', { name: /Maya Chen/ })
  await say('Employees', 'Open anyone to see which policies they have today, and why.')
  await point(maya, 900)
  await hold(1200)
  await click(maya)
  await page.getByRole('heading', { level: 1, name: /Maya Chen/ }).waitFor()
  await hold(400)

  // ── 2. Employee page ─────────────────────────────────────────────────────────────────────────
  await say('One person', 'Maya is an executive in California. Each card is <b>one kind of policy</b>: vacation, pay, holidays, apps…')
  await hold(3500)
  const vacation = page.getByRole('region', { name: 'Vacation' })
  await point(vacation, 800)
  await say('One person', 'The badge shows how she got it: from a <b>Rule</b>, a <b>Manual override</b>, or the <b>Default</b>.')
  await hold(3200)

  // ── 3. Why? ──────────────────────────────────────────────────────────────────────────────────
  await say('Why?', 'Every policy can <b>explain itself</b>.')
  await click(vacation.getByRole('button', { name: /Why/ }))
  const sheet = page.getByRole('dialog')
  await sheet.waitFor()
  await hold(900)
  await say('Why?', '<b>“Execs get Exec Vacation”</b> matched first, so it won.')
  await point(sheet.locator('[data-tour="why-winner"]'), 700)
  await hold(3300)
  await say('Why?', '“Senior Vacation” matched too, but it is lower in priority, so it was <b>outranked</b>. Each check shows her actual value.')
  await point(sheet.getByText(/Outranked/).first(), 700)
  await page.mouse.wheel(0, 260)
  await hold(4200)
  await page.keyboard.press('Escape')
  await hold(400)

  // ── 4. Any date ──────────────────────────────────────────────────────────────────────────────
  await go('/employees/emp_priya?date=2026-02-01', page.getByRole('heading', { level: 1, name: /Priya/ }))
  await say('Any date', 'Priya on <b>1 Feb 2026</b>, while she worked in Mumbai: India holidays, monthly pay, India medical cover.')
  await point(page.getByRole('region', { name: 'Holiday calendar' }), 900)
  await hold(4000)
  const asOf = page.getByLabel('As of').filter({ visible: true })
  await click(asOf)
  await asOf.first().selectText()
  await say('Any date', 'Change the date to <b>today</b>…')
  await page.keyboard.type(DAY, { delay: 70 })
  await page.waitForURL((u) => !u.search.includes('2026-02-01'))
  await page.getByRole('region', { name: 'Holiday calendar' }).getByText(/US/).waitFor()
  await hold(400)
  await say('Any date', '…and after her June move to San Francisco: <b>US holidays, bi-weekly pay, California sick leave</b>.')
  await point(page.getByRole('region', { name: 'Pay schedule' }), 900)
  await hold(4200)

  // ── 5. Overrides and excludes ────────────────────────────────────────────────────────────────
  await go('/employees/emp_arjun?why=pol_pay_monthly', page.getByRole('dialog'))
  await say('Exceptions', 'Arjun is a contractor. A <b>manual override</b>, the top tier, pays him monthly, beating every normal rule.')
  await hold(4600)
  await page.keyboard.press('Escape')
  await hold(300)
  await say('Exceptions', 'He is in Engineering, but an <b>exclude rule</b> blocks GitHub for contractors: his apps show only Slack.')
  await point(page.getByRole('region', { name: 'App access' }), 800)
  await hold(4200)

  // ── 6. Preview, then save ────────────────────────────────────────────────────────────────────
  await go('/employees/emp_carlos/edit', page.getByLabel('Work state'))
  await say('Safe changes', 'Carlos works hourly in a California warehouse. Let’s move him to <b>New York</b>.')
  const state = page.getByLabel('Work state')
  await click(state)
  await state.selectText()
  await page.keyboard.type('NY', { delay: 120 })
  await hold(1500)
  await say('Safe changes', '<b>Preview</b> first: nothing is saved yet.')
  await click(page.getByRole('button', { name: 'Preview changes' }))
  const pending = page.locator('[data-tour="pending-changes"]')
  await pending.getByText(/switch|gain|lose/i).first().waitFor()
  await hold(500)
  await say('Safe changes', 'Exactly what would <b>switch</b>, be <b>gained</b> and be <b>lost</b>: California sick leave, meal breaks, training…')
  await point(pending, 800)
  await page.mouse.wheel(0, 300)
  await hold(5200)
  await say('Safe changes', '<b>Save</b> records the move and every policy change it caused, in one step.')
  await click(page.getByRole('button', { name: 'Save changes' }))
  await page.getByText(/Saved/).first().waitFor()
  await hold(3200)

  // ── 7. Activity ──────────────────────────────────────────────────────────────────────────────
  await click(page.getByRole('navigation').getByRole('link', { name: 'Activity' }))
  await page.locator('[data-tour="activity-feed"]').waitFor()
  await hold(300)
  await say('Audit trail', 'Every change is logged in plain English: <b>who</b>, <b>when</b>, and each policy it affected.')
  const firstItem = page.locator('[data-tour="activity-feed"]').getByRole('link').first()
  await point(firstItem, 800)
  await hold(3400)
  await click(firstItem)
  await page.getByRole('heading', { level: 1 }).waitFor()
  await hold(300)
  await say('Audit trail', 'Open a change to see the fields before and after, and its <b>effects</b> on each person.')
  await page.mouse.wheel(0, 380)
  await hold(4600)

  // ── 8. Rules ─────────────────────────────────────────────────────────────────────────────────
  await click(page.getByRole('navigation').getByRole('link', { name: 'Rules' }))
  await page.locator('[data-tour="rules-category"]').first().waitFor()
  await hold(300)
  await say('Rules', 'Rules decide who gets which policy, written as <b>readable conditions</b>.')
  await point(page.locator('[data-tour="rules-category"]').first(), 800)
  await hold(3600)
  await say('Rules', 'Manual overrides come first, then <b>higher in the list wins</b>. Reorder, edit or end a rule, always with a preview.')
  await point(page.getByText('Always pay Arjun monthly'), 900)
  await hold(4600)

  // ── 9. Groups ────────────────────────────────────────────────────────────────────────────────
  await go('/groups/pilot-program', page.getByRole('heading', { level: 1, name: /Pilot program/ }))
  await say('Groups', 'Groups are named sets of people, <b>by conditions or picked by hand</b>. Rules can target a group.')
  await hold(4400)

  // ── 10. Setup ────────────────────────────────────────────────────────────────────────────────
  await click(page.getByRole('link', { name: 'Policies and setup' }))
  await page.getByRole('heading', { level: 1 }).waitFor()
  await hold(300)
  await say('Setup', 'The <b>setup checklist</b> tells an admin what is left: defaults, gaps, unused policies, the daily update.')
  await hold(4600)

  // ── 11. Time ─────────────────────────────────────────────────────────────────────────────────
  await go('/employees/emp_tom?date=2026-12-14', page.getByRole('heading', { level: 1, name: /Tom/ }))
  await say('Time', 'Some changes happen with time. Tom’s 5-year anniversary is on <b>15 Dec</b>: the day before, 401k Standard…')
  await point(page.getByRole('region', { name: 'Retirement plan' }), 800)
  await hold(4000)
  await go('/employees/emp_tom?date=2026-12-15', page.getByRole('region', { name: 'Retirement plan' }))
  await point(page.getByRole('region', { name: 'Retirement plan' }), 500)
  await say('Time', '…on the day, <b>401k Enhanced Match</b>. A daily job records these switches automatically.')
  await hold(4400)

  // ── Outro ────────────────────────────────────────────────────────────────────────────────────
  await set({ caption: '', card: { title: 'Precept', text: 'Resolve any date. Explain every decision. Preview every change.', small: 'precept-web.rajjayavant.workers.dev · github.com/rajjayavant/precept' } })
  log('outro')
  await hold(4500)

  await context.close()
  log('done')
})

