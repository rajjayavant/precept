// The guided tour, as data: six steps that teach the ideas behind Precept (what people get, why,
// previewing changes, how rules decide, the audit trail). A step names a target from targets.ts (or
// 'center'), its copy, and optionally the route that produces the UI state it needs (an open Why
// panel, a form). Steps inherit the previous step's route. Relative imports only: Playwright imports
// this file too.
import { DEMO } from './demo-fixtures'
import { TOUR_TARGETS as T, type TourTargetId } from './targets'

export type TourPlacement = 'top' | 'bottom' | 'left' | 'right' | 'auto' | 'center'

export interface TourStepDef {
  id: string
  target: TourTargetId | 'center'
  /** Below 768px, when the desktop target is hidden or off-canvas. */
  mobileTarget?: TourTargetId | 'center'
  placement?: TourPlacement
  mobilePlacement?: TourPlacement
  /** Path and query that produce this step's UI state. */
  route?: string
  title: string
  /** At most two short sentences. */
  body: string
  /** Optional "Try it" line, with keycaps. */
  hint?: { text: string; keys?: string[] }
  /** Values the page's form takes while this step shows (local state only, reset when the tour ends). */
  formPatch?: Record<string, string>
  /** Something the page does when this step shows. Never a save. */
  action?: 'preview'
  /** Wait until the target is marked data-tour-ready (for example, a preview has loaded). */
  waitForReady?: boolean
}

export interface TourDef { id: string; title: string; route: string; steps: TourStepDef[] }

const maya = `/employees/${DEMO.execInCa.employeeId}`

export const TOUR: TourDef = {
  id: 'intro',
  title: 'Getting started',
  route: '/employees',
  steps: [
    { id: 'nav', target: T.sidebarNav, mobileTarget: T.menuButton, placement: 'right', mobilePlacement: 'bottom',
      title: 'Find your way', body: 'People, rules, groups and activity all live here.',
      hint: { text: 'Jump anywhere with', keys: ['⌘', 'K'] } },
    { id: 'policies', target: T.policyCard, placement: 'bottom', route: maya,
      title: 'What each person gets',
      body: 'Each card is a kind of policy, like vacation or apps. The badge says how they got it: a rule, a manual override, or the default.' },
    { id: 'why', target: T.whyWinner, placement: 'left', mobilePlacement: 'bottom',
      route: `${maya}?why=${DEMO.execInCa.vacationPolicyId}`,
      title: 'Every policy explains why', body: 'This rule matched first, so it won. Each check shows the person’s real value, on any date.' },
    { id: 'preview', target: T.pendingChanges, placement: 'left', mobilePlacement: 'top',
      route: `/employees/${DEMO.hourly.employeeId}/edit`,
      formPatch: { workState: DEMO.hourly.newWorkState }, action: 'preview', waitForReady: true,
      title: 'Preview before saving', body: `We moved ${DEMO.hourly.name} to New York for this demo. This is what would switch, start and stop; nothing is saved.` },
    { id: 'rules', target: T.rulesCategory, placement: 'bottom', route: '/rules',
      title: 'Rules decide who gets what', body: 'For each kind of policy, the first matching rule wins. Manual overrides sit above every rule.' },
    { id: 'activity', target: T.activityFeed, placement: 'top', route: '/activity',
      title: 'Every change is recorded', body: 'Who changed what, when, and every policy it moved. Replay this tour from Help.' },
  ],
}

/** One step with its route resolved. */
export interface FlatStep { indexInTour: number; route: string; def: TourStepDef }

/** The tour's steps with every route resolved. */
export function tourSteps(): FlatStep[] {
  let route = TOUR.route
  return TOUR.steps.map((def, i) => {
    route = def.route ?? route
    return { indexInTour: i, route, def }
  })
}

/** The target a step uses at this viewport, or null for a centred step. */
export function targetFor(def: TourStepDef, mobile: boolean): TourTargetId | null {
  const t = mobile && def.mobileTarget ? def.mobileTarget : def.target
  return t === 'center' ? null : t
}
