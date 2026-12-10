# Precept: design document

Live demo: https://precept-web.rajjayavant.workers.dev. Brief: [ASSIGNMENT.md](ASSIGNMENT.md). API examples: [API.md](API.md).

## 1. The problem

Every HR feature asks the same question: **who gets which policy, from when to when, and why?** Vacation, pay,
apps and trainings all target people by location, department, tenure, employment type, org chart and manual
exceptions. Precept answers it once, with one generic engine that each feature plugs into as a *policy
category*, instead of nine targeting systems.

## 2. Core concepts

| Concept | What it is |
|---|---|
| **Employee** | Dated records; a change closes one record and opens the next |
| **Attribute** | A stored field (`workState`, `custom.<key>`) or computed one (`tenureYears`, `isManager`) |
| **Group** | A dated set of people: a condition, hand-picked includes and excludes, or both |
| **Category** | A slot such as Vacation: `one` at a time or `many`; may be `required`, may have a default |
| **Policy** | What is assigned (Exec Vacation, GitHub); its `settings` are opaque to the engine |
| **Condition** | AND, OR and NOT over attribute checks, `inGroup` and `employeeIn` |
| **Rule** | Policy P for people matching C: versioned, dated, priority, override tier, include or exclude |
| **Assignment** | Stored engine output, dated, with its reason (`via`, `rule_id`) and causing change |
| **Change log** | Every write with actor, before and after, linked to its cause |

Manager is a fact on the employee record (`managerId`), not a rule-assigned policy: HR sets that org-chart edge
directly, and rules read it (`isManager`) rather than produce it. Results show it beside the policies.

## 3. High-level design

```mermaid
flowchart LR
  B["Browser<br/>HR admin"] -->|"pages"| W["Web app<br/>Next.js on Workers"]
  W -->|"GET JSON"| R
  B -->|"preview, save"| R
  subgraph API["API: Workers in production, Bun locally"]
    R["Routes<br/>Hono + zod"] -->|"one call"| S["Services<br/>write path, queries"]
    S -->|"Dataset"| C["core<br/>pure engine"]
    S -->|"SQL batches"| D["db<br/>repository"]
  end
  T["Daily job<br/>cron / Bun timer"] -->|"daily.run()"| S
  D -->|"SqlClient"| DB[("D1 / SQLite")]
```

| Component | One responsibility | Must never |
|---|---|---|
| `packages/core` | Resolve, explain, preview, validate, plan writes, find time triggers | Do I/O or read the clock |
| `packages/db` | Schema, repository (the only SQL), D1 and SQLite clients | Hold business rules |
| API routes | Validate input with zod, call one service | Contain SQL or decisions |
| API services | Orchestrate engine and repository; the one write path | Build SQL |
| `apps/web` | Screens for HR, over HTTP | Import more than types from core |

**Read path.** "Priya's policies on 2026-02-01" is computed live: `resolve` evaluates the dated source tables for
that date, so any date costs the same as today. Stored `assignments` (history up to today) back the History
tab, holder counts and the audit chain, and are the baseline writes are planned against.

**Write path.** Every change goes through one function, `applyAndReconcile`:

```mermaid
sequenceDiagram
  participant UI as Web app
  participant API as Route + service
  participant E as Engine (core)
  participant DB as D1
  UI->>API: POST /preview (move Priya to NY from 2026-12-01)
  API-->>UI: engine preview: switch, gain, lose (nothing written)
  UI->>API: PATCH /employees/emp_priya (Save)
  API->>E: validate, applyChange, impactedEmployees
  API->>E: buildAssignmentTimeline, planTimelineWrites
  API->>DB: one batch: source rows, change, assignment writes, their log entries
  DB-->>UI: change, diffs, writes
```

The batch is one D1 transaction, so data, assignments and log never disagree; each assignment write's log entry
has `caused_by` set to the change. Rebuilding from the effective date fixes back-dated history, a replayed save
writes nothing, and future-dated changes leave assignments to the time path.

**Time path.** Tenure anniversaries, rules or records starting or ending, joins and exits change results with no
edit. `findTimeTriggers` finds those dates (solving `tenureYears >= 2` for the crossing day), and the daily job
reconciles from its last successful run in `job_runs` to today: missed days catch up, reruns are skipped.

**Conflicts.** In a `one` category the first match wins: an **override** (lowest priority first), a **normal
rule**, the **default**, else nothing (listed in `emptyCategories` if required). In `many`, each policy is decided
by its strongest matching tier: override exclude, override include, normal exclude, normal include. Priorities
are unique per category and tier (validated), `ruleId` breaks any tie, and output is sorted: shuffled input gives
byte-identical output (tested). Each rule gets an outcome (`won`, `outranked`, `blocked`, `no_match`, ...), each
condition a check with the actual value, each policy a summary sentence.

## 4. Low-level design

```mermaid
erDiagram
  direction LR
  employees ||--o{ group_picks : "employee_id"
  groups ||--o{ group_picks : "group_id"
  employees ||--o{ assignments : "employee_id"
  employees |o--o{ employees : "manager_id"
  policy_categories ||--o{ policies : "category_key"
  policies |o--o| policy_categories : "default_policy_id"
  policies ||--o{ rules : "policy_id"
  policies ||--o{ assignments : "policy_id"
  rules |o--o{ assignments : "rule_id"
  change_log ||--o{ assignments : "change_id"
  change_log |o--o{ change_log : "caused_by"
  users |o--o{ change_log : "actor_id"
  employees { text employee_id PK text valid_from PK }
  groups { text group_id PK text valid_from PK }
  group_picks { text group_id PK text employee_id PK text valid_from PK }
  policy_categories { text category_key PK text default_policy_id FK }
  policies { text policy_id PK text category_key FK }
  rules { text rule_id PK text policy_id FK text category_key FK }
  assignments { text assignment_id PK text policy_id FK text rule_id FK text change_id FK }
  change_log { text change_id PK text caused_by FK }
  users { text user_id PK }
  job_runs { text run_id PK text job_name }
```

| Table: purpose | Indexes: the query each serves |
|---|---|
| `employees`: dated records | `ux_employees_current` one open record; `ix_employees_manager` reports; `ix_employees_join` joins |
| `groups`, `group_picks`: dated | `ux_groups_current` one open record; `ix_group_picks_employee` a person's picks |
| `policy_categories`, `policies` | `ix_policies_category` policies of a category |
| `rules`: one row per version | `ix_rules_in_effect` active rules by category and date; `ix_rules_policy` |
| `assignments`: output and reason | `ix_assignments_employee_date` history; partial `_current_emp`, `_current_pol` open rows |
| `change_log`: the audit trail | `ix_change_log_object` history; `ix_change_log_cause` effects; `ix_change_log_at` feed |
| `users`, `job_runs` | `ix_job_runs_latest` last successful run |

Dates are `YYYY-MM-DD` in half-open ranges `[valid_from, valid_to)`; `valid_to NULL` means current. Versions are
appended, never overwritten. JSON holds only conditions, settings, custom fields and audit snapshots, checked by
`json_valid`; enums, booleans, `valid_to > valid_from` and `(via = 'default') = (rule_id IS NULL)` are CHECKs. Links to `employees` and `users` are logical, not foreign keys (employee keys are dated).

**Invariants in code:** no overlapping records (`applyChange` closes before it opens), unique priorities
(`validateRule`), no group cycles (`validateGroup`, plus an evaluator guard). Postgres would enforce the first two
with exclusion constraints, e.g. `EXCLUDE USING gist (employee_id WITH =, daterange(valid_from, valid_to) WITH &&)`.

**API.** JSON; `?date=` defaults to today. Writes ("write" below) take an optional
`actorId` and return `{ change, diffs, writes }`. Errors: `{ error: { code, message, details? } }` with 400, 404 or 409.

| Endpoint | Request → response |
|---|---|
| GET `/health`; `/meta/attributes`, `/operators`, `/people`, `/users` | → status; form registries and pickers |
| GET `/employees`; `/employees/:id`; `/:id/assignments` | → list; record and history; stored assignments |
| GET `/employees/:id/policies` | → `ResolveResult` (policies, groups, manager, gaps) |
| GET `/employees/:id/policies/:policyId/explain` | → `Explanation` (summary, rule checks) |
| POST `/resolve` | `{ employeeIds, date? }` → `ResolveResult[]` |
| POST `/preview` | `{ change }` → `AssignmentDiff[]` (no writes) |
| POST `/employees`; PATCH `/employees/:id` | `{ employee }`; `{ changes, effectiveFrom }` → write |
| GET `/categories`; PATCH `/categories/:key` | → counts; `{ defaultPolicyId?, required? }` → write |
| POST `/policies`; PATCH `/policies/:id` | `{ policy }`; `{ name?, settings?, active? }` → write |
| GET `/setup/status`; `/rules`; `/rules/:ruleKey` | → checklist; rules; versions |
| POST `/rules` | `{ rule }` (with `ruleKey`: next version) → write |
| POST `/rules/:ruleKey/end`, `/discard-draft`, `/rules/reorder` | `{ effectiveFrom }`; `{}`; `{ order }` → write |
| GET `/groups`; `/groups/:id`; `/:id/members` | → counts; detail; members with `via` |
| POST `/groups`; `/groups/:id/picks` | `{ group }`; `{ include, exclude, remove }` → write |
| GET `/changes?filters`; `/changes/:id`; `/:id/effects` | → paged feed; entry with cause and effects |
| POST `/reconcile/time`; GET, POST `/jobs/daily(/run)` | `{ from, to }` → writes; runs; run now |

## 5. UX for non-engineers

- **Setup checklist:** defaults set, nobody missing a policy, policies used, update ran; each ✗ links to a fix.
- **Previews everywhere:** onboarding ("these policies will be assigned on their start date"), edits, rules,
  picks, reorders and policy switches show who would switch, gain or lose what.
- **Why panel:** the winner, others in words ("Outranked by Execs get Exec Vacation"), ✓/✗ checks with values.
- **Readable rules and log:** condition chips, priority order, reorder buttons, drafts; activity in sentences;
  a guided tour (`?tour=intro`). WCAG 2.2 AA in both themes, down to 320px wide.

## 6. Auditability

"Why did Priya have Monthly pay on 2026-03-01?" `GET /employees/emp_priya/policies/pol_pay_monthly/explain?date=2026-03-01`
uses the rules in effect then: *Monthly, from rule "Global employees paid monthly" (v1, priority 10)*, check
"Work country is not US (actual: IN)". The stored row agrees (`pol_pay_monthly`, 2025-01-01 to
2026-06-01, `rule_id = rule_global_monthly_v1`). Its `change_id`, then `caused_by`, lead to the cause (here the
import; else the edit or rule save) with actor and before/after. Old versions are kept.

## 7. Architecture choices and scaling

- **Patterns:** reads are constant, writes rare but fan out, so writes store the timeline; other dates and
  previews are computed from dated inputs, so nothing goes stale.
- **D1 now, Postgres later:** D1 (SQLite on Cloudflare) gives one-command runs, free hosting and atomic batches.
  Production: Postgres via Hyperdrive (a pooler), JSONB with GIN indexes to find rules reading a changed
  attribute, exclusion constraints, `change_log` partitioned by month.
- **Scale and tenants:** huge edits go to Cloudflare Queues in chunks; one D1 database per company, or
  `company_id` with row-level security.
- **Ids:** prefixed and time-sortable (`chg_`, `asg_`); seed ids content-derived. Production: UUIDv7.
- **One app, two runtimes:** `createApp(deps)` takes a `SqlClient` and a clock: Bun locally, Workers in production.

## 8. Developer experience and extension

| To add | You add | Engine changes |
|---|---|---|
| A feature (learning budgets) | A `policy_categories` row and policies | None |
| A stored attribute | `custom.<key>` at once; or a column, mapper line, `ATTRIBUTES` entry | None |
| A computed attribute | One `ATTRIBUTES` entry with `compute` | None (time-based: a trigger) |
| An operator | The `Operator` type and an `OPERATORS` entry | None |
| A time trigger | A function in `engine/triggers.ts` | One module |

`bun test` runs 191 tests (core 122, api 41, db 17, scripts 7, web 4); Playwright adds axe checks per page in both
themes and tour suites with a target lint. `bun install && bun run dev` migrates, seeds and starts everything.

## 9. Tradeoffs and what's next

- The whole dataset loads per request and writes are synchronous: fine for hundreds of people. Next:
  per-employee loads, and Queues for very large edits.
- No sign-in or role checks; valid time only (not bitemporal); policies and categories aren't dated.
- Employee changes can't be back-dated before a later record.
