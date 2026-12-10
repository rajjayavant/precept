# @hr/core: policy assignment engine

This package is pure TypeScript with no I/O. It never reads the clock: every date is passed in as `'YYYY-MM-DD'`. Date ranges are half-open, `[validFrom, validTo)`. The same inputs always give byte-identical output, whatever order they arrive in. The API and UI call the functions exported from `src/index.ts`. The sample company comes from `@hr/core/fixtures`.

## Module map

| Path | Job |
|---|---|
| `types/` | `domain.ts` (stored objects), `condition.ts` (rule conditions), `engine.ts` (results, changes, plans) |
| `config/attributes.ts` | `ATTRIBUTES` that rules can test: record fields plus computed `tenureYears`, `tenureDays`, `isManager`, `directReportCount`. Also `custom.<key>` lookups and `LEVELS` |
| `config/operators.ts` | `OPERATORS`: the types each one supports, `evaluate`, and `describe` ("Tenure (years) is at least 2") |
| `config/categories.ts` | `STANDARD_CATEGORIES`, the starter list of `one`/`many` categories |
| `lib/` | Date maths, deterministic sorting, cycle detection |
| `engine/records.ts` | Find the employee, group, pick or policy record valid on a date; "employed on date" |
| `engine/facts.ts` | `buildFacts`: an employee's record plus every attribute value on a date |
| `engine/conditions.ts` | `evaluateCondition`: matched, plus one readable `CheckResult` per leaf |
| `engine/groups.ts` | The evaluation scope, which caches facts and memberships for one (dataset, date) pair. Also group membership and `groupMembersOn` |
| `engine/decide.ts` | Conflict resolution: rule index per category, `decideOne`, `decideMany` |
| `engine/summary.ts` | The one-sentence "why" for each decision |
| `engine/resolve.ts`, `explain.ts` | `resolve` / `resolveAll`, and `explain` for one policy whether given or not |
| `engine/changes.ts` | `applyChange`: the dataset after a change, as a new object |
| `engine/impact.ts` | `impactedEmployees`: who a change could affect (a superset when unsure) |
| `engine/preview.ts` | `preview`: per-employee diff before vs after a change. Writes nothing |
| `engine/assignments.ts` | `planAssignmentWrites`: stored assignments vs resolved results, as close/open writes |
| `engine/triggers.ts`, `tenure.ts` | `findTimeTriggers`: dates when results change with no edit |
| `validation/` | `validateRule`, `validateGroup`, and the shared condition checks |
| `fixtures/` | The sample company: 13 people, 34 policies, 30 rule versions, 3 groups |

## How resolve decides (one employee, one date)

1. **Employed?** The employee needs a record valid on the date, the date must be on or after `joinDate` and before `exitDate`, and the status must not be `terminated`. Otherwise the result is `employed: false` with empty lists.
2. **Facts.** The record's fields plus computed attributes as of that date.
3. **Groups.** A person is a member if they match the condition **or** have an `include` pick, **and** have no `exclude` pick. Groups whose `inGroup` references form a loop never match by condition. Hand-picks still apply to them.
4. **Rules.** Only rules that are active, in effect on the date, and point at an active policy are evaluated. Each `ruleKey` uses only the version in effect that day, so past dates are explained with the version that applied then.
5. **`one` categories.** The first match wins, in this order: a matching **override** (lowest priority number first), a matching **normal rule**, the category **default**, then nothing. If nothing applies and the category is `required`, it is listed in `emptyCategories`.
6. **`many` categories.** Each policy is decided on its own. The strongest matching tier decides: override exclude, then override include, then normal exclude, then normal include.
7. **Ties.** Within a tier, a lower priority number wins, then `ruleId` breaks any remaining tie. Validation prevents equal priorities on overlapping dates, but the tie-break keeps output stable anyway.
8. **Explain.** Every rule gets a `RuleCheck` with an outcome: `won`, `outranked`, `blocked`, `blocking`, `no_match` or `not_in_effect`. Each policy gets one summary sentence.

## Changes

Call validation first. Then `preview(data, change)` shows the effect, `applyChange` produces the new dataset, and `planAssignmentWrites` produces the writes for reconcile. `preview` treats a draft rule as active so admins can see its effect before activating it. `findTimeTriggers` finds the dates (tenure anniversaries, rule start and end dates, joins, exits, dated records) on which reconcile must run even though nobody edited anything.

## Extending

- **New attribute:** add one entry to `ATTRIBUTES`. Nothing else hard-codes attribute names.
- **New operator:** add it to the `Operator` type and to `OPERATORS`.
- **New category:** add a row to the dataset. The engine only reads `limit`, `required`, `defaultPolicyId` and `sortOrder`.

## Known limits

- `employee_updated` cannot be back-dated before a later record that already exists.
- `planAssignmentWrites` only compares assignments open on `effectiveFrom`. Assignments dated in the future are left alone.
- `neq` and `notIn` pass when the value is empty: an employee with no work state is "not in CA".
