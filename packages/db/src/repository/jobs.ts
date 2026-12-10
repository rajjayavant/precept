// job_runs: reads and statement builders for scheduled jobs.
import type { ISODate } from '@hr/core'
import type { SqlClient, SqlStatement } from '../client'

export interface JobRun {
  jobName: string; runId: string; fromDate: ISODate; toDate: ISODate; startedAt: string; finishedAt: string | null
  status: 'running' | 'succeeded' | 'failed'; triggersFound: number; employeesSynced: number; error: string | null
}
interface JobRunRow {
  job_name: string; run_id: string; from_date: string; to_date: string; started_at: string; finished_at: string | null
  status: JobRun['status']; triggers_found: number; employees_synced: number; error: string | null
}

const fromRow = (r: JobRunRow): JobRun => ({
  jobName: r.job_name, runId: r.run_id, fromDate: r.from_date, toDate: r.to_date, startedAt: r.started_at,
  finishedAt: r.finished_at, status: r.status, triggersFound: r.triggers_found, employeesSynced: r.employees_synced, error: r.error,
})

export function jobQueries(db: SqlClient) {
  return {
    async lastSucceededRun(jobName: string): Promise<JobRun | null> {
      const row = await db.first<JobRunRow>(
        `SELECT * FROM job_runs WHERE job_name = ? AND status = 'succeeded' ORDER BY to_date DESC, started_at DESC LIMIT 1`, [jobName],
      )
      return row ? fromRow(row) : null
    },
    async jobRuns(jobName: string, limit: number): Promise<JobRun[]> {
      return (await db.all<JobRunRow>('SELECT * FROM job_runs WHERE job_name = ? ORDER BY started_at DESC, run_id DESC LIMIT ?', [jobName, limit])).map(fromRow)
    },
    async jobRun(runId: string): Promise<JobRun | null> {
      const row = await db.first<JobRunRow>('SELECT * FROM job_runs WHERE run_id = ?', [runId])
      return row ? fromRow(row) : null
    },
    /** The date of the initial import (the seed's root change), where the first run starts. */
    async importDate(rootChangeId: string): Promise<ISODate | null> {
      const row = await db.first<{ at: string }>('SELECT at FROM change_log WHERE change_id = ?', [rootChangeId])
      return row ? row.at.slice(0, 10) : null
    },
  }
}

export const jobStatements = {
  startJobRun: (r: Pick<JobRun, 'jobName' | 'runId' | 'fromDate' | 'toDate' | 'startedAt'>): SqlStatement => ({
    sql: `INSERT INTO job_runs (job_name, run_id, from_date, to_date, started_at, status) VALUES (?, ?, ?, ?, ?, 'running')`,
    params: [r.jobName, r.runId, r.fromDate, r.toDate, r.startedAt],
  }),
  finishJobRun: (runId: string, r: { status: 'succeeded' | 'failed'; finishedAt: string; triggersFound: number; employeesSynced: number; error: string | null }): SqlStatement => ({
    sql: 'UPDATE job_runs SET status = ?, finished_at = ?, triggers_found = ?, employees_synced = ?, error = ? WHERE run_id = ?',
    params: [r.status, r.finishedAt, r.triggersFound, r.employeesSynced, r.error, runId],
  }),
}
