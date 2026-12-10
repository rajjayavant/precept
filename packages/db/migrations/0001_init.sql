-- Migration 0001: full schema. Dated tables use half-open ranges [valid_from, valid_to).
CREATE TABLE employees (
  employee_id TEXT NOT NULL, valid_from TEXT NOT NULL, valid_to TEXT,
  name TEXT NOT NULL, email TEXT NOT NULL, join_date TEXT NOT NULL, exit_date TEXT,
  status TEXT NOT NULL CHECK (status IN ('pre_hire','active','on_leave','terminated')),
  title TEXT NOT NULL, level TEXT NOT NULL, department TEXT NOT NULL,
  employment_type TEXT NOT NULL CHECK (employment_type IN ('full_time','part_time','contractor')),
  pay_type TEXT NOT NULL CHECK (pay_type IN ('hourly','salaried')),
  legal_entity TEXT NOT NULL, manager_id TEXT,
  work_country TEXT NOT NULL, work_state TEXT, work_city TEXT,
  work_arrangement TEXT NOT NULL CHECK (work_arrangement IN ('onsite','hybrid','remote')),
  home_country TEXT NOT NULL, home_state TEXT,
  custom_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(custom_json)),
  change_note TEXT,
  PRIMARY KEY (employee_id, valid_from),
  CHECK (valid_to IS NULL OR valid_to > valid_from)
);
CREATE UNIQUE INDEX ux_employees_current ON employees(employee_id) WHERE valid_to IS NULL;
CREATE INDEX ix_employees_manager ON employees(manager_id, valid_from);
CREATE INDEX ix_employees_join ON employees(join_date);

CREATE TABLE groups (
  group_id TEXT NOT NULL, valid_from TEXT NOT NULL, valid_to TEXT,
  name TEXT NOT NULL, description TEXT,
  condition_json TEXT CHECK (condition_json IS NULL OR json_valid(condition_json)),
  PRIMARY KEY (group_id, valid_from),
  CHECK (valid_to IS NULL OR valid_to > valid_from)
);
CREATE UNIQUE INDEX ux_groups_current ON groups(group_id) WHERE valid_to IS NULL;

CREATE TABLE group_picks (
  group_id TEXT NOT NULL, employee_id TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('include','exclude')),
  valid_from TEXT NOT NULL, valid_to TEXT, added_by TEXT NOT NULL,
  PRIMARY KEY (group_id, employee_id, valid_from),
  CHECK (valid_to IS NULL OR valid_to > valid_from)
);
CREATE INDEX ix_group_picks_employee ON group_picks(employee_id, valid_from);

CREATE TABLE policy_categories (
  category_key TEXT PRIMARY KEY, label TEXT NOT NULL,
  limit_type TEXT NOT NULL CHECK (limit_type IN ('one','many')),
  required INTEGER NOT NULL DEFAULT 0 CHECK (required IN (0,1)),
  default_policy_id TEXT REFERENCES policies(policy_id),
  sort_order INTEGER NOT NULL DEFAULT 0,
  CHECK (limit_type = 'one' OR (required = 0 AND default_policy_id IS NULL))
);

CREATE TABLE policies (
  policy_id TEXT PRIMARY KEY,
  category_key TEXT NOT NULL REFERENCES policy_categories(category_key),
  name TEXT NOT NULL, description TEXT,
  settings_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(settings_json)),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1))
);
CREATE INDEX ix_policies_category ON policies(category_key);

CREATE TABLE rules (
  rule_id TEXT PRIMARY KEY, rule_key TEXT NOT NULL, version INTEGER NOT NULL,
  name TEXT NOT NULL,
  policy_id TEXT NOT NULL REFERENCES policies(policy_id),
  category_key TEXT NOT NULL REFERENCES policy_categories(category_key),
  condition_json TEXT NOT NULL CHECK (json_valid(condition_json)),
  effect TEXT NOT NULL CHECK (effect IN ('include','exclude')),
  priority INTEGER NOT NULL,
  is_override INTEGER NOT NULL DEFAULT 0 CHECK (is_override IN (0,1)),
  valid_from TEXT NOT NULL, valid_to TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft','active')),
  created_by TEXT NOT NULL, created_at TEXT NOT NULL,
  UNIQUE (rule_key, version),
  CHECK (valid_to IS NULL OR valid_to > valid_from)
);
CREATE INDEX ix_rules_in_effect ON rules(status, category_key, valid_from);
CREATE INDEX ix_rules_policy ON rules(policy_id);

CREATE TABLE assignments (
  assignment_id TEXT PRIMARY KEY, employee_id TEXT NOT NULL,
  policy_id TEXT NOT NULL REFERENCES policies(policy_id),
  category_key TEXT NOT NULL, valid_from TEXT NOT NULL, valid_to TEXT,
  via TEXT NOT NULL CHECK (via IN ('rule','override','default')),
  rule_id TEXT REFERENCES rules(rule_id),
  reason TEXT NOT NULL,
  change_id TEXT NOT NULL REFERENCES change_log(change_id),
  CHECK (valid_to IS NULL OR valid_to > valid_from),
  CHECK ((via = 'default') = (rule_id IS NULL))
);
CREATE INDEX ix_assignments_employee_date ON assignments(employee_id, valid_from);
CREATE INDEX ix_assignments_current_emp ON assignments(employee_id, category_key) WHERE valid_to IS NULL;
CREATE INDEX ix_assignments_current_pol ON assignments(policy_id) WHERE valid_to IS NULL;

CREATE TABLE change_log (
  change_id TEXT PRIMARY KEY, at TEXT NOT NULL, actor_id TEXT NOT NULL,
  object_type TEXT NOT NULL CHECK (object_type IN ('employee','group','group_pick','policy','rule','assignment')),
  object_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('created','updated','ended','assigned','unassigned')),
  before_json TEXT CHECK (before_json IS NULL OR json_valid(before_json)),
  after_json TEXT CHECK (after_json IS NULL OR json_valid(after_json)),
  caused_by TEXT REFERENCES change_log(change_id),
  note TEXT
);
CREATE INDEX ix_change_log_object ON change_log(object_type, object_id, at);
CREATE INDEX ix_change_log_cause ON change_log(caused_by);
CREATE INDEX ix_change_log_at ON change_log(at);

CREATE TABLE users (
  user_id TEXT PRIMARY KEY, name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','hr','manager','employee','system')),
  employee_id TEXT
);
