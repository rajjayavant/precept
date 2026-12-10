// Read side of the activity log: the feed, one change in detail, and the daily-job summary.
import type { ChangeLogEntry, Id } from '@hr/core'
import type { FeedEntry, FeedFilter, Repository } from '@hr/db'
import { notFound } from '../../lib/errors'
import type { DatasetService } from '../dataset'
import { effectsByPerson } from './effects'
import { fieldChanges } from './fields'
import { names, type Names } from './names'
import { kindOf, sentence } from './sentences'

export type { ActivityKind } from './sentences'
export type { PersonEffect } from './effects'
export type { FieldChange } from './fields'

// Opaque cursor: base64url of "at|changeId" (both ASCII). btoa/atob work on Bun and Workers.
const encodeCursor = (c: { at: string; changeId: Id }) => btoa(`${c.at}|${c.changeId}`).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export function decodeCursor(s: string): { at: string; changeId: Id } | null {
  try {
    const [at, changeId] = atob(s.replace(/-/g, '+').replace(/_/g, '/')).split('|')
    return at && changeId ? { at, changeId } : null
  } catch { return null }
}

const item = (e: ChangeLogEntry & { effectCount: number }, n: Names) =>
  ({ ...e, kind: kindOf(e), sentence: sentence(e, n), actorName: n.actor(e.actorId) })
export type ActivityItem = ReturnType<typeof item>

export function activityService({ repo, dataset }: { repo: Repository; dataset: DatasetService }) {
  const load = async () => names(await dataset.load(), await repo.users())
  return {
    async feed(filter: Omit<FeedFilter, 'cursor'> & { cursor?: string }) {
      const cursor = filter.cursor ? decodeCursor(filter.cursor) ?? undefined : undefined
      const [n, page] = await Promise.all([load(), repo.changeFeed({ ...filter, cursor })])
      return { entries: page.entries.map((e: FeedEntry) => item(e, n)), nextCursor: page.nextCursor ? encodeCursor(page.nextCursor) : null }
    },

    async detail(changeId: Id) {
      const entry = await repo.changeById(changeId)
      if (!entry) throw notFound(`Change "${changeId}" not found`)
      const [n, effects, cause] = await Promise.all([load(), repo.changeEffects(changeId), entry.causedBy ? repo.changeById(entry.causedBy) : null])
      const causeCount = cause ? (await repo.changeEffects(cause.changeId)).length : 0
      return {
        entry: { ...item({ ...entry, effectCount: effects.length }, n), fields: fieldChanges(entry, n) },
        cause: cause ? item({ ...cause, effectCount: causeCount }, n) : null,
        effects: {
          people: effectsByPerson(effects, n),
          other: effects.filter((e) => e.objectType !== 'assignment').map((e) => item({ ...e, effectCount: 0 }, n)),
          entries: effects.map((e) => ({ changeId: e.changeId, sentence: sentence(e, n) })),
        },
      }
    },
  }
}
export type ActivityService = ReturnType<typeof activityService>
