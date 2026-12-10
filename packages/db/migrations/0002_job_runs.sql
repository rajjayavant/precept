-- Runs of scheduled jobs (the daily time-based update). The last successful to_date is
-- where the next run starts, which makes the job idempotent and lets it catch up.
CREATE TABLE job_runs (
  job_name TEXT NOT NULL,
  run_id TEXT PRIMARY KEY,
  from_date TEXT NOT NULL,
  to_date TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  status TEXT NOT NULL CHECK (status IN ('running','succeeded','failed')),
  triggers_found INTEGER NOT NULL DEFAULT 0,
  employees_synced INTEGER NOT NULL DEFAULT 0,
  error TEXT
);
CREATE INDEX ix_job_runs_latest ON job_runs(job_name, to_date);
