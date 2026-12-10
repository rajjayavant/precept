// The daily update: apply time-based changes (tenure anniversaries, dated rules and records)
// from the last successful run up to today. Idempotent: a second run on the same day finds
// nothing to do. Runs on startup and every 15 minutes on Bun, and from the Worker cron.
import type { ISODate, Id } from '@hr/core'
import { jobStatements, newId, SEED_ROOT_CHANGE_ID, type JobRun, type Repository, type SqlClient } from '@hr/db'
import type { TimeReconcileService } from './reconcile-time'

export const DAILY_JOB = 'daily_time_update'

export interface DailyJobResult {
  /** The run recorded now, or the last successful one when there was nothing to do. */
  run: JobRun | null
  skipped: boolean
  changeId: Id | null
}

interface Deps { db: SqlClient; repo: Repository; time: TimeReconcileService; today: () => ISODate }

export function dailyJobService({ db, repo, time, today }: Deps) {
  return {
    /**
     * Runs from the last successful to_date (else the import date) up to today. A second run on the
     * same day does nothing. The very first run is always recorded, even with nothing to catch up,
     * so "the daily update ran today" holds on a fresh database.
     */
    async run(): Promise<DailyJobResult> {
      const last = await repo.lastSucceededRun(DAILY_JOB)
      const to = today()
      if (last && last.toDate >= to) return { run: last, skipped: true, changeId: null }
      const from = last?.toDate ?? (await repo.importDate(SEED_ROOT_CHANGE_ID)) ?? to
      const startedAt = new Date().toISOString()

      const runId = newId('run')
      if (from >= to) {
        await db.batch([
          jobStatements.startJobRun({ jobName: DAILY_JOB, runId, fromDate: to, toDate: to, startedAt }),
          jobStatements.finishJobRun(runId, { status: 'succeeded', finishedAt: startedAt, triggersFound: 0, employeesSynced: 0, error: null }),
        ])
        return { run: await repo.jobRun(runId), skipped: false, changeId: null }
      }
      await db.batch([jobStatements.startJobRun({ jobName: DAILY_JOB, runId, fromDate: from, toDate: to, startedAt })])
      try {
        const result = await time.run(from, to)
        const synced = new Set([...result.writes.opened, ...result.writes.closed, ...result.writes.removed].map((w) => w.employeeId))
        const triggers = result.triggers.filter((t) => t.date <= to).length
        await db.batch([jobStatements.finishJobRun(runId, {
          status: 'succeeded', finishedAt: new Date().toISOString(), triggersFound: triggers, employeesSynced: synced.size, error: null,
        })])
        return { run: await repo.jobRun(runId), skipped: false, changeId: result.change?.changeId ?? null }
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e)
        await db.batch([jobStatements.finishJobRun(runId, { status: 'failed', finishedAt: new Date().toISOString(), triggersFound: 0, employeesSynced: 0, error: message })])
        throw e
      }
    },
    runs: (limit = 10) => repo.jobRuns(DAILY_JOB, limit),
  }
}
export type DailyJobService = ReturnType<typeof dailyJobService>
