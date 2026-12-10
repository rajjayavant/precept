# API

Base URL `http://localhost:8787`. JSON in and out. Types come from `packages/core/src/types`.

- `date` query params are optional `YYYY-MM-DD` and default to today (`APP_TODAY`, else the UTC date).
- Writes accept an optional `actorId` (default `usr_hr`) and return `{ change, diffs, writes: { opened, closed, removed } }`.
- Errors are always `{ "error": { "code", "message", "details"? } }`: 400 `invalid_request` (engine validation
  errors in `details`), 404 `not_found`, 409 `conflict`.

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/health` | | `{ ok: true, today }` |
| GET | `/meta/attributes` | | attribute registry for the rule builder |
| GET | `/meta/operators` | | operators and the attribute types each supports |
| GET | `/meta/people` | | `[{ employeeId, name, employed }]` for pickers |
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
| GET | `/rules?category=` | | rules in effect, upcoming and draft, by category, with `conditionText` and `matchCount` |
| GET | `/rules/:ruleKey` | | all versions, newest first |
| POST | `/rules` | `{ rule, actorId? }` (no `ruleId`/`version`/`createdAt`) | write result, 201. Next version if `ruleKey` exists; `status: 'draft'` saves without assigning |
| POST | `/rules/:ruleKey/end` | `{ effectiveFrom, actorId? }` | write result |
| GET | `/groups?date=` | | groups with `conditionText` and `memberCount` |
| GET | `/groups/:id/members?date=` | | `[{ employeeId, name, via }]` |
| POST | `/groups` | `{ group, actorId? }` | write result, 201 |
| POST | `/groups/:id/picks` | `{ include, exclude, remove, effectiveFrom, actorId? }` | write result |
| GET | `/changes?objectType=&objectId=` | | change log for one object, newest first |
| GET | `/changes/:id/effects` | | entries caused by that change |
| POST | `/reconcile/time` | `{ from, to }` | `{ triggers, change, writes }`; writes only up to today |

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
{ "rule": { "ruleKey": "notion_ai_engineering", "name": "Engineers get Notion AI", "policyId": "pol_app_notion_ai",
            "priority": 60, "condition": { "attribute": "department", "operator": "eq", "value": "Engineering" },
            "validFrom": "2026-12-10" } }
```

`201`, with `effect`, `isOverride`, `status` and `validTo` defaulted:

```json
{
  "change": { "objectType": "rule", "objectId": "notion_ai_engineering", "action": "created",
              "after": { "ruleId": "rule_notion_ai_engineering_v1", "version": 1, "status": "active", … }, … },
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
