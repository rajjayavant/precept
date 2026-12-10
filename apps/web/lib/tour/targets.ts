// The single list of tour targets. Components put `data-tour={TOUR_TARGETS.x}` on the element; the
// tour refers to the same keys. Never target classes, text or DOM structure: they change, these don't.
// Where several elements share an id (every policy card), the first one in document order is used.
export const TOUR_TARGETS = {
  sidebarNav: 'sidebar-nav',
  menuButton: 'menu-button',
  helpMenu: 'help-menu',
  policyCard: 'policy-card',
  whyWinner: 'why-winner',
  pendingChanges: 'pending-changes',
  rulesCategory: 'rules-category',
  activityFeed: 'activity-feed',
} as const

export type TourTargetKey = keyof typeof TOUR_TARGETS
export type TourTargetId = (typeof TOUR_TARGETS)[TourTargetKey]

/** CSS selector for a target id. */
export const tourSelector = (id: TourTargetId) => `[data-tour="${id}"]`
