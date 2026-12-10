# HR Management: Policy Assignment

The take-home brief is in [docs/ASSIGNMENT.md](docs/ASSIGNMENT.md).

> **Status:** this is the scaffold only. It has no policy assignment logic yet.

## Stack

| Path | What |
|---|---|
| `apps/api` | Hono API on Cloudflare Workers (run locally by `wrangler dev`), with D1 bound as `DB` |
| `apps/web` | Next.js (App Router) UI |
| `packages/core` | Pure TypeScript domain logic. Never import Cloudflare or Next.js here |
| `packages/db` | D1 SQL migrations (`migrations/`) and sample data (`seed.sql`) |
| `scripts/` | `dev` and `stop` orchestration |

This is a Bun workspaces monorepo. D1 runs **locally only**. The `database_id` in
`apps/api/wrangler.jsonc` is a placeholder, and the project never creates a remote resource.

## Prerequisites

- [Bun](https://bun.sh) ≥ 1.2
- Node.js ≥ 22.12 (wrangler needs it)
- Ports **3000** (web) and **3001** (api) must be free

## Run

```sh
bun install
bun run dev
```

`bun run dev` applies the local D1 migrations, seeds the sample data (this is idempotent), then
starts both servers and prints their output with an `[api]` or `[web]` prefix. When both are
ready you'll see:

- Web: http://localhost:3000. It lists the employees it fetches from the API.
- API: http://localhost:3001/health and http://localhost:3001/employees

The web app reads the API URL from `NEXT_PUBLIC_API_URL`, which is set in `apps/web/.env.development`.
To override it, put a value in `apps/web/.env.local`.

## Stop

Press **Ctrl-C** in the terminal that's running `bun run dev`, or run this from any terminal:

```sh
bun run stop
```

`stop` kills both process trees and checks that ports 3000 and 3001 are free. It also cleans up
leftovers from a crashed run. It only kills processes that were started from this repo. If
something unrelated holds a port, `stop` reports it and leaves it running.

## Test

```sh
bun test
```

## Other scripts

| Command | What |
|---|---|
| `bun run db:migrate` | Apply D1 migrations to the local database |
| `bun run db:seed` | Re-run `packages/db/seed.sql` on the local database |
| `bun run typecheck` | Run `tsc` in every workspace |

To reset the local database, delete `apps/api/.wrangler/` and run `bun run dev` again.

## API

| Method | Path | Response |
|---|---|---|
| GET | `/health` | `{ "ok": true }` |
| GET | `/employees` | `{ "employees": Employee[] }` |
