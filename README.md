![Precept: policies that assign themselves, and explain why.](docs/social-preview.png)

# Precept

**Policies that assign themselves, and explain why.**

- **Live demo:** https://precept-web.rajjayavant.workers.dev/employees
- **Guided tour:** https://precept-web.rajjayavant.workers.dev/employees?tour=intro
- **Demo video:** [a 2-minute walkthrough with captions (Google Drive)](https://drive.google.com/file/d/1FJZ6lQFPqlpfoNk4ppu_bdYtHOpcTeLl/view?usp=sharing)
- **Development recording:** [the whole build, 5 h 8 min (Google Drive)](https://drive.google.com/file/d/17IbeDBa0SnbKsD8gjbP10OFFlCUel_Ho/view?usp=sharing)
- **Author:** Raj Jayavant

Rule-based policy assignment for HR: who gets what, from when, and why. Built for the Foresight engineering
take-home.

Companies write rules (location, department, tenure, employment type, org chart, manual overrides) that assign
policies (time off, pay schedule, apps, trainings and more) to employees. Precept resolves every employee's
policies for any date, settles conflicts deterministically, explains each decision, previews a change before
it is saved, and keeps a dated assignment history with an audit trail.

The brief is in [docs/ASSIGNMENT.md](docs/ASSIGNMENT.md); the API is documented in [docs/API.md](docs/API.md).

## Design

[docs/DESIGN.md](docs/DESIGN.md) is the design document (5 pages):

- **HLD** ([section 3](docs/DESIGN.md#3-high-level-design)): components, and how a change flows through them
  (the write path, read path and daily time path), plus conflict resolution.
- **LLD** ([section 4](docs/DESIGN.md#4-low-level-design)): the database schema (ER diagram, tables, indexes)
  and every API endpoint with method, path, request and response.
- **Architecture diagram:** below, and in the HLD.
- Also: UX for non-engineers, auditability, scaling choices, extension, and tradeoffs.

![Architecture: browser, Next.js web app and Hono API on Cloudflare Workers, services over the pure engine and the repository, D1 or SQLite, and the daily job](docs/architecture.svg)

## Prerequisites

- [Bun](https://bun.sh) 1.2 or later
- Ports **3000** (web) and **8787** (API) free
- Only for `bun run dev:worker` and deploying: Node.js 22 or later (wrangler needs it). Local development needs no Cloudflare account.

## Run

```sh
bun install && bun run dev
```

- Dashboard: http://localhost:3000
- API: http://localhost:8787/health

The API runs on Bun with SQLite at `./.data/hr.sqlite`. On first start it creates the file, applies the
migrations and loads the sample company. "Today" is pinned to **2026-12-10** (`APP_TODAY`) so the demo is
stable; unset it to use the real date.

```sh
bun run stop      # stops both servers and frees ports 3000 and 8787 (or Ctrl-C in the dev terminal)
bun run demo      # walkthrough against the running API (see below)
bun run test      # core, db and api tests
bun run test:e2e  # guided-tour browser tests (starts its own API and web servers)
bun run test:ui   # axe and layout checks for every page (needs `bun run dev`, or starts it)
bun run db:reset  # stop first; deletes ./.data, regenerates seed.sql, recreates and seeds the database
```

`bun run demo` walks through, against the running API:

1. Priya's policies before and after her relocation (past dates use her old record)
2. why the CEO in California gets Exec Vacation, with every rule check
3. Arjun's manual override and the GitHub exclusion
4. a preview of moving Sofia to California, then 5. applying it and the assignment changes it caused
6. adding Tom to the pilot program group, so he gains Notion AI
7. reordering the vacation rules, so the execs switch to Senior Vacation
8. that reorder as the Activity log shows it (sentence, field changes, effects per person)
9. the tenure anniversaries coming up, and 10. the daily update and the setup checklist

It saves steps 5, 6 and 7. Run `bun run stop && bun run db:reset` to replay them.

## Features

- **Resolve any date:** every employee's policies on any date, from dated employee records, rule versions and
  group membership. One-per-employee categories pick a single winner (manual overrides, then priority, then
  the category default); "many" categories stack, with exclusions.
- **Explain:** every policy has a "Why?" with each rule's outcome and each condition check.
- **Preview, then apply:** every change that can move policies (employee edits, onboarding, rules, rule order,
  groups, policies, category defaults) shows who gains, loses or switches what before it is saved.
- **Rules:** a condition builder, drafts, new versions from an effective date, ending a rule, and reordering
  priorities with Move up / Move down. Rule keys are generated, so two rules can share a name.
- **Groups:** members by conditions, by hand (dated include and exclude picks) or both; nested groups with
  cycle checks.
- **Policies and setup:** create and edit policies (settings as labelled rows), turn them on or off, set each
  category's default and whether it is required, and a setup checklist that links to each fix.
- **Activity log:** every change in plain English, filterable by type, person, actor and dates, with a
  field-level before/after and the policy changes it caused, per person.
- **Guided tour:** six steps that teach the ideas behind Precept on real sample data, from a first-visit
  welcome, the Help menu or a link. The tour never saves anything.
- **Daily update:** tenure anniversaries and dated changes are recorded automatically: on start and every 15
  minutes on Bun (when the date changes), and by a nightly cron on Workers. Running it twice does nothing.

## Guided tour

New visitors get a welcome dialog with three ideas (policies, rules, explanations) and an offer to take a
six-step tour, which can be replayed from **Help** in the top bar. A link starts it too:
`/employees?tour=intro`, and `&step=3` starts at step 3.

1. **Find your way:** the navigation, and ⌘K.
2. **What each person gets:** a policy card and how it was given (rule, manual override, default).
3. **Every policy explains why:** the Why panel and the rule that won.
4. **Preview before saving:** a sample edit (moving Carlos to New York) and its preview.
5. **Rules decide who gets what:** first match wins, overrides on top.
6. **Every change is recorded:** the activity log.

The tour never writes. Save, Apply and Activate are disabled while it runs, with the message "Finish or
exit the tour to save." The only request it sends is a preview. Progress is kept in `localStorage` under
`precept.tour.v1`. If someone leaves the tour half way, their next visit offers "Resume tour from step N?".

**Adding or changing a step:**
1. Add an id to `apps/web/lib/tour/targets.ts`.
2. Put `data-tour={TOUR_TARGETS.yourId}` on the element.
3. Edit the step in `apps/web/lib/tour/tours.ts`: target, title, at most two short sentences, and a `route`
   if it needs another page or URL state (`?why=<policyId>`, `?date=`). Use `mobileTarget` when the element
   is hidden on phones.
4. Run `bun run test:e2e`. Its target-lint test visits every step at desktop and phone sizes.

`onTourEvent` in `apps/web/lib/tour/analytics.ts` only logs in development. In production it would send
start, step, exit and finish events to product analytics, to see where people drop off.

## How it works

```
apps/web  ──HTTP──▶  apps/api  ──▶  packages/db  ──▶  SQLite (Bun) / D1 (Workers)
                         │               │
                         └───────────────┴──▶  packages/core (pure engine, no I/O)
```

- **`packages/core`**: the engine. Given employees, groups, policies and rules, it resolves who has which
  policy on a date, explains why, previews changes and plans assignment writes. See its
  [README](packages/core/README.md) for the resolve order.
- **`packages/db`**: the schema (`migrations/`), a `SqlClient` interface with D1 and `bun:sqlite`
  implementations, row mappers, the repository (the only place SQL lives) and the generated `seed/seed.sql`.
- **`apps/api`**: Hono. Routes validate with zod and call a service; services combine the engine and the
  repository. Every write goes through one path, `applyAndReconcile`: validate, apply, recompute affected
  employees, then write the source change, the assignment changes and their change-log entries in one batch.
  The daily update (`services/daily-job.ts`) records changes nobody edits (tenure anniversaries, rules
  starting); runs are tracked in `job_runs`, so it is idempotent.
- **`apps/web`**: Next.js. Employees (as of any date) with "Why?" for every policy and a history tab, edit
  and onboarding forms, rules (builder, versions, reorder), groups, the activity log, and policy settings
  with the setup checklist. Press ⌘K anywhere to search and jump.

Stored assignments cover history up to today. Any other date is computed by the engine on read.

## Folder map

| Path | What |
|---|---|
| `apps/api/src` | `app.ts` (createApp), `server.ts` (Bun), `worker.ts` (Cloudflare), `routes/`, `services/`, `schemas/`, `lib/` |
| `apps/api/test` | API tests against an in-memory database seeded from `seed.sql` |
| `apps/web/app` | Pages: `employees` (`[id]`, `[id]/edit`, `new`), `rules` (`[ruleKey]`, `[ruleKey]/edit`, `new`), `groups` (`[id]`, `new`), `activity` (`[changeId]`), `settings/policies` |
| `apps/web/lib` | Typed API client (`api.ts`) and plain-language formatting |
| `packages/core/src` | Engine, config registries, validation, sample fixtures |
| `packages/db` | Migrations, client, repository, seed generator (`scripts/generate-seed.ts`) |
| `scripts/` | `dev`, `stop`, `demo`, `db-reset` |
| `docs/` | Brief, API reference, branding kit and the social preview image |
| `design/brand` | Brand source images (not served) |

## Cloudflare Workers

The live demo runs entirely on Cloudflare: the API as the `precept-api` Worker with the `precept-db` D1
database (binding `DB`), and the dashboard as the `precept-web` Worker, built by
[OpenNext](https://opennext.js.org/cloudflare). The API's cron trigger runs the daily update at 18:31 UTC.
`APP_TODAY` pins the demo to 2026-12-10, the date the sample data is written around; remove it from
`apps/api/wrangler.jsonc` to follow the real date. Local development never touches these.

| Command | What |
|---|---|
| `bun run deploy:api` | Deploy the API Worker (`apps/api/wrangler.jsonc`) |
| `bun run deploy:web` | Build the dashboard with OpenNext and deploy it (`apps/web/wrangler.jsonc`). The API and site URLs are baked in at build time (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`) |
| `bun run db:remote:migrate` | Apply new migrations to the remote D1 database |
| `bun run db:remote:seed` | Load `seed.sql` into the remote database (only into an empty one) |
| `bun run dev:worker` | Load migrations and `seed.sql` into local D1, then `wrangler dev` on port 8788 |
| `bun run db:local:d1` | Only the local D1 load |

To deploy to another account: `wrangler d1 create <name>`, put its id in `apps/api/wrangler.jsonc`, run the
two `db:remote` scripts and `deploy:api`, then `deploy:web` with `NEXT_PUBLIC_API_URL` and
`NEXT_PUBLIC_SITE_URL` set, and add the dashboard's origin to `WEB_ORIGIN` (CORS) in the API config.

The demo has no sign-in: anyone with the link can view and change its data. To start over, empty the
database and run `db:remote:seed` again.

## Other scripts

| Command | What |
|---|---|
| `bun run db:seed:generate` | Rebuild `packages/db/seed/seed.sql` from the core fixtures (deterministic) |
| `bun run docs:diagrams` | Check that every Mermaid diagram in `docs/DESIGN.md` renders, and export `docs/architecture.svg` |
| `bun run docs:pdf` | Also print `docs/DESIGN.md` to A4 (`docs/.build/DESIGN.pdf`) to check the 5-page limit |
| `bun run brand:assets` | Rebuild the icons, the social card background and `docs/social-preview.png` from `design/brand/source` |
| `bun run typecheck` | `tsc` in every workspace |
