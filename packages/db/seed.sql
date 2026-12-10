-- Idempotent sample data: safe to run on every `bun run dev`.
INSERT OR REPLACE INTO employees
  (id, first_name, last_name, email, department, location, employment_type, start_date, manager_id)
VALUES
  ('emp_001', 'Ada',   'Lovelace', 'ada@example.com',   'Engineering', 'US-CA', 'full_time',  '2021-03-01', NULL),
  ('emp_002', 'Grace', 'Hopper',   'grace@example.com', 'Engineering', 'US-NY', 'full_time',  '2024-06-15', 'emp_001'),
  ('emp_003', 'Alan',  'Turing',   'alan@example.com',  'Finance',     'GB',    'contractor', '2025-11-03', 'emp_001');
