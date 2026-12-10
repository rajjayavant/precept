# HR Management: Policy Assignment

Companies write rules (location, department, tenure, employment type, org chart, manual overrides) that assign
policies (time off, pay schedule, apps, trainings and more) to employees. This prototype resolves every
employee's policies for any date, settles conflicts deterministically, explains each decision, previews a
change before it is saved, and keeps a dated assignment history with an audit trail.

- **Name:** _[your name]_
- **Demo video:** _[link]_
- **Development recording:** _[link]_

The brief is in [docs/ASSIGNMENT.md](docs/ASSIGNMENT.md); the API is documented in [docs/API.md](docs/API.md).

## Prerequisites

- [Bun](https://bun.sh) 1.2 or later
- Ports **3000** (web) and **8787** (API) free
- Only for `bun run dev:worker`: Node.js 22 or later (wrangler needs it). No Cloudflare account or login.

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
bun run demo      # walkthrough against the running API (relocation, conflicts, override, preview, write, time)
bun run test      # core, db and api tests
bun run db:reset  # stop first; deletes ./.data, regenerates seed.sql, recreates and seeds the database
```

`bun run demo` saves one change (Sofia moves to California). Run `bun run stop && bun run db:reset` to replay it.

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
  `POST /reconcile/time` is the daily job for changes nobody edits (tenure anniversaries, rules starting).
- **`apps/web`**: Next.js. People (as of any date), an employee page with "Why?" for every policy and a
  history tab, edit and onboarding forms with previews, and rules with a condition builder.

Stored assignments cover history up to today. Any other date is computed by the engine on read.

## Folder map

| Path | What |
|---|---|
| `apps/api/src` | `app.ts` (createApp), `server.ts` (Bun), `worker.ts` (Cloudflare), `routes/`, `services/`, `schemas/`, `lib/` |
| `apps/api/test` | API tests against an in-memory database seeded from `seed.sql` |
| `apps/web/app` | Pages: `employees`, `employees/[id]`, `employees/[id]/edit`, `employees/new`, `rules`, `rules/[ruleKey]`, `rules/new` |
| `apps/web/lib` | Typed API client (`api.ts`) and plain-language formatting |
| `packages/core/src` | Engine, config registries, validation, sample fixtures |
| `packages/db` | Migrations, client, repository, seed generator (`scripts/generate-seed.ts`) |
| `scripts/` | `dev`, `stop`, `demo`, `db-reset` |
| `docs/` | Brief and API reference |

## Cloudflare Workers (optional)

The same app runs on Workers with D1. Everything here is local; `database_id` in `apps/api/wrangler.jsonc`
is a placeholder.

| Command | What |
|---|---|
| `bun run dev:worker` | Load migrations and `seed.sql` into local D1, then `wrangler dev` on port 8788 |
| `bun run db:local:d1` | Only the local D1 load |
| `bun run deploy:api`, `db:remote:migrate`, `db:remote:seed` | For a real deployment: create a D1 database and set its id first |

## Other scripts

| Command | What |
|---|---|
| `bun run db:seed:generate` | Rebuild `packages/db/seed/seed.sql` from the core fixtures (deterministic) |
| `bun run typecheck` | `tsc` in every workspace |
