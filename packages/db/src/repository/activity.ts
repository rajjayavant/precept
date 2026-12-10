// The activity feed: change_log entries newest first, with filters and cursor pagination on (at, change_id).
import type { ChangeLogEntry, Id, ISODate } from '@hr/core'
import type { SqlClient } from '../client'
import { changeFromRow, type ChangeRow } from '../mappers'

export interface FeedFilter {
  objectType?: ChangeLogEntry['objectType']
  objectId?: Id
  actorId?: Id
  /** A person: changes to their record, picks naming them, and changes that moved their policies. */
  employeeId?: Id
  from?: ISODate
  to?: ISODate // inclusive
  cursor?: { at: string; changeId: Id }
  limit: number
}

export type FeedEntry = ChangeLogEntry & { effectCount: number }
export interface FeedPage { entries: FeedEntry[]; nextCursor: { at: string; changeId: Id } | null }

export function activityQueries(db: SqlClient) {
  return {
    /**
     * Without an object filter only top-level entries are listed (each with the number of entries
     * it caused); with objectType + objectId every entry for that object is listed, as before.
     */
    async changeFeed(f: FeedFilter): Promise<FeedPage> {
      const where: string[] = []
      const params: unknown[] = []
      if (f.objectType && f.objectId) { where.push('c.object_type = ? AND c.object_id = ?'); params.push(f.objectType, f.objectId) } else {
        where.push('c.caused_by IS NULL')
        if (f.objectType) { where.push('c.object_type = ?'); params.push(f.objectType) }
      }
      if (f.actorId) { where.push('c.actor_id = ?'); params.push(f.actorId) }
      if (f.from) { where.push('c.at >= ?'); params.push(f.from) }
      if (f.to) { where.push('c.at <= ?'); params.push(`${f.to}T23:59:59.999Z`) }
      if (f.employeeId) {
        where.push(`(
          (c.object_type = 'employee' AND c.object_id = ?)
          OR (c.object_type IN ('group_pick', 'group') AND c.after_json LIKE ?)
          OR c.change_id IN (
            SELECT e.caused_by FROM change_log e WHERE e.caused_by IS NOT NULL AND (
              (e.object_type = 'assignment' AND COALESCE(json_extract(e.after_json, '$.employeeId'), json_extract(e.before_json, '$.employeeId')) = ?)
              OR (e.object_type = 'employee' AND e.object_id = ?))))`)
        params.push(f.employeeId, `%"${f.employeeId}"%`, f.employeeId, f.employeeId)
      }
      if (f.cursor) { where.push('(c.at < ? OR (c.at = ? AND c.change_id < ?))'); params.push(f.cursor.at, f.cursor.at, f.cursor.changeId) }
      const rows = await db.all<ChangeRow & { effect_count: number }>(
        `SELECT c.*, (SELECT COUNT(*) FROM change_log e WHERE e.caused_by = c.change_id) AS effect_count
           FROM change_log c WHERE ${where.join(' AND ')}
          ORDER BY c.at DESC, c.change_id DESC LIMIT ?`, [...params, f.limit + 1],
      )
      const entries = rows.slice(0, f.limit).map((r) => ({ ...changeFromRow(r), effectCount: r.effect_count }))
      const last = entries.at(-1)
      return { entries, nextCursor: rows.length > f.limit && last ? { at: last.at, changeId: last.changeId } : null }
    },
  }
}
