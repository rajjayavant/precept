# API

Base URL `http://localhost:8787`. JSON in and out. Types come from `packages/core/src/types`.

- `date` query params are optional `YYYY-MM-DD` and default to today (`APP_TODAY`, else the UTC date).
- Writes accept an optional `actorId` (default `usr_hr`) and return `{ change, diffs, writes: { opened, closed, removed } }`.
- Errors are always `{ "error": { "code", "message", "details"? } }`: 400 `invalid_request` (engine validation
  errors in `details`), 404 `not_found`, 409 `conflict`.

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/health` | | `{ ok: true, name: "Precept", today }` |
| GET | `/meta/attributes` | | attribute registry for the rule builder |
| GET | `/meta/operators` | | operators and the attribute types each supports |
| GET | `/meta/people` | | `[{ employeeId, name, employed }]` for pickers |
| GET | `/meta/users` | | `[{ userId, name, role, employeeId }]` (who can make changes) |
| GET | `/employees?date=` | | `[{ employeeId, name, title, level, department, workCountry, workState, status, employed }]` |
| GET | `/employees/:id?date=` | | `{ record, history: Employee[] }` |
| GET | `/employees/:id/policies?date=` | | `ResolveResult` (computed) |
| GET | `/employees/:id/policies/:policyId/explain?date=` | | `Explanation` |
| GET | `/employees/:id/assignments` | | stored assignments with `policyName` |
| POST | `/resolve` | `{ employeeIds, date? }` | `ResolveResult[]` |
| POST | `/preview` | `{ change: Change }` | `AssignmentDiff[]`, writes nothing |
| POST | `/employees` | `{ employee, actorId? }` | write result (onboarding), 201 |
| PATCH | `/employees/:id` | `{ changes, effectiveFrom, actorId? }` | write result |
| GET | `/categories` | | categories with policies and current assignee counts |
| PATCH | `/categories/:key` | `{ defaultPolicyId?, required?, effectiveFrom?, actorId? }` | write result. Reconciles the people whose policy in the category changes |
| POST | `/policies` | `{ policy: { categoryKey, name, description?, settings?, active? }, effectiveFrom?, actorId? }` | write result, 201 (server-generated `policyId`) |
| PATCH | `/policies/:id` | `{ name?, description?, settings?, active?, effectiveFrom?, actorId? }` | write result. Only `active` moves people |
| GET | `/setup/status` | | the setup checklist: `{ ok, checks, categoriesWithoutDefault, peopleMissingPolicies, unusedPolicies, lastRun }` |
| GET | `/rules?category=` | | rules in effect, upcoming and draft, by category, with `conditionText` and `matchCount` |
| GET | `/rules/:ruleKey` | | all versions, newest first, with `conditionText` and `createdByName` |
| POST | `/rules` | `{ rule, actorId? }` (no `ruleId`/`version`/`createdAt`) | write result, 201. Without `ruleKey`: a new rule with a generated key. With one: its next version (404 if unknown). `status: 'draft'` saves without assigning; one draft per rule, replaced in place |
| POST | `/rules/:ruleKey/end` | `{ effectiveFrom, actorId? }` | write result |
| POST | `/rules/:ruleKey/discard-draft` | `{ actorId? }` | write result (the draft is deleted; nobody's policies change) |
| POST | `/rules/reorder` | `{ categoryKey, isOverride, order: ruleKey[], effectiveFrom, actorId? }` | write result. New versions with priorities 10, 20, 30… from `effectiveFrom` |
| GET | `/groups?date=` | | groups with `conditionText` and `memberCount` |
| GET | `/groups/:id?date=` | | `{ record, mode, history, picks, memberCount, usedByRules }` |
| GET | `/groups/:id/members?date=` | | `[{ employeeId, name, via }]` |
| POST | `/groups` | `{ group, include?, exclude?, actorId? }` | write result, 201. Without `groupId`: a new group; with one: a new record from `group.validFrom` |
| POST | `/groups/:id/picks` | `{ include, exclude, remove, effectiveFrom, actorId? }` | write result |
| GET | `/changes?objectType=&objectId=&actorId=&employeeId=&from=&to=&cursor=&limit=` | | `{ entries, nextCursor }`, newest first. Each entry has `sentence`, `kind`, `actorName`, `effectCount`. Without `objectType`+`objectId`, only top-level changes are listed |
| GET | `/changes/:id` | | `{ entry (with field-level `fields`), cause, effects: { people, other, entries } }` |
| GET | `/changes/:id/effects` | | raw entries caused by that change |
| POST | `/reconcile/time` | `{ from, to }` | `{ triggers, change, writes }`; writes only up to today |
| GET | `/jobs/daily` | | the last 10 daily-update runs |
| POST | `/jobs/daily/run` | | `{ run, skipped, changeId }`. Idempotent: a second run on the same day is skipped |

## Examples (from the seed, today 2026-12-10; long arrays trimmed with `…`)

### `GET /employees/emp_arjun/policies`

```json
{
  "employeeId": "emp_arjun", "name": "Arjun Mehta", "date": "2026-12-10", "employed": true,
  "manager": { "employeeId": "emp_daniel", "name": "Daniel Kim" },
  "groups": [],
  "policies": [
    { "policyId": "pol_pay_monthly", "policyName": "Monthly", "categoryKey": "pay_schedule", "categoryLabel": "Pay schedule",
      "via": "override", "ruleId": "rule_arjun_monthly_v1", "ruleName": "Always pay Arjun monthly",
      "explanation": {
        "summary": "Monthly, from manual override \"Always pay Arjun monthly\".",
        "ruleChecks": [
          { "ruleId": "rule_arjun_monthly_v1", "ruleKey": "arjun_monthly", "ruleName": "Always pay Arjun monthly", "version": 1,
            "priority": 10, "isOverride": true, "effect": "include", "policyId": "pol_pay_monthly", "matched": true, "outcome": "won",
            "checks": [{ "text": "Employee is one of: Arjun Mehta (actual: Arjun Mehta)", "actual": "emp_arjun", "passed": true }] },
          …
        ] } },
    …
  ],
  "emptyCategories": []
}
```

### `GET /employees/emp_arjun/policies/pol_app_github/explain`

```json
{
  "summary": "Not given: GitHub. Blocked by rule \"No GitHub for contractors\" (v1, priority 30), which outranks \"Engineers get GitHub\".",
  "ruleChecks": [
    { "ruleId": "rule_no_github_contractors_v1", "ruleName": "No GitHub for contractors", "version": 1, "priority": 30,
      "isOverride": false, "effect": "exclude", "matched": true, "outcome": "blocking",
      "checks": [{ "text": "Employment type is contractor (actual: contractor)", "actual": "contractor", "passed": true }], … },
    { "ruleId": "rule_github_engineering_v1", "ruleName": "Engineers get GitHub", "version": 1, "priority": 20,
      "isOverride": false, "effect": "include", "matched": true, "outcome": "blocked",
      "checks": [{ "text": "Department is Engineering (actual: Engineering)", "actual": "Engineering", "passed": true }], … }
  ]
}
```

### `POST /preview`

```json
{ "change": { "type": "employee_updated", "employeeId": "emp_noah",
              "changes": { "workState": "CA", "workCity": "Oakland" }, "effectiveFrom": "2026-12-10" } }
```

```json
[
  { "employeeId": "emp_noah", "name": "Noah Williams", "effectiveFrom": "2026-12-10",
    "gained": [{ "policyId": "pol_ack_ca_meal", "policyName": "CA Meal Break Policy", "via": "rule", … }],
    "lost": [],
    "switched": [{ "from": { "policyName": "Standard Sick Leave", "via": "default", … },
                   "to":   { "policyName": "CA Sick Leave", "via": "rule", "ruleName": "California sick leave", … } }],
    "managerChanged": null, "groupsGained": [], "groupsLost": [] }
]
```

### `PATCH /employees/emp_noah`

```json
{ "changes": { "workState": "CA", "workCity": "Oakland", "changeNote": "Moved to the Oakland office" }, "effectiveFrom": "2026-12-10" }
```

```json
{
  "change": { "changeId": "chg_0mxhgr1vz00010fmfvto", "actorId": "usr_hr", "objectType": "employee", "objectId": "emp_noah",
              "action": "updated", "before": { "validFrom": "2022-09-12", "workState": "NY", … },
              "after": { "validFrom": "2026-12-10", "workState": "CA", "workCity": "Oakland", … },
              "causedBy": null, "note": "Moved to the Oakland office. Effective 2026-12-10" },
  "diffs": [ … same as the preview … ],
  "writes": {
    "opened": [
      { "assignmentId": "asg_0mxhgr1w1000313w2lsd", "employeeId": "emp_noah", "policyId": "pol_ack_ca_meal",
        "categoryKey": "acknowledgement", "validFrom": "2026-12-10", "validTo": null, "via": "rule", "ruleId": "rule_ca_meal_ack_v1",
        "reason": "CA Meal Break Policy, from rule \"California workers sign the meal break policy\" (v1, priority 10).",
        "changeId": "chg_0mxhgr1w1000412lryxg" },
      { "policyId": "pol_sick_ca", "validFrom": "2026-12-10", "ruleId": "rule_ca_sick_v1", … }
    ],
    "closed": [{ "assignmentId": "asg_1nw9jmb09f05f0", "employeeId": "emp_noah", "policyId": "pol_sick_standard", "validTo": "2026-12-10" }],
    "removed": []
  }
}
```

Each opened or closed assignment has its own change-log entry whose `causedBy` is the employee change:
`GET /changes/chg_0mxhgr1vz00010fmfvto/effects` lists them.

### `POST /rules`

```json
{ "rule": { "name": "Engineers get Notion AI", "policyId": "pol_app_notion_ai",
            "priority": 60, "condition": { "attribute": "department", "operator": "eq", "value": "Engineering" },
            "validFrom": "2026-12-10" } }
```

`201`, with a server-generated `ruleKey` (never derived from the name, so two rules can share a name) and
`effect`, `isOverride`, `status` and `validTo` defaulted. Send the `ruleKey` back to save the next version:

```json
{
  "change": { "objectType": "rule", "objectId": "rule_…", "action": "created",
              "after": { "ruleKey": "rule_…", "ruleId": "rule_…_v1", "version": 1, "status": "active", … }, … },
  "diffs": [ { "employeeId": "emp_arjun", "gained": [{ "policyName": "Notion AI", … }], … },
             { "employeeId": "emp_wei", "gained": [{ "policyName": "Notion AI", … }], … } ],
  "writes": { "opened": [ { "employeeId": "emp_arjun", "policyId": "pol_app_notion_ai", "validFrom": "2026-12-10", … },
                          { "employeeId": "emp_wei", "policyId": "pol_app_notion_ai", "validFrom": "2026-12-10", … } ],
              "closed": [], "removed": [] }
}
```

A priority already used in the same category and tier on overlapping dates is rejected:

```json
{ "error": { "code": "invalid_request", "message": "The rule is not valid",
             "details": [{ "field": "priority", "message": "Priority 20 is already used by \"Engineers get GitHub\" among App access rules on overlapping dates" }] } }
```

### `POST /groups/pilot-program/picks`

```json
{ "include": ["emp_tom"], "exclude": [], "remove": [], "effectiveFrom": "2026-12-10" }
```

Tom joins the group, so the "Notion AI for the pilot program" rule now matches him:

```json
{
  "change": { "changeId": "chg_0mxhjq8bt00021fxv1fg", "objectType": "group_pick", "objectId": "pilot-program", "action": "updated",
              "after": { "include": ["emp_tom"], "exclude": [], "remove": [] }, "note": "Effective 2026-12-10", … },
  "diffs": [ { "employeeId": "emp_tom", "name": "Tom Becker", "gained": [{ "policyName": "Notion AI", "via": "rule",
               "ruleName": "Notion AI for the pilot program", … }], "groupsGained": ["pilot-program"], … } ],
  "writes": { "opened": [ { "employeeId": "emp_tom", "policyId": "pol_app_notion_ai", "validFrom": "2026-12-10",
                            "reason": "Notion AI, from rule \"Notion AI for the pilot program\" (v1, priority 50).", … } ],
              "closed": [], "removed": [] }
}
```

### `POST /rules/reorder`

```json
{ "categoryKey": "time_off.vacation", "isOverride": false, "order": ["senior_vacation", "exec_vacation"],
  "effectiveFrom": "2026-12-10", "actorId": "usr_admin" }
```

Both rules get a new version from 2026-12-10 (Senior Vacation v3 at priority 10, Exec Vacation v2 at 20). The two execs switch;
everyone else on Senior Vacation is re-recorded under v3, so the audit trail names the version that applies:

```json
{
  "change": { "changeId": "chg_0mxhjq8c000050apc5np", "objectType": "rule", "objectId": "order:time_off.vacation:rules",
              "before": { "rules": [{ "name": "Execs get Exec Vacation", "priority": 10, "version": 1 }, { "name": "Senior Vacation", "priority": 20, "version": 2 }], … },
              "after":  { "rules": [{ "name": "Senior Vacation", "priority": 10, "version": 3 }, { "name": "Execs get Exec Vacation", "priority": 20, "version": 2 }], … }, … },
  "diffs": [ { "employeeId": "emp_james", "switched": [{ "from": { "policyName": "Exec Vacation", … }, "to": { "policyName": "Senior Vacation", … } }], … },
             { "employeeId": "emp_maya",  "switched": [{ "from": { "policyName": "Exec Vacation", … }, "to": { "policyName": "Senior Vacation", … } }], … } ],
  "writes": { "opened": [ … 9 rows … ], "closed": [ … 9 rows … ], "removed": [] }
}
```

An order that leaves out an active rule of that category and tier is a 400 with
`details: [{ "field": "order", "message": "\"Execs get Exec Vacation\" is missing from the new order" }]`.

### `GET /changes/chg_0mxhjq8c000050apc5np`

```json
{
  "entry": {
    "changeId": "chg_0mxhjq8c000050apc5np", "at": "2026-12-10T12:41:28.752Z", "kind": "reorder", "effectCount": 18,
    "actorName": "Maya Chen (Admin)",
    "sentence": "Maya Chen (Admin) reordered the Vacation rules: “Senior Vacation”, then “Execs get Exec Vacation”, from 10 Dec 2026",
    "fields": [ { "label": "Senior Vacation", "before": "Priority 20", "after": "Priority 10" },
                { "label": "Execs get Exec Vacation", "before": "Priority 10", "after": "Priority 20" } ],
    "before": { … }, "after": { … }, …
  },
  "cause": null,
  "effects": {
    "people": [ { "employeeId": "emp_maya", "name": "Maya Chen", "summary": "Maya Chen: switched Vacation from Exec Vacation to Senior Vacation",
                  "switched": [{ "category": "Vacation", "from": "Exec Vacation", "to": "Senior Vacation" }], "gained": [], "lost": [], "renewed": [] },
                { "employeeId": "emp_carlos", "name": "Carlos Rivera", "summary": "Carlos Rivera: kept Senior Vacation for a new reason",
                  "renewed": ["Senior Vacation"], … }, … ],
    "other": [],
    "entries": [ { "changeId": "chg_…", "sentence": "Maya Chen gained Senior Vacation from 10 Dec 2026" }, … ]
  }
}
```

### `GET /setup/status`

```json
{
  "date": "2026-12-10", "ok": true,
  "checks": [
    { "key": "defaults", "ok": true, "title": "Every required category has a default policy", "detail": "People always get something in required categories." },
    { "key": "coverage", "ok": true, "title": "No active employee is missing a required policy", "detail": "Everyone employed today has every required policy." },
    { "key": "policies_used", "ok": true, "title": "Every policy is used by at least one rule or is a default", "detail": "No unused policies." },
    { "key": "daily_update", "ok": true, "title": "The daily update ran today", "detail": "Last ran up to 2026-12-10" }
  ],
  "categoriesWithoutDefault": [], "peopleMissingPolicies": [], "unusedPolicies": [],
  "lastRun": { "runId": "run_0mxhjq7w300010m5mlpc", "fromDate": "2026-12-10", "toDate": "2026-12-10", "status": "succeeded", "employeesSynced": 0, … }
}
```

After `PATCH /categories/time_off.vacation {"defaultPolicyId": null}`, the `defaults` check fails with
`"detail": "Missing a default: Vacation"`, and `peopleMissingPolicies` lists everyone who was on the default.
