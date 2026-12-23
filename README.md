# ColdChain Pro — RajTech Cold-Chain Cargo Capacity & Emergency Re-allocation Platform

## Quick start — single command after `git pull`

After `git pull`, run this single Docker build & run command from the repository root to build and start the entire application (PostgreSQL 16 with Prisma migrations and deterministic seed data, Redis Stack with RedisInsight for server-side read-response caching, the Express API, the Next.js operations console, pgAdmin for PostgreSQL, and MailHog for local booking-confirmation and rescue-dispatch emails):

```bash
docker compose up --build
```

The operations console opens at `http://localhost:3000`; the API is at `http://localhost:4000` with health at `http://localhost:4000/health`, readiness at `http://localhost:4000/health/ready` and Swagger UI at `http://localhost:4000/api-docs`. pgAdmin is at `http://localhost:5050`, RedisInsight is at `http://localhost:8001`, and the MailHog inbox is at `http://localhost:8025` (SMTP `http://localhost:1025`).

## AI coding agents used

- **Command Code** — the AI coding agent used to build this project (original agent logs: [`git-log.md`](./git-log.md)). The repository also ships the same rules, skills and project subagents as generated adapters for Claude Code, Cursor, OpenAI Codex, Windsurf, Gemini CLI and GitHub Copilot — see [Agent rules, skills and subagents](#agent-rules-skills-and-subagents).

## App folder READMEs

Detailed guides with folder structure trees and implementation flows:

- [Frontend README](./frontend/README.md) — Next.js operations console structure, v1 route map, truck slots/telemetry, rescue approve/execute flow and Load Tests.
- [Backend README](./backend/README.md) — Express/Prisma API structure, v1 route surface, telemetry, derived slots, two-step rescue transactions and simulations.

Open the operations console at `http://localhost:3000`. The API is at `http://localhost:4000` with health at `http://localhost:4000/health` and interactive API documentation (Swagger UI) at `http://localhost:4000/api-docs` (OpenAPI JSON at `http://localhost:4000/api-docs.json`).

> The backend feature APIs are implemented and covered by unit and real PostgreSQL integration/stress tests on both the legacy `/api` compatibility surface and the additive PRD v1 `/api/v1` surface: trucks CRUD with derived capacity, `version` optimistic concurrency and hub references; derived truck slot projection; atomic bookings with durable idempotency, `spoilageDeadline` alias, rollback audits and cancel guard; emergency/disruption creation (`COOLING_FAILURE`, `TEMPERATURE_BREACH`, `BREAKDOWN`, `DELAY`) with scoped durable idempotency; telemetry ingestion with deterministic breach/severity and open-breach reuse; deterministic rescue planning with a local AI-assisted triage summary; two-step rescue approve (`APPROVED`/reserved) and execute (`DISPATCHED`/one email) plus pending-only reject with legacy one-step approval preserved; bounded Flash Surge and Retry Storm simulations; global search, audit log and dashboard overview. Read-only GET responses on both surfaces are cached in Redis with a default 60-second TTL (`X-Cache: HIT/MISS/BYPASS`) and invalidated centrally on successful mutations; `Cache-Control: no-store` is kept on API responses so browsers do not hold a local copy. The frontend is wired to the real API for every operations screen: landing page, dashboard overview with Recharts temperature chart, trucks, truck detail with derived slots and telemetry form, bookings, booking detail, emergencies/disruptions (including `BREAKDOWN`/`DELAY`), emergency detail with rescue-plan generation, rescue operations list, rescue plan detail with approve/execute/reject and triage assistant, Load Tests (Flash Surge + Retry Storm), and audit log — including create/edit/delete flows guarded by a shared confirmation dialog, truck and booking detail pages linked from list rows, a confirmation modal for booking cancellation, and a global search command palette (`Ctrl+K` / `Cmd+K`) backed by `GET /api/search`, inside a collapsible sidebar shell. The seed populates every table (including 4 hubs and 1 telemetry reading) so the dashboard and all routes show live data immediately after `docker compose up --build`.

## Run the stack

Once the images are built (`cold-chain-backend`, `cold-chain-frontend`, `postgres:16-alpine`, `redis/redis-stack:latest`, `dpage/pgadmin4:latest`, `mailhog/mailhog:latest`), start the backend, frontend, database, Redis Stack, MailHog and dashboards with Compose from the repository root:

```bash
docker compose up
```

To run in the background instead, use:

```bash
docker compose up -d
```

Then check the containers and open the app:

```bash
docker compose ps
```

- Operations console (frontend): `http://localhost:3000`
- Backend API: `http://localhost:4000`
- Health check: `http://localhost:4000/health`
- Readiness (PostgreSQL + Redis status): `http://localhost:4000/health/ready`
- Swagger UI: `http://localhost:4000/api-docs`
- PostgreSQL dashboard (pgAdmin): `http://localhost:5050`
- Redis dashboard (RedisInsight): `http://localhost:8001`
- MailHog inbox (local email): `http://localhost:8025` (SMTP `localhost:1025`)

| Service              | URL                                  | Purpose                                                         |
| -------------------- | ------------------------------------ | --------------------------------------------------------------- |
| Frontend             | `http://localhost:3000`              | Operations console                                              |
| Backend API          | `http://localhost:4000`              | REST API with Redis read-response caching                       |
| Health check         | `http://localhost:4000/health`       | API liveness                                                    |
| Readiness            | `http://localhost:4000/health/ready` | PostgreSQL readiness + Redis cache status                       |
| Swagger UI           | `http://localhost:4000/api-docs`     | Interactive API documentation                                   |
| PostgreSQL dashboard | `http://localhost:5050`              | pgAdmin — inspect tables and verify seeded data                 |
| Redis dashboard      | `http://localhost:8001`              | RedisInsight — inspect cache keys and TTLs                      |
| Redis                | `localhost:6379`                     | Redis Stack cache (`appendonly` persistence)                    |
| MailHog UI           | `http://localhost:8025`              | Local inbox for booking-confirmation and rescue-dispatch emails |
| MailHog SMTP         | `localhost:1025`                     | SMTP endpoint used by the backend                               |

pgAdmin login: open `http://localhost:5050` and sign in with Email `admin@example.com`, Password `admin` (override with `PGADMIN_EMAIL` / `PGADMIN_PASSWORD` in root `.env`). Then register the database with **Add New Server** (or use the Query Tool's **Let's connect to the server** form) with the Compose service values:

| pgAdmin field        | Value                                                        |
| -------------------- | ------------------------------------------------------------ |
| Server Name          | any label, e.g. `ColdChain DB`                               |
| Host name/address    | `db` (Compose service name — not `localhost` or `coldchain`) |
| Port                 | `5432`                                                       |
| Maintenance database | `coldchain`                                                  |
| Username             | `coldchain`                                                  |
| Password             | `coldchain`                                                  |
| SSL mode             | `prefer` (default)                                           |

The host must be `db`, because pgAdmin itself runs in Docker on the same Compose network as PostgreSQL. Using `coldchain` as the host fails with `failed to resolve host 'coldchain': [Errno -2] Name does not resolve`. Use host `localhost` and `POSTGRES_PORT` only from tools on your host machine (for example `psql -h localhost -p 5432 -U coldchain -d coldchain`). If you overrode `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` or `POSTGRES_PORT` in root `.env`, use those values instead. After connecting, inspect tables such as `Hub` (4 seeded rows), `Truck` (5), `Shipment` (3), `Booking` (2), `BookingAllocation` (2 active), `Emergency` (2), `TelemetryReading` (1), `RescuePlan` (1 pending, revision 1), `RescueAllocation` (1 proposed), `AuditLog` (13) and `IdempotencyRecord` (1) to confirm the database was seeded. Migration `0004_v1_prd_alignment` runs automatically on startup.

RedisInsight opens at `http://localhost:8001`; connect it to host `redis`, port `6379` (no password) to browse keys such as `coldchain:cache:version` and cached `/api` or `/api/v1` GET responses (`X-Cache: HIT/MISS/BYPASS`). Trigger a read endpoint twice, then mutate data to see the cache version increment and entries disappear on TTL/invalidation.

MailHog captures local email on SMTP port `1025` and shows it at `http://localhost:8025`. Creating a new booking with `POST /api/bookings` or `POST /api/v1/bookings` sends a confirmation email to `BOOKING_CONFIRMATION_TO` (default `ops@coldchain.local`) from `MAIL_FROM` (default `no-reply@coldchain.local`); idempotent replays do not resend, and SMTP failures are logged as warnings without failing the booking. Executing an approved complete rescue plan with `POST /api/v1/rescue-plans/:rescuePlanId/execute` sends a dispatch email to `RESCUE_DISPATCH_TO` (default `ops@coldchain.local`); v1 approve sends no email, and the legacy one-step `POST /api/rescue-plans/:rescuePlanId/approve` sends one after its `DISPATCHED` transition. Failed, rejected, duplicate or concurrent-losing requests do not resend, and SMTP failures never fail the decision.

You can also verify data from the terminal:

```bash
docker compose exec db psql -U coldchain -d coldchain -c "\dt"
docker compose exec db psql -U coldchain -d coldchain -c 'SELECT * FROM "Truck";'
docker compose exec redis redis-cli KEYS 'coldchain:cache:*'
```

Useful commands:

```bash
docker compose logs -f      # follow logs for all services
docker compose down         # stop containers, keep database and Redis volumes
docker compose down -v      # stop containers and remove database and Redis volumes
```

### Live reload in Docker

Both app containers run in dev mode with their folders bind-mounted into `/app`, so source edits hot-reload automatically without rebuilding:

- `frontend` runs `next dev` with `./frontend` mounted — edits to `frontend/src` and `frontend/public` refresh in the browser.
- `backend` runs `tsx watch src/server.ts` with `./backend` mounted — edits under `backend/src` restart the API. On startup it applies Prisma migrations and runs the idempotent seed before watching.

After changing `package.json` in either app, rebuild that container so its `node_modules` volume picks up the new dependencies:

```bash
docker compose up --build frontend backend
```

After changing `backend/prisma/schema.prisma`, regenerate the client by rebuilding the backend container. Both Dockerfiles still contain `build` and `runtime` stages for production images (for example `docker build --target runtime ./frontend` and `docker build --target runtime ./backend`).

## What this project is

A B2B cold-chain logistics operations platform that allocates individual pallet slots across refrigerated trucks and coordinates emergency cargo rescue when a truck breaks down or its cooling becomes unsafe.

Core goals from `skills/prd-writer/PRD.md`:

- Prevent capacity overselling under concurrent booking requests.
- Make multi-truck shipment booking atomic (all pallets or none).
- Replay duplicate booking/emergency/telemetry requests by `Idempotency-Key` (scoped `BOOKING`/`EMERGENCY`/`TELEMETRY`, records expire after 24 hours); reject key reuse with a different payload.
- Keep truck/shipment capacity and hub links accurate with optimistic `Truck.version` (`409 TRUCK_VERSION_CONFLICT`) and a derived slot map from active allocations.
- Detect telemetry temperature breaches deterministically and reuse or create a single open `TEMPERATURE_BREACH` disruption.
- Find temperature-compatible rescue trucks with deterministic eligibility and scoring, assisted by a local offline triage summary that cannot override deterministic guarantees.
- Prevent concurrent dispatcher approvals/executions from creating duplicate dispatches; v1 uses separate approve (reserve) and execute (dispatch + one email) steps with `RescuePlan.revision`.
- Run bounded Flash Surge and Retry Storm simulations proving no oversell and idempotency safety.
- Expose an operations console and an append-only audit trail.
- Start everything with one Docker Compose command.

Out of scope: authentication, signup, login, JWT, RBAC, payments, external notification providers (email/SMS/push beyond the local MailHog booking-confirmation and rescue-dispatch emails), real IoT/ERP, live GPS, paid AI APIs, Kafka/message brokers, microservices and queues.

## Tech stack

| Layer    | Choice                                                                                                                                                |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | Next.js 16.5.2 (latest, App Router) + React 19 + TypeScript, TanStack Query, Zustand (shared UI state), Tailwind CSS v4 with design tokens            |
| Backend  | Express 5 + TypeScript, Zod, Prisma 6, Redis client (`redis` v6), Winston, tsup                                                                       |
| Database | PostgreSQL 16                                                                                                                                         |
| Cache    | Redis Stack (`redis/redis-stack:latest`, append-only persistence) for read-only `/api` and `/api/v1` response caching with RedisInsight web dashboard |
| Mail     | MailHog (`mailhog/mailhog:latest`, SMTP 1025, UI 8025) for best-effort local booking-confirmation and rescue-dispatch emails                          |
| Tests    | Vitest, Supertest (backend), Testing Library (frontend)                                                                                               |
| Runtime  | Docker Compose from the repo root                                                                                                                     |

### Deliberate architecture decisions

- **API surface (implemented):** canonical PRD v1 contract under `/api/v1` (trucks + slots, telemetry, bookings, disruptions + rescue plans, two-step approve/execute/reject, audit alias, simulations) plus the legacy `/api` compatibility surface (shared handlers for trucks/bookings/audit; adapters for legacy `version`/`emergencyId` and one-step rescue approval). `Truck.version` and `RescuePlan.revision` provide optimistic concurrency; `TruckSlot` is a derived read projection and never persisted.
- **Locking (implemented):** PostgreSQL transactions with sorted `SELECT ... FOR UPDATE` row locks (`backend/src/shared/locks.ts`), stale-version/revision conditional updates, partial unique active-booking/active-plan indexes and bounded retries for known transient conflicts (`backend/src/shared/retry.ts`). Telemetry and rescue decisions lock the emergency/truck rows consistently; conflict audits are written best-effort outside rolled-back transactions.
- **Caching (Redis):** read-only GET responses on `/api` and `/api/v1` use a cache-aside layer in `backend/src/shared/cache.ts` backed by Redis (`REDIS_URL`, default TTL 60 seconds via `REDIS_CACHE_TTL_SECONDS`). Cache keys are versioned (`coldchain:cache:v<version>:http:<path>`); every successful mutation increments `coldchain:cache:version` so stale reads are immediately invalidated. Responses expose `X-Cache: HIT | MISS | BYPASS` and still send `Cache-Control: no-store` so browsers do not keep a local copy. If Redis is unreachable, reads bypass the cache and fall back to PostgreSQL. Authoritative capacity, idempotency, telemetry and rescue-decision state is never read from cache — it is always computed inside PostgreSQL locking transactions. Inspect and manage keys via RedisInsight at `http://localhost:8001`.
- **Queueing (not needed for this scope):** core workflows are synchronous and transactional; the only external side effects are the best-effort local MailHog booking-confirmation and rescue-dispatch emails, which are never retried and never block a booking, execute or legacy approval commit. BullMQ/Kafka/message brokers remain out of scope; a durable outbox/queue would only be added with real external side effects.
- **AI-assisted triage boundary (implemented locally):** the deterministic `heuristic-v1` planner remains authoritative for eligibility, capacity, weights, ordering and completeness. `rescue.triage.ts` provides an offline `local-heuristic · local-triage-v1` assistant summary/recommendations that cannot override those checks; no paid AI API or external LLM is called. Bounded Flash Surge/Retry Storm simulations exercise the real booking/idempotency services against isolated synthetic trucks and report PostgreSQL-derived outcomes.

## Folder structure

```text
cold-chain/
├── docker-compose.yml       # postgres + redis-stack + backend + frontend + pgadmin + mailhog
├── .env.example             # root Compose overrides (safe placeholders)
├── AGENTS.md                # generated cross-agent rules (+ frontend/AGENTS.md, backend/AGENTS.md)
├── CLAUDE.md, GEMINI.md     # generated root rules for Claude Code and Gemini CLI (+ nested copies)
├── rules/                   # shared + scoped guardrails (single source of truth)
├── skills/                  # writer output docs (PRD.md, ...) + skills/README.md (skill sources, docs and subagents)
├── .commandcode/            # canonical agent setup: skills/<name>/SKILL.md + agents/<name>.md
├── .agents/skills/          # generated cross-agent skills (Codex, Gemini, other SKILL.md tools)
├── .claude/                 # generated Claude Code adapters: skills/, agents/
├── .cursor/                 # generated Cursor adapters: rules/*.mdc, skills/, agents/
├── .codex/                  # generated Codex adapters: config.toml, agents/*.toml
├── .gemini/                 # generated Gemini CLI adapters: skills/, agents/
├── .windsurf/               # generated Windsurf adapters: rules/, skills/, workflows/
├── .github/                 # workflows/ + generated Copilot adapters: copilot-instructions.md,
│                            # instructions/, skills/, agents/
├── scripts/                 # sync-agent-rules.mjs + sync-agent-rules.sh (regenerate all adapters), update-git-log.sh
├── rajtech-assignments/     # original assignment brief, API spec, plan, PRD and design style guide
├── git-log.md               # required original AI agent logs
├── frontend/
│   ├── skill-docs/          # Next.js/frontend guardrails (01..14 docs, design-system-writer DESIGN + assets, templates)
│   ├── src/                 # Next.js App Router (app/), styles/tokens, components, services, config, test
│   ├── next.config.ts, vitest.config.ts
│   ├── README.md            # frontend folder guide, tree and v1 console UI flows
│   └── Dockerfile
├── backend/
│   ├── prisma/              # schema.prisma + migrations
│   ├── skill-docs/          # backend README + templates (router, controller, validation, service, model, types, test, checklist)
│   ├── src/                 # bootstrap, shared, docs, features/*, seed
│   ├── tests/               # unit + integration
│   ├── Dockerfile, docker-entrypoint.sh
│   └── README.md            # backend folder guide, tree, emergency/approval transaction flows
```

## Agent rules, skills and subagents

Agents used to build this project: **Command Code**.

All coding agents read one shared source of truth and generated adapters:

- `rules/` — shared and scoped guardrails.
- `.commandcode/skills/<name>/SKILL.md` — all skills (writer + feature).
- `.commandcode/agents/<name>.md` — project subagents: `code-reviewer`, `frontend-developer`, `backend-developer`, `tester`, `debugger`, `docs-writer` and `skills-maintainer`.

[`skills/README.md`](./skills/README.md) maps every skill source to its output doc and lists which rules each subagent follows. `scripts/sync-agent-rules.mjs` (wrapped by `scripts/sync-agent-rules.sh`) regenerates every adapter below so the same skills and subagents work in each coding agent folder:

| Tool           | Rules / instructions                                                                                         | Skills                                                   | Subagents                        |
| -------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- | -------------------------------- |
| Command Code   | `AGENTS.md`, nested `AGENTS.md`                                                                              | `.commandcode/skills/<name>/SKILL.md`                    | `.commandcode/agents/<name>.md`  |
| Claude Code    | `CLAUDE.md`, `frontend/CLAUDE.md`, `backend/CLAUDE.md`                                                       | `.claude/skills/<name>/SKILL.md`                         | `.claude/agents/<name>.md`       |
| Cursor         | `AGENTS.md`, nested `AGENTS.md`; `.cursor/rules/*.mdc`                                                       | `.cursor/skills/<name>/SKILL.md`                         | `.cursor/agents/<name>.md`       |
| OpenAI Codex   | `AGENTS.md`, nested `AGENTS.md`; `.codex/config.toml`                                                        | `.agents/skills/<name>/SKILL.md`                         | `.codex/agents/<name>.toml`      |
| Windsurf       | `AGENTS.md`; `.windsurf/rules/*.md`                                                                          | `.windsurf/skills/<name>/SKILL.md`                       | `.windsurf/workflows/<name>.md`  |
| Gemini CLI     | `GEMINI.md`, `frontend/GEMINI.md`, `backend/GEMINI.md`                                                       | `.gemini/skills/<name>/SKILL.md` (and `.agents/skills/`) | `.gemini/agents/<name>.md`       |
| GitHub Copilot | `.github/copilot-instructions.md`; `.github/instructions/*.instructions.md`; `AGENTS.md`, nested `AGENTS.md` | `.github/skills/<name>/SKILL.md`                         | `.github/agents/<name>.agent.md` |

`AGENTS.md` (root + nested) and `.agents/skills/` are the cross-agent standard copies read by Codex, Cursor, Windsurf, GitHub Copilot and other AGENTS.md-compatible tools.

Edit only `rules/`, `.commandcode/skills/<name>/SKILL.md` or `.commandcode/agents/<name>.md` (and each writer skill's output doc under `skills/<name>/`; design `DESIGN.md` + assets live in `frontend/skill-docs/design-system-writer/`), then run:

```bash
node scripts/sync-agent-rules.mjs
node scripts/sync-agent-rules.mjs --check
```

`scripts/sync-agent-rules.sh` is a thin shell wrapper around the same script. Never hand-edit generated adapters (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.claude/`, `.cursor/`, `.codex/`, `.gemini/`, `.windsurf/` or `.github/` Copilot files).

## Local development (without Docker)

Prerequisites: Node 20.9+, a pnpm version compatible with lockfile v9, and Docker Desktop (PostgreSQL 16, Redis Stack and MailHog run from `postgres:16-alpine`, `redis/redis-stack:latest` and `mailhog/mailhog:latest` via `docker compose up -d db redis mailhog`).

Start the Docker PostgreSQL, Redis Stack and MailHog services first:

```bash
docker compose up -d db redis mailhog
```

Backend:

```bash
cd backend
cp .env.example .env
pnpm install
pnpm prisma:generate
pnpm prisma:migrate
pnpm db:seed
pnpm dev
```

Frontend:

```bash
cd frontend
cp .env.example .env
pnpm install
pnpm dev
```

Checks:

`pnpm check` runs `typecheck`, `lint`, `format:check` and `test` in frontend, and `typecheck`, `format:check` and `test` in backend; it does not run `pnpm build`, so run the explicit sets (and review `frontend/skill-docs/13-review-checklist.md` for frontend structure/token rules):

```bash
cd backend && pnpm typecheck && pnpm format:check && pnpm test && pnpm build
cd frontend && pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

## Environment variables

Root `.env.example` can override Compose defaults (`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `API_PORT`, `WEB_PORT`, `PGADMIN_EMAIL`, `PGADMIN_PASSWORD`, `PGADMIN_PORT`, `REDIS_PORT`, `REDIS_UI_PORT`, `MAILHOG_SMTP_PORT`, `MAILHOG_UI_PORT`).

Backend (`backend/.env.example`): `NODE_ENV`, `PORT`, `DATABASE_URL`, `CORS_ORIGIN`, `LOG_LEVEL`, `REDIS_URL`, `REDIS_CACHE_TTL_SECONDS`, `MAIL_ENABLED`, `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`, `BOOKING_CONFIRMATION_TO`, `RESCUE_DISPATCH_TO`. PostgreSQL is the local Docker Compose `db` service using image `postgres:16-alpine`; Redis is the `redis` service using `redis/redis-stack:latest`; MailHog is the `mailhog` service (`mailhog:1025` inside Compose, `localhost:1025` for host-run development). Host-run backend connects with `DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public`, `REDIS_URL=redis://localhost:6379`, `SMTP_HOST=localhost` and `SMTP_PORT=1025`, while Compose loads `backend/.env` and `frontend/.env` via `env_file` (optional when the files are absent) and overrides only the container-network values (`db:5432`, `redis:6379`, `mailhog:1025`, CORS origin from `WEB_PORT`).

Frontend (`frontend/.env.example`): `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_ENV`.

Never commit a real `.env` file.

## API summary

Canonical v1 base path `/api/v1`; legacy `/api` remains a compatibility surface. JSON envelopes `{ data, meta? }` and `{ error: { code, message, details } }`. Full contract: `skills/api-spec-writer/API.md`; merged PRD route list and database-model mapping: `skills/prd-writer/PRD.md` §8. Interactive Swagger UI: `GET /api-docs`; OpenAPI JSON: `GET /api-docs.json` (documents both surfaces).

V1 surface (`/api/v1`):

- `GET/POST /api/v1/trucks`, `GET/PATCH/DELETE /api/v1/trucks/:truckId` (`version`, hubs, `temperatureBounds`, optional `expectedVersion` → `409 TRUCK_VERSION_CONFLICT`)
- `GET /api/v1/trucks/:truckId/slots` — derived `AVAILABLE`/`OCCUPIED`/`RESERVED` slot map
- `POST /api/v1/trucks/:truckId/telemetry` — requires `Idempotency-Key` (`TELEMETRY` scope); deterministic breach/severity, reading + open-breach reuse/create
- `POST/GET /api/v1/bookings` (`POST` requires `Idempotency-Key`, accepts `spoilageDeadline` alias, sends MailHog confirmation email for new `CONFIRMED` bookings), `GET/PATCH /api/v1/bookings/:bookingId`, `POST /api/v1/bookings/:bookingId/cancel` (blocked while rescue allocations are active)
- `POST/GET /api/v1/disruptions` (`POST` requires `Idempotency-Key`, types `COOLING_FAILURE`, `TEMPERATURE_BREACH`, `BREAKDOWN`, `DELAY`), `GET/PATCH/DELETE /api/v1/disruptions/:disruptionId`
- `POST /api/v1/disruptions/:disruptionId/rescue-plans/generate` (deterministic plan + local triage assistant, `revision`/`disruptionId`), `GET /api/v1/disruptions/:disruptionId/rescue-plans`
- `GET/DELETE /api/v1/rescue-plans/:rescuePlanId`, `POST /api/v1/rescue-plans/:rescuePlanId/approve` (`expectedRevision` → `APPROVED`, allocations `RESERVED`, no email), `POST /api/v1/rescue-plans/:rescuePlanId/execute` (`expectedRevision` → `DISPATCHED`, one MailHog dispatch email), `POST /api/v1/rescue-plans/:rescuePlanId/reject`
- `GET /api/v1/audit-logs`
- `POST /api/v1/simulations/flash-surge`, `POST /api/v1/simulations/retry-storm` — bounded concurrency verification scenarios

Legacy compatibility surface (`/api`):

- `GET/health`, `GET /api/health`, `GET /health/ready`
- `GET/POST /api/trucks`, `GET/PATCH/DELETE /api/trucks/:truckId`
- `POST/GET /api/bookings`, `GET/PATCH /api/bookings/:bookingId`, `POST /api/bookings/:bookingId/cancel`
- `POST/GET /api/emergencies`, `GET/PATCH/DELETE /api/emergencies/:emergencyId`
- `POST /api/emergencies/:emergencyId/plan`, `GET /api/emergencies/:emergencyId/plans`
- `GET/DELETE /api/rescue-plans/:rescuePlanId`, `POST /api/rescue-plans/:rescuePlanId/approve` (one-step approve+dispatch with dispatch email), `POST /api/rescue-plans/:rescuePlanId/reject` (`version`/`emergencyId` DTOs via adapters)
- `GET /api/search?q=<term>` — grouped global search across trucks, bookings, emergencies, rescue plans and locations
- `GET /api/audit-logs`
- `GET /api/dashboard/overview`

## Seed data

`backend/src/seed/seed.ts` is deterministic and idempotent and populates every table:

- Hubs: `HUB-DAC` (Dhaka, Dhaka Division), `HUB-CGP` (Chattogram, Chattogram Division), `HUB-ZYL` (Sylhet, Sylhet Division), `HUB-KHL` (Khulna, Khulna Division) with coordinates; trucks/shipments link origin/destination by name.
- Fleet (version 1): TRUCK-001 (10 slots, frozen, OUT_OF_SERVICE), TRUCK-002 (8, chilled, MAINTENANCE), TRUCK-003 (12, frozen, AVAILABLE), TRUCK-004 (10, chilled, AVAILABLE), TRUCK-005 (8, frozen, MAINTENANCE). All trucks include origin/destination coordinates for the planner and map.
- Shipments: SHIP-SEED-1001 (frozen, 8 pallets, active booking on TRUCK-001), SHIP-SEED-1002 (chilled, 4 pallets, active booking on TRUCK-002), SHIP-SEED-1003 (frozen, 6 pallets, DRAFT for split booking).
- Emergencies: cooling failure on TRUCK-001 (CRITICAL, PENDING_APPROVAL) with a generated pending rescue plan (`revision = 1`) proposing 8 pallets on TRUCK-003, plus a temperature breach on TRUCK-002 (HIGH, DETECTED).
- Telemetry: one `TelemetryReading` on TRUCK-002 (10.4°C, breach, source `seed-sensor`, linked to the seeded temperature-breach emergency).
- Rescue data: one `RescuePlan` (heuristic-v1, complete, revision 1) with one proposed `RescueAllocation` linked to the source booking allocation.
- Audit + idempotency: 13 append-only audit events across trucks, bookings, allocations, emergencies and the rescue plan, plus one completed `IdempotencyRecord` for the seeded booking (`statusCode: 201`, `expiresAt` set 24h after creation).
- Re-running `pnpm db:seed` resets the demo emergency/plan/telemetry state and keeps every row deterministic.

## Demo scenarios (target acceptance)

A split booking, atomic rollback, concurrent last-slot booking, idempotency replay, idempotency key reuse conflict, cooling failure rescue, and conflicting dispatcher approvals. These are covered by the real PostgreSQL integration/stress tests and demonstrated through the operations console (Bookings, Emergencies, Emergency detail, Rescue plan detail and Audit log).

PRD v1 verification is also demonstrated or automated: stale `Truck.version` → `409 TRUCK_VERSION_CONFLICT`; derived slots after booking/rescue/cancel; telemetry breach severity, open-breach reuse, replay/expiry and conflict audit; disruption `BREAKDOWN`/`DELAY` status policy; v1 two-step approve → execute with one dispatch email and duplicate/stale `409`; legacy one-step compatibility; Flash Surge (`oversold: false`) and Retry Storm (`idempotencyHeld: true`) on the Load Tests screen (`/simulations`). Requirements and acceptance criteria: `skills/prd-writer/PRD.md` and `skills/plan-writer/PLAN.md`.

## Known prototype limitations

No authentication/authorization; no real IoT/ERP (telemetry is ingested through an HTTP endpoint, not a device broker); no live GPS or road ETA; local rule-based AI-assisted triage (`local-heuristic`/`local-triage-v1`, not a trained model or external LLM; deterministic planner remains authoritative); no real dispatch provider; booking-confirmation and rescue-dispatch emails are local MailHog only with no real external email provider (v1 approve sends none; v1 execute and legacy one-step approve send one best-effort email); Redis caches read-only GET responses on `/api` and `/api/v1` with a short TTL and version invalidation while PostgreSQL remains authoritative for capacity/idempotency/rescue state; no message queue/broker; derived slots are not persisted; simulations are bounded in-process runs; single PostgreSQL database and modular monolith. See `skills/plan-writer/PLAN.md` — `11. Known Prototype Limitations to Disclose`.

## License

Interview assignment prototype. No production warranty; third-party trademarks and assets remain the property of their owners.
