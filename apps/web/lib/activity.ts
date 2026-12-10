import type { ActivityItem } from './types'

/** Where the changed object lives in the app, if it has a page. */
export function objectHref(e: Pick<ActivityItem, 'kind' | 'objectId' | 'after' | 'before'>): string | null {
  switch (e.kind) {
    case 'employee': return `/employees/${e.objectId}`
    case 'rule': return `/rules/${e.objectId}`
    case 'group': case 'picks': return `/groups/${e.objectId}`
    case 'policy': case 'category': return '/settings/policies'
    case 'reorder': return '/rules'
    default: return null
  }
}

/** UTC time of day, the same on server and client: '11:58 UTC'. */
export const timeOf = (at: string) => `${at.slice(11, 16)} UTC`

export const OBJECT_TYPE_LABEL: Record<ActivityItem['objectType'], string> = {
  employee: 'People', rule: 'Rules', group: 'Groups', group_pick: 'Group picks', policy: 'Policies and settings', assignment: 'Daily updates',
}

export const effectLabel = (e: Pick<ActivityItem, 'kind' | 'effectCount'>) =>
  e.kind === 'import' ? `${e.effectCount} records` : `${e.effectCount} policy ${e.effectCount === 1 ? 'change' : 'changes'}`
