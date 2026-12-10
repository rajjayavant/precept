-- Migration number: 0001 	 employees
CREATE TABLE employees (
  id              TEXT PRIMARY KEY,
  first_name      TEXT NOT NULL,
  last_name       TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  department      TEXT NOT NULL,
  location        TEXT NOT NULL,           -- e.g. "US-CA", "GB"
  employment_type TEXT NOT NULL,           -- e.g. "full_time", "hourly", "contractor"
  start_date      TEXT NOT NULL,           -- ISO date, YYYY-MM-DD
  manager_id      TEXT REFERENCES employees(id),
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
