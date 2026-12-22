# ColdChain Pro — Local Setup Guide (skills/setup-guide-writer/SETUP.md)

> Step-by-step setup from `skills/prd-writer/PRD.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, and `skills/plan-writer/PLAN.md`.
> All commands run inside this repository folder; never commit real `.env` files, secrets or credentials.

## 1. Prerequisites

| Tool                                        | Version / notes                                                                                       |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Node.js                                     | 20.9 or newer (`frontend` `engines.node >= 20.9.0`, `backend` `>= 20`)                                |
| pnpm                                        | Repository uses pnpm with lockfile v9; install/enable a compatible pnpm (`corepack enable` if needed) |
| Docker Desktop / Docker Engine + Compose v2 | Required for the one-command `docker compose up --build` path and local PostgreSQL/Redis containers       |
| PostgreSQL 16                               | Provided by the Docker image `postgres:16-alpine` via `docker compose up -d db redis`                    |
| Redis 7                                     | Provided by the Docker image `redis:7-alpine` via `docker compose up -d db redis` for read-response cache |
| Git                                         | Required to clone/pull the repository                                                                 |

No paid API keys, external SaaS accounts, Kafka/message brokers or MCP servers are required. Redis runs locally via Docker (plus Redis Commander dashboard); the backend also starts without Redis using cache bypass.

## 2. Recommended Development Environment

- Editor: VS Code (or any TypeScript-aware IDE) with ESLint/TypeScript support (use workspace settings; no committed secrets).
- Recommended extensions: TypeScript, Prisma, Docker, Vitest, Tailwind CSS IntelliSense, PostgreSQL client.
- Terminal: use repo root for Compose/scripts; run package commands inside `backend/` and `frontend/`.
- Browser dev tools for frontend/network checks; `curl` or an API client for backend checks.
- Git: do not commit `.env`, `.env.test`, `node_modules`, `dist`, logs or volumes (already ignored).

## 3. Clone and Folder Structure

```bash
git clone <repository-url>
cd cold-chain
```

```text
cold-chain/
├── docker-compose.yml              # postgres + redis + backend + frontend + adminer + redis-commander
├── .env.example                    # Compose overrides (safe placeholders)
├── backend/                        # Express + Prisma + PostgreSQL + Redis API
├── frontend/                       # Next.js (latest) + React 19 operations console
├── rules/                          # agent guardrails (source of truth)
├── skills/                         # writer output docs (PRD.md ...)
├── .commandcode/skills/            # skill sources: <name>/SKILL.md
├── frontend/skill-docs/            # frontend guardrails (01..14 docs, design-system-writer DESIGN + assets, templates)
├── backend/skill-docs/             # backend README + templates
├── scripts/                        # agent adapter sync and helper scripts
└── git-log.md                      # required raw AI agent logs
```

## 4. Environment Variables Setup

Copy examples to local `.env` files (never commit them):

```bash
# repo root (optional Compose overrides)
cp .env.example .env

# backend
cd backend && cp .env.example .env

# frontend
cd frontend && cp .env.example .env
```

### Root `.env` (Compose)

```env
POSTGRES_DB=coldchain
POSTGRES_USER=coldchain
POSTGRES_PASSWORD=coldchain
POSTGRES_PORT=5432
API_PORT=4000
WEB_PORT=3000
ADMINER_PORT=8081
REDIS_PORT=6379
REDIS_UI_PORT=8082
```

`POSTGRES_PORT` overrides the host PostgreSQL port (default 5432); `ADMINER_PORT` overrides the Adminer dashboard port (default 8081); `REDIS_PORT` overrides the host Redis port (default 6379); `REDIS_UI_PORT` overrides the Redis Commander dashboard port (default 8082).

### Backend `.env`

```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public
CORS_ORIGIN=http://localhost:3000
LOG_LEVEL=info
REDIS_URL=redis://localhost:6379
REDIS_CACHE_TTL_SECONDS=60
```

- `DATABASE_URL` must point to the Docker PostgreSQL service (`postgres:16-alpine`): use `postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public` for host-run backend against `docker compose up -d db redis`; Compose injects `postgresql://coldchain:coldchain@db:5432/coldchain?schema=public` internally.
- `REDIS_URL` points to the local Redis service (`redis://localhost:6379` for host-run backend, `redis://redis:6379` inside Compose); `REDIS_CACHE_TTL_SECONDS` defaults to 60 seconds for cached read-only `/api` GET responses. If Redis is unavailable the API still starts and reads bypass the cache.
- Keep database credentials only in ignored `backend/.env` or root `.env` Compose overrides; never commit or send credentials in chat.
- `CORS_ORIGIN` is a comma-separated allowlist; include the frontend origin you use.

### Frontend `.env`

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_APP_ENV=development
```

`frontend/src/config/env.ts` validates these once from `process.env`; do not read env variables directly elsewhere.

## 5. Database Setup and Initial Migration

### Database service: Docker PostgreSQL image (postgres:16-alpine)

From repo root:

```bash
docker compose up -d db redis
```

This starts PostgreSQL 16 from `postgres:16-alpine` on `localhost:5432` and Redis 7 from `redis:7-alpine` on `localhost:6379` (both with healthchecks; Redis uses append-only persistence). Use the `DATABASE_URL` and `REDIS_URL` from `backend/.env` matching these Compose defaults (`coldchain` / `coldchain` / `coldchain`). No managed/external database or Redis connection string is required.

### Apply schema and seed

```bash
cd backend
pnpm install
pnpm prisma:generate
pnpm prisma:migrate        # create/apply migrations locally (dev)
pnpm db:seed               # deterministic, idempotent demo data
```

- In deployment/container startup, use `pnpm prisma:deploy` to apply committed migrations without creating new ones (`docker-entrypoint.sh` runs it).
- `pnpm db:seed` is safe to run repeatedly; it must not duplicate seed rows.
- Seed: 5 trucks, 3 shipments, active allocations from `skills/backend-writer/DATABASE.md`. `TRUCK-001` has exactly 2 free slots for the concurrent last-slot demo.

## 6. Backend Setup and Run

```bash
cd backend
pnpm install
cp .env.example .env     # if not already created
pnpm prisma:generate
pnpm prisma:migrate
pnpm db:seed
pnpm dev                 # http://localhost:4000
```

Useful backend scripts: `pnpm dev`, `pnpm build`, `pnpm start`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm prisma:generate`, `pnpm prisma:migrate`, `pnpm prisma:deploy`, `pnpm db:seed`, `pnpm check` (`pnpm check` does not run `pnpm build`).

Current implementation status: health endpoints (`GET /health`, `GET /api/health`, `GET /health/ready`) and all feature routes/services are implemented. `pnpm prisma:deploy` applies migrations `0001_init`, `0002_emergency_affected_shipments` and `0003_idempotency_scope`; no feature service returns `501 NOT_IMPLEMENTED`.

## 7. Frontend Setup and Run

```bash
cd frontend
pnpm install
cp .env.example .env     # if not already created
pnpm dev                 # http://localhost:3000
```

Useful frontend scripts: `pnpm dev`, `pnpm build`, `pnpm start`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm check` (`pnpm check` does not run `pnpm build`).

The Next.js App Router entries live under `src/app/` (layout, providers and route pages) and render page folders under `src/components/pages/`. The frontend reads `NEXT_PUBLIC_API_URL` through `services/http/http.config.ts`; only `services/http` talks to the network. All operations screens are implemented and wired to real services: Dashboard, Trucks, Bookings, Emergencies, EmergencyDetail, RescuePlans, RescuePlanDetail (with local triage assistant) and AuditLog. Backend read responses are cached in Redis and return `X-Cache` headers while the UI continues to use TanStack Query.

## 8. Full Stack with Docker Compose

From repo root:

```bash
docker compose up --build
```

Services:

- `db`: PostgreSQL 16 with healthcheck and persistent volume `coldchain-postgres`.
- `redis`: Redis 7 (`redis:7-alpine`, append-only persistence, `redis-cli ping` healthcheck) with persistent volume `coldchain-redis` on host port `REDIS_PORT` (default 6379).
- `backend`: builds `./backend` dev target with source bind mount, waits for `db` + `redis` healthy, injects `DATABASE_URL` and `REDIS_URL`, runs `prisma generate`, `prisma migrate deploy` (including migration `0003_idempotency_scope`), and the idempotent seed before `pnpm dev`; exposes `/health/ready` healthcheck (includes `redis: up|down`) and API on container port 4000 mapped to `API_PORT` (default 4000).
- `frontend`: builds `./frontend` dev target with `NEXT_PUBLIC_API_URL` build arg/config and source bind mount, waits for the backend healthcheck, and runs `next dev` on port 3000 mapped to `WEB_PORT` (default 3000). Production Dockerfile stages remain available.
- `adminer`: local database dashboard (`adminer:latest`) mapped to `ADMINER_PORT` (default 8081) for inspecting tables; login System `PostgreSQL`, Server `db`, Username/Password/Database `coldchain` (default compose values).
- `redis-commander`: Redis web dashboard (`rediscommander/redis-commander:latest`) mapped to `REDIS_UI_PORT` (default 8082), auto-connected to `redis:6379`; browse `coldchain:cache:*` keys and TTLs.

Both app services load their ignored `.env` files through Compose `env_file` (`backend/.env`, `frontend/.env`, optional when absent); Compose only overrides container-network values (`DATABASE_URL`, `REDIS_URL`, `CORS_ORIGIN` from `WEB_PORT`) and dev tooling flags.

URLs: console `http://localhost:3000`, API `http://localhost:4000`, health `http://localhost:4000/health`, readiness `http://localhost:4000/health/ready`, Swagger UI `http://localhost:4000/api-docs`, OpenAPI JSON `http://localhost:4000/api-docs.json`, Adminer `http://localhost:8081`, Redis Commander `http://localhost:8082`.

Stop: Ctrl+C or `docker compose down`. To test a fresh install, remove the old containers and volumes (this deletes local DB/Redis data — only do this when intended):

```bash
docker compose down -v
docker compose up --build
```

## 9. AI Agents and MCP Setup

- No MCP servers and no runtime AI agents are configured or required.
- Coding agents read shared rules/skills. Sources live in `rules/`, `.commandcode/skills/<name>/SKILL.md` and `.commandcode/agents/*.md` (each writer skill keeps its output doc under `skills/<name>/`; design guardrail `DESIGN.md` + assets live in `frontend/skill-docs/design-system-writer/`); generated adapters live in `AGENTS.md` + nested `AGENTS.md`, `CLAUDE.md` + `.claude/`, `GEMINI.md` + `.gemini/`, `.agents/skills/`, `.cursor/`, `.codex/`, `.windsurf/` and `.github/` (Copilot instructions, skills and agents).
- After changing rule/skill sources, run from repo root:

```bash
scripts/sync-agent-rules.sh
scripts/sync-agent-rules.sh --check
```

- Never edit generated adapter files by hand.
- Preserve raw agent logs in `git-log.md`.

## 10. External Integrations Setup

None required: no ERP, IoT, GPS, payments, notifications, email, analytics, cloud storage, Kafka/message brokers or paid LLM APIs. See `skills/integrations-writer/INTEGRATIONS.md`. Only local services (browser, API, PostgreSQL, Redis read cache, Adminer and Redis Commander dashboards) are configured here. PostgreSQL uses `postgres:16-alpine` and Redis uses `redis:7-alpine` from `docker-compose.yml`, connected via `DATABASE_URL`/`REDIS_URL` from `backend/.env` (or Compose-injected env).

## 11. Verify Everything Works

1. Build/start with Docker Compose or run backend and frontend locally.
2. Health checks:

```bash
curl http://localhost:4000/health
curl http://localhost:4000/health/ready
```

Expected: `{ "data": { "status": "ok", "service": "rajtech-api" } }` and `{ "data": { "status": "ready", "database": "up", "redis": "up" } }`. Open `http://localhost:4000/api-docs` for Swagger UI, `http://localhost:8081` for Adminer and `http://localhost:8082` for Redis Commander.

3. Open `http://localhost:3000` and confirm the console loads, dashboard requests the backend, and no network errors occur. Confirm booking/emergency create forms send `Idempotency-Key`, rescue plan detail shows the local triage assistant, `/api` responses include `Cache-Control: no-store` with `X-Cache: MISS` then `HIT` on repeat, and Redis Commander at `http://localhost:8082` shows `coldchain:cache:*` keys (a successful mutation increments `coldchain:cache:version`).
4. Database has seed data (counts from `skills/backend-writer/DATABASE.md` — `9. Seed Data`); `pnpm db:seed` can run twice without duplicates. `curl http://localhost:4000/health/ready` should show `redis: "up"`.
5. Run checks (note `pnpm check` does not run `pnpm build`, so run both or the explicit set below):

```bash
cd backend && pnpm typecheck && pnpm format:check && pnpm test && pnpm build
cd frontend && pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build
cd .. && scripts/sync-agent-rules.sh --check
```

6. Integration tests for concurrency/transactions require real PostgreSQL; use a test database in the Docker PostgreSQL container and set `DATABASE_URL` accordingly (never commit `.env.test`).

## 12. Common Setup Issues and Troubleshooting

| Symptom                                     | Cause                                                                              | Fix                                                                                                                                                                                  |
| ------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `docker compose` command not found          | Docker/Compose not installed or not running                                        | Install Docker Desktop/Compose v2 and start Docker                                                                                                                                   |
| Port 3000/4000/5432/8081 in use             | Another process uses port                                                          | Set `WEB_PORT`, `API_PORT`, `POSTGRES_PORT` or `ADMINER_PORT` in root `.env`, or stop conflicting process                                                                            |
| Backend can't connect to database           | Wrong `DATABASE_URL`, Docker PostgreSQL container not ready, or host/port mismatch | Run `docker compose up -d db` and confirm healthy; for host-run backend use `localhost:5432`, inside Compose use injected host `db:5432`; verify credentials/port and run migrations |
| Prisma client errors                        | Client not generated after install/schema change                                   | Run `pnpm prisma:generate`; regenerate after schema edits                                                                                                                            |
| Migration drift or missing tables           | Migrations not applied                                                             | `pnpm prisma:migrate` locally or `pnpm prisma:deploy` in deploy/container; inspect migration state with `pnpm prisma status` (prisma migrate status)                                 |
| Seed duplicates or fails on rerun           | Seed not idempotent or stale DB state                                              | Inspect `src/seed/seed.ts`; prefer rebuilding test DB volume intentionally (`down -v`) over manual deletion                                                                          |
| `501 NOT_IMPLEMENTED` from a feature route | Route scaffold was never wired/completed                                         | All features are implemented; re-check route mounting and rebuild after pulling latest code; do not fake UI success                                                                     |
| Redis unavailable / `redis: "down"` in readiness | Redis container stopped or wrong `REDIS_URL`                               | Run `docker compose up -d redis`; verify `REDIS_URL` (`redis://redis:6379` in Compose, `redis://localhost:6379` locally); API still works with `X-Cache: BYPASS` until Redis reconnects |
| CORS errors in browser                      | Frontend origin missing from `CORS_ORIGIN` or wrong `NEXT_PUBLIC_API_URL`          | Add origin to `backend/.env` `CORS_ORIGIN`, set `NEXT_PUBLIC_API_URL` correctly, rebuild/restart                                                                                     |
| Frontend structure/token rules fail review  | Naming/layer/import violation, `.module.css` file or arbitrary hex utility         | Follow `frontend/skill-docs/05-naming-conventions.md` and `frontend/skill-docs/13-review-checklist.md`, use Tailwind token utilities, fix imports                                    |
| Adapter check fails                         | Generated agent files out of date                                                  | Run `scripts/sync-agent-rules.sh`; never hand-edit generated adapters                                                                                                                |
| Agent/Prisma credential accidentally staged | `.env` committed or force-added                                                    | Remove from staging/commit; rotate exposed credential if needed; ensure `.gitignore` covers env files                                                                                |

Full troubleshooting: `skills/debugging-writer/DEBUGGING.md`.
