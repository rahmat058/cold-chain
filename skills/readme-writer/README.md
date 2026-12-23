# ColdChain Pro — RajTech Cold-Chain Cargo Capacity & Emergency Re-allocation Platform (skills/readme-writer/README.md)

## Quick start — single command after `git pull`

```bash
docker compose up --build
```

Run this single command from the repository root after `git pull` to build and start the complete stack: PostgreSQL 16, Redis Stack with RedisInsight for read-response caching, MailHog for local booking-confirmation and rescue-dispatch emails, Express API with migrations and seed data, the Next.js operations console, and pgAdmin. Open `http://localhost:3000` (or `WEB_PORT`); the API is at `http://localhost:4000` with health at `http://localhost:4000/health`, readiness at `http://localhost:4000/health/ready` (includes `redis: up|down`), Swagger UI at `http://localhost:4000/api-docs` (OpenAPI JSON at `http://localhost:4000/api-docs.json`), pgAdmin at `http://localhost:5050` (or `PGADMIN_PORT`), RedisInsight at `http://localhost:8001` (or `REDIS_UI_PORT`), and MailHog at `http://localhost:8025` (SMTP `localhost:1025` / `MAILHOG_SMTP_PORT`).

## AI coding agents used

- **Command Code** — the AI coding agent used to build this project (original logs in `git-log.md`).

The repository ships the same rules, skills and project subagents as generated adapters for Command Code, Claude Code, Cursor, OpenAI Codex, Windsurf, Gemini CLI and GitHub Copilot. Project subagent sources live in `.commandcode/agents/` (`code-reviewer`, `frontend-developer`, `backend-developer`, `tester`, `debugger`, `docs-writer`, `skills-maintainer`) and are mirrored to `.claude/agents/`, `.cursor/agents/`, `.codex/agents/`, `.gemini/agents/`, `.github/agents/` and `.windsurf/workflows/`; `skills/README.md` maps every skill source to its output doc and lists which rules each subagent follows. Edit only `rules/`, `.commandcode/skills/<name>/SKILL.md` or `.commandcode/agents/<name>.md` (and each writer skill's output doc under `skills/<name>/`; design `DESIGN.md` + assets live in `frontend/skill-docs/design-system-writer/`), then run:

```bash
node scripts/sync-agent-rules.mjs
node scripts/sync-agent-rules.mjs --check
```

`scripts/sync-agent-rules.sh` is a thin shell wrapper around the same script. Never hand-edit generated adapters (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.claude/`, `.cursor/`, `.codex/`, `.gemini/`, `.windsurf/` or `.github/` Copilot files).

Original, unmodified agent logs are required by the assignment and live in `git-log.md` — preserve them exactly.

## What this project is

ColdChain Pro is a B2B cold-chain cargo capacity and emergency re-allocation platform. Pharmaceutical distributors, seafood exporters and perishable food suppliers book individual temperature-controlled pallet slots on refrigerated trucks instead of full-truck rentals. When a truck breaks down or loses cooling mid-route, the platform identifies affected cargo and proposes compatible rescue trucks for dispatcher approval.

Core goals (from `skills/prd-writer/PRD.md`):

- Prevent capacity overselling under concurrent booking requests.
- Make multi-truck shipment booking atomic (all pallets or none).
- Replay duplicate booking/emergency/telemetry requests by `Idempotency-Key` (scoped `BOOKING`/`EMERGENCY`/`TELEMETRY`, 24-hour expiry); reject key reuse with different payload (`409 IDEMPOTENCY_KEY_REUSED`).
- Keep truck/shipment capacity and hub links accurate with optimistic `Truck.version` (`409 TRUCK_VERSION_CONFLICT`) and a derived slot map from active allocations.
- Detect telemetry breaches deterministically, persist readings and reuse or create a single open `TEMPERATURE_BREACH` disruption.
- Find temperature-compatible rescue trucks with deterministic eligibility filters and scoring (distance 40, ETA 30, capacity fit 20, route compatibility 10), assisted by an offline local triage summary that cannot override deterministic guarantees.
- Separate approve (reserve allocations, no email) and execute (dispatch allocations + one email) in the v1 rescue lifecycle using `RescuePlan.revision`, preventing duplicate dispatches and double-committed capacity .
- Run bounded Flash Surge and Retry Storm simulations proving no oversell and idempotency safety.
- Expose an operations console and an append-only audit trail.
- Start everything with one Docker Compose command.

Out of scope: authentication, signup, login, JWT, RBAC, payments, external notification providers (email/SMS/push beyond the local MailHog booking-confirmation and rescue-dispatch emails), real IoT/ERP, live GPS, paid AI APIs, Kafka/message queues and microservices.

## Features

- Truck management with derived allocated/available pallet capacity, Hub references, `Truck.version` optimistic concurrency, derived `TruckSlot` projection and a transactional delete cascade.
- Atomic split-shipment booking with deterministic allocation and all-or-nothing rollback, `spoilageDeadline` alias, hub resolution, rollback audits, booking detail view, edit and rescue-aware cancel confirmation.
- Durable scoped idempotent booking/emergency/telemetry endpoints with request hash replay protection, `statusCode`/`expiresAt` metadata and 24-hour TTL reset (`IdempotencyRecord(scope, key)`).
- Emergency/disruption creation (`COOLING_FAILURE`, `TEMPERATURE_BREACH`, `BREAKDOWN`, `DELAY`) with affected cargo discovery and truck status policy, report editing, deletion and the versioned `/api/v1` disruption surface.
- Telemetry ingestion (`POST /api/v1/trucks/:truckId/telemetry`) with deterministic breach/severity, reading persistence, open-breach reuse, truck `MAINTENANCE` update and audit.
- Two-stage deterministic rescue planner with reasons, score breakdown, planner version, incomplete-plan marking, `revision`/`disruptionId` v1 DTOs and a local offline AI-assisted triage summary boundary (`local-heuristic` / `local-triage-v1`).
- Conflict-safe two-step v1 rescue approve (`APPROVED`, reservations, no email) → execute (`DISPATCHED`, one email) and pending-only reject with `expectedRevision`, and rescue-plan deletion.
- Bounded Flash Surge and Retry Storm simulation endpoints and Load Tests screen proving no oversell / idempotency held against real PostgreSQL.
- Grouped global search across trucks, bookings, emergencies, rescue plans and locations (`GET /api/v1/search`).
- Append-only audit log and database-derived dashboard overview; bounded transient PostgreSQL retries; Redis Stack read-response caching for `/api/v1` with version invalidation (`X-Cache: HIT/MISS/BYPASS`) and RedisInsight dashboard; `Cache-Control: no-store` on API responses.
- Best-effort local MailHog booking-confirmation email after a newly created `CONFIRMED` booking commits (no retry, no resend on idempotent replay, no email on rollback/PATCH/cancel/seed/simulations), plus a best-effort local MailHog rescue-dispatch email after execute dispatches a complete plan (approve sends none; no retry, no email on rejection/incomplete/failed/duplicate decisions).
- Operations console screens: marketing pages, Dashboard overview, Trucks list/create/edit/delete with detail links, Truck detail with derived slots, capacity breakdown, temperature zones, route map and telemetry form, Bookings list/form/edit/cancel (editable Idempotency-Key) with detail links and confirmation modal, Booking detail, Emergencies list/create/edit/delete (Idempotency-Key, `BREAKDOWN`/`DELAY`), Emergency detail + rescue plan generation, Rescue operations list, Rescue plan detail approve/execute/reject + local triage assistant, Load Tests (`/simulations`) with Flash Surge and Retry Storm cards, Audit log list — inside a collapsible sidebar shell with a global search command palette (`Ctrl+K` / `Cmd+K`).
- Health/readiness endpoints (PostgreSQL + Redis status), Swagger/OpenAPI documentation for `/api/v1` and health, deterministic idempotent seed data (4 hubs, fleet, shipments, emergency/plan, 1 telemetry reading), and unit + real PostgreSQL integration/stress suites covering trucks, v1 trucks/slots, bookings, v1 bookings, booking/rescue mail, emergencies, rescue, v1 disruptions/two-step decisions, telemetry, simulations, search, retries, triage and Redis cache middleware.

Detailed behavior lives in `skills/prd-writer/PRD.md`; build guide in `skills/features-writer/FEATURES.md`; API contract in `skills/api-spec-writer/API.md`; DB/backend guide in `skills/backend-writer/DATABASE.md`. The merged PRD v1 route list and database-model mapping live in `skills/prd-writer/PRD.md` §8.

## Tech stack

| Layer    | Choice                                                                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | Next.js 16.5.2 (latest, App Router) + React 19 + TypeScript, TanStack Query, Zustand (shared UI state), Axios, Tailwind CSS v4 with design tokens |
| Backend  | Express 5 + TypeScript strict, Zod, Prisma 6, Redis client (`redis` v6), Winston, tsup                                                            |
| Database | PostgreSQL 16                                                                                                                                     |
| Cache    | Redis Stack (`redis/redis-stack:latest`, append-only persistence) for read-only `/api/v1` response caching + RedisInsight web dashboard           |
| Mail     | MailHog (`mailhog/mailhog:latest`, SMTP 1025, UI 8025) for best-effort local booking-confirmation and rescue-dispatch emails                      |
| Tests    | Vitest + Supertest (backend), Vitest + Testing Library (frontend)                                                                                 |
| Runtime  | Docker Compose (db + redis-stack + backend + frontend + pgadmin + mailhog), backend health gating frontend startup                                |
| Tooling  | pnpm, Node 20.9+, TypeScript 5.8 strict                                                                                                           |

## Folder structure

```text
cold-chain/
├── docker-compose.yml           # postgres + redis-stack + backend + frontend + pgadmin + mailhog
├── .env.example                 # root Compose overrides (safe placeholders)
├── README.md                    # evaluator-facing project README
├── git-log.md                   # required original AI agent logs
├── AGENTS.md                    # generated cross-agent rules (+ frontend/AGENTS.md, backend/AGENTS.md)
├── CLAUDE.md, GEMINI.md         # generated root rules for Claude Code and Gemini CLI (+ nested copies)
├── rules/                       # shared + scoped guardrails (source of truth)
│   ├── always/                  # workflow, code quality, security/persistence, subagents
│   └── scoped/                  # frontend.md, backend.md
├── skills/                      # writer output docs (PRD.md ... DEBUGGING.md) + skills/README.md skill/source map
├── .commandcode/                # canonical agent setup: skills/<name>/SKILL.md + agents/<name>.md
├── .agents/skills/              # generated cross-agent skills (Codex, Gemini, other SKILL.md tools)
├── .claude/                     # generated Claude Code adapters: skills/, agents/
├── .cursor/                     # generated Cursor adapters: rules/*.mdc, skills/, agents/
├── .codex/                      # generated Codex adapters: config.toml, agents/*.toml
├── .gemini/                     # generated Gemini CLI adapters: skills/, agents/
├── .windsurf/                   # generated Windsurf adapters: rules/, skills/, workflows/
├── .github/                     # workflows/ + generated Copilot adapters: copilot-instructions.md,
│                                # instructions/, skills/, agents/
├── scripts/                     # sync-agent-rules.mjs + sync-agent-rules.sh (regenerate all adapters), update-git-log.sh
├── rajtech-assignments/         # original assignment brief, API spec, plan, PRD and design style guide
├── frontend/
│   ├── skill-docs/              # frontend guardrails (01..14 docs, design-system-writer DESIGN + assets, templates)
│   ├── src/                     # Next.js App Router (app/), styles/tokens, components, services, config, test
│   ├── next.config.ts, vitest.config.ts
│   └── Dockerfile
├── backend/
│   ├── prisma/                  # schema.prisma + migrations
│   ├── skill-docs/              # backend README + templates (router, controller, validation, service, model, types, test, checklist)
│   ├── src/                     # bootstrap, shared, features/*, seed, app/server
│   ├── tests/                   # unit + integration
│   ├── Dockerfile, docker-entrypoint.sh
│   └── README.md
```

## Setup and installation (local development without Docker)

Prerequisites: Node 20.9+, a pnpm version compatible with lockfile v9, and Docker Desktop (PostgreSQL 16, Redis Stack and MailHog run from `postgres:16-alpine`, `redis/redis-stack:latest` and `mailhog/mailhog:latest` via `docker compose up -d db redis mailhog`). Full guide: `skills/setup-guide-writer/SETUP.md`.

Start the Docker PostgreSQL, Redis Stack and MailHog services:

```bash
docker compose up -d db redis mailhog
```

For host-run backend development, keep `DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public`, `REDIS_URL=redis://localhost:6379`, `SMTP_HOST=localhost`, `SMTP_PORT=1025` (`MAIL_ENABLED=true`, `BOOKING_CONFIRMATION_TO=ops@coldchain.local`) in ignored `backend/.env`; Compose loads `backend/.env` and `frontend/.env` via `env_file` and overrides the internal `@db:5432`, `redis:6379` and `mailhog:1025` values automatically. Never commit `.env` or credentials.

Backend:

```bash
cd backend
cp .env.example .env
pnpm install
pnpm prisma:generate
pnpm prisma:migrate
pnpm db:seed
pnpm dev            # http://localhost:4000
```

Frontend:

```bash
cd frontend
cp .env.example .env
pnpm install
pnpm dev            # http://localhost:3000
```

Full stack (from repo root): `docker compose up --build` -> web at `http://localhost:3000`, API at `http://localhost:4000`, Swagger UI at `http://localhost:4000/api-docs`, pgAdmin at `http://localhost:5050`, RedisInsight at `http://localhost:8001`, MailHog at `http://localhost:8025` (SMTP `localhost:1025`). The backend container runs `prisma migrate deploy` (migrations 0001–0004, including `0004_v1_prd_alignment`) and idempotent seed before serving; Redis Stack caches read-only `/api/v1` GET responses and new bookings send a best-effort MailHog confirmation email.

## How to run the project

- **Development without Docker:** start Docker PostgreSQL + Redis Stack + MailHog (`docker compose up -d db redis mailhog`), backend `pnpm dev`, frontend `pnpm dev`.
- **Full stack with Docker:** `docker compose up --build` from repo root.
- **Production-like container check:** use the same Compose command from a clean checkout; verify `GET /health/ready` returns `ready` with `redis: up`, open the operations console, inspect `coldchain:cache:*` keys in RedisInsight, and confirm a new booking appears in MailHog once while a replay does not resend; approve then execute a complete rescue plan and confirm approval sends no email while execute produces exactly one dispatch email; verify a stale truck `PATCH` and stale/duplicate rescue decision return `409`.

## Configuration and environment variables

Root `.env.example` (Compose defaults; override with a local `.env`; `POSTGRES_PORT`, `PGADMIN_EMAIL`, `PGADMIN_PASSWORD`, `PGADMIN_PORT`, `REDIS_PORT`, `REDIS_UI_PORT`, `MAILHOG_SMTP_PORT` and `MAILHOG_UI_PORT` map the local DB/pgAdmin/Redis Stack/RedisInsight/MailHog ports):

```env
POSTGRES_DB=coldchain
POSTGRES_USER=coldchain
POSTGRES_PASSWORD=coldchain
POSTGRES_PORT=5432
API_PORT=4000
WEB_PORT=3000
PGADMIN_EMAIL=admin@example.com
PGADMIN_PASSWORD=admin
PGADMIN_PORT=5050
REDIS_PORT=6379
REDIS_UI_PORT=8001
MAILHOG_SMTP_PORT=1025
MAILHOG_UI_PORT=8025
```

Backend (`backend/.env.example`):

```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public
CORS_ORIGIN=http://localhost:3000
LOG_LEVEL=info
REDIS_URL=redis://localhost:6379
REDIS_CACHE_TTL_SECONDS=60
MAIL_ENABLED=true
SMTP_HOST=localhost
SMTP_PORT=1025
MAIL_FROM=no-reply@coldchain.local
BOOKING_CONFIRMATION_TO=ops@coldchain.local
SEED_COUNT=20
```

Frontend (`frontend/.env.example`):

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_APP_ENV=development
```

Never commit `.env`, `.env.test`, secrets, credentials or local database volumes. Compose reads each app's `.env` via `env_file` (optional when absent), and the container entrypoint runs migrations and seed using the resolved environment; no secrets are baked into images.

## Database setup

Schema/backend guide: `skills/backend-writer/DATABASE.md`. Commands:

```bash
cd backend
pnpm prisma:generate
pnpm prisma:migrate     # local dev migrations
pnpm prisma:deploy      # apply migrations in containers/deploy
pnpm db:seed            # deterministic, idempotent seed
```

Seed data (from `backend/src/seed/seed.ts`, deterministic and idempotent; default 20 trucks and 20 bookings, pass any count 5–10000 with `pnpm db:seed 1000`, `pnpm db:seed:count 1000`, `pnpm db:seed --count 1000`, or `SEED_COUNT=1000 pnpm db:seed`):

- Hubs: `HUB-DAC` (Dhaka), `HUB-CGP` (Chattogram), `HUB-ZYL` (Sylhet), `HUB-KHL` (Khulna) with regions/coordinates; trucks and shipments link hubs by origin/destination name.
- Curated fleet (`version = 1`): `TRUCK-001` (10 slots, -25..-15°C, OUT_OF_SERVICE, Dhaka -> Chattogram, 8 active pallets), `TRUCK-002` (8 slots, 2..8°C, MAINTENANCE, Dhaka -> Chattogram, 4 active pallets), `TRUCK-003` (12 slots, -25..-15°C, AVAILABLE, Dhaka -> Chattogram, 4 active pallets on `SHIP-SEED-1004`), `TRUCK-004` (10 slots, 2..8°C, AVAILABLE, Dhaka -> Sylhet), `TRUCK-005` (8 slots, -22..-18°C, MAINTENANCE, Dhaka -> Khulna). Generated `TRUCK-006`+ rotate routes, temperature zones, capacities and emergency-driven statuses.
- Shipments and bookings: `SHIP-SEED-1001` (frozen, 8 pallets, BOOKED on TRUCK-001), `SHIP-SEED-1002` (chilled, 4 pallets, BOOKED on TRUCK-002), `SHIP-SEED-1003` (frozen, 6 pallets, DRAFT, Dhaka -> Khulna), plus generated `SHIP-SEED-1004`.. each BOOKED with one active allocation on `TRUCK-<index>`. Default: 21 shipments, 20 bookings, 20 allocations.
- Emergencies and rescue plans (20 each by default): cooling failure on `TRUCK-001` (CRITICAL, `PENDING_APPROVAL`) with a complete pending `RescuePlan` (`heuristic-v1`, revision 1) proposing 8 pallets on `TRUCK-003`; temperature breach on `TRUCK-002` (HIGH, `PENDING_APPROVAL`) with its pending plan; one generated pending emergency and plan per generated truck. Generated plans use a bounded snapshot of the first 24 trucks when the fleet is larger and keep PROPOSED allocations.
- Telemetry: one `TelemetryReading` per truck — `TRUCK-002` keeps the 10.4°C breach linked to the breach emergency; other trucks get benign `seed-sensor` readings.
- Audit and idempotency: 13 curated append-only audit events plus deterministic keyed audit rows for generated trucks/bookings/allocations/emergencies/status changes/plans; one completed `IdempotencyRecord` per seeded booking (`statusCode: 201`, `expiresAt` 24h after creation). Default: 111 audit logs, 20 idempotency records. Re-running `pnpm db:seed` resets seeded emergency/plan/telemetry state and keeps every row deterministic without duplicating seed rows.

## API summary

All feature routes use base path `/api/v1`; health stays at `/health` and `/health/ready`. JSON envelopes `{ data, meta? }` and `{ error: { code, message, details } }`. Full contract and examples: `skills/api-spec-writer/API.md`; merged PRD route list and database-model mapping: `skills/prd-writer/PRD.md` §8.

- `GET /health`, `GET /health/ready`
- `GET /api-docs` (Swagger UI), `GET /api-docs.json` (OpenAPI 3.0.3 JSON for `/api/v1` and health)
- V1: `GET/POST /api/v1/trucks`, `GET/PATCH/DELETE /api/v1/trucks/:truckId` (optional `expectedVersion`; `409 TRUCK_VERSION_CONFLICT`), `GET /api/v1/trucks/:truckId/slots`
- V1: `POST /api/v1/trucks/:truckId/telemetry` (requires `Idempotency-Key`, scope `TELEMETRY`)
- V1: `POST/GET /api/v1/bookings` (requires `Idempotency-Key`; accepts `spoilageDeadline` alias), `GET/PATCH /api/v1/bookings/:bookingId`, `POST /api/v1/bookings/:bookingId/cancel`
- V1: `POST/GET /api/v1/disruptions` (requires `Idempotency-Key`; `COOLING_FAILURE`/`TEMPERATURE_BREACH`/`BREAKDOWN`/`DELAY`), `GET/PATCH/DELETE /api/v1/disruptions/:disruptionId`
- V1: `POST /api/v1/disruptions/:disruptionId/rescue-plans/generate`, `GET /api/v1/disruptions/:disruptionId/rescue-plans` (plan responses include `revision`, `disruptionId` and local triage `assistant`)
- V1: `GET/DELETE /api/v1/rescue-plans/:rescuePlanId`, `POST /api/v1/rescue-plans/:rescuePlanId/approve` (`expectedRevision` → `APPROVED`, allocations `RESERVED`, no email), `POST /api/v1/rescue-plans/:rescuePlanId/execute` (`expectedRevision` → `DISPATCHED`, one dispatch email), `POST /api/v1/rescue-plans/:rescuePlanId/reject`
- V1: `GET /api/v1/audit-logs`, `POST /api/v1/simulations/flash-surge`, `POST /api/v1/simulations/retry-storm`

No authentication is implemented; the API is a prototype.

## Usage and example workflow (target acceptance)

1. Start the stack; open the operations console.
2. Review dashboard KPIs derived from seed data; inspect trucks, version/hub fields and capacity breakdown.
3. Submit a booking (e.g., `SHIP-SEED-1003`, 6 frozen pallets, -22..-18°C) with an `Idempotency-Key` (or use the `spoilageDeadline` alias); observe split allocation on compatible available trucks; replay the same request and confirm no duplicate booking. Confirm exactly one confirmation email appears in MailHog at `http://localhost:8025`; replaying the same key does not add another.
4. Submit different payload with the same key; confirm `409 IDEMPOTENCY_KEY_REUSED`. Send a stale truck `PATCH` with an old `expectedVersion` and confirm `409 TRUCK_VERSION_CONFLICT`.
5. Create a `COOLING_FAILURE`/`BREAKDOWN`/`TEMPERATURE_BREACH`/`DELAY` disruption for a truck carrying active cargo (with `Idempotency-Key`); review affected shipments and truck status policy; generate a rescue plan.
6. In rescue plan detail, review the local triage assistant summary, eligible/rejected candidates with reasons and scores; approve (`APPROVED`, allocations reserved, no email) then execute (`DISPATCHED`, one dispatch email) or reject pending plans; on concurrent approve/execute, only one succeeds and the other receives `409 RESCUE_PLAN_ALREADY_PROCESSED`.
7. On truck detail, inspect the derived slot map and submit telemetry with an `Idempotency-Key`; confirm non-breach vs breach result (severity, `MAINTENANCE`, created/reused disruption link). Repeat a breached reading and confirm the same open disruption is reused; reuse a key with a different payload and confirm `409`.
8. Open Load Tests (`/simulations`) and run Flash Surge (no oversell) and Retry Storm (idempotency held).
9. Use the header search (`Ctrl+K` / `Cmd+K`) to find a truck, booking, emergency, rescue plan or location; selecting a result opens the screen with the matching row or header highlighted.
10. Edit or delete trucks, emergencies and rescue plans from the console, or edit and cancel bookings after confirmation (cancel is blocked while rescue allocations are active); every delete/cancel asks for confirmation in a shared dialog and the audit history stays intact.
11. Review the audit log for all actions; repeat a GET and check `X-Cache: HIT`, then mutate and confirm the next GET is `MISS` via RedisInsight (`http://localhost:8001`).

Demo scenarios A–G plus PRD v1 scenarios H–L and acceptance criteria: `skills/prd-writer/PRD.md` — `12. Demo Scenarios (Acceptance)`.

## Verification and checks

`pnpm check` runs `typecheck`, `lint`, `format:check` and `test` in frontend, and `typecheck`, `format:check` and `test` in backend; it does not run `pnpm build`, so run the explicit set too (and review `frontend/skill-docs/13-review-checklist.md` for frontend structure/token rules):

```bash
cd backend && pnpm typecheck && pnpm format:check && pnpm test && pnpm build
cd frontend && pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build
node scripts/sync-agent-rules.mjs --check    # from repo root when rules/skills changed
```

Integration tests must run against real PostgreSQL, never SQLite/mocks. Do not claim a feature works unless actually run and verified. Full testing guide: `skills/testing-writer/TESTING.md`.

## Documentation map

| File                                                 | Purpose                                  |
| ---------------------------------------------------- | ---------------------------------------- |
| `skills/prd-writer/PRD.md`                           | Product requirements                     |
| `frontend/skill-docs/design-system-writer/DESIGN.md` | Visual/UX design system                  |
| `skills/architecture-writer/ARCHITECTURE.md`         | System architecture                      |
| `skills/backend-writer/DATABASE.md`                  | Database and backend guide               |
| `skills/api-spec-writer/API.md`                      | API specification                        |
| `skills/agents-writer/AGENTS.md`                     | Coding agent system design               |
| `skills/readme-writer/README.md`                     | This README                              |
| `skills/plan-writer/PLAN.md`                         | Implementation plan                      |
| `skills/setup-guide-writer/SETUP.md`                 | Local setup guide                        |
| `skills/features-writer/FEATURES.md`                 | Feature build guide                      |
| `skills/integrations-writer/INTEGRATIONS.md`         | External integrations (none; local-only) |
| `skills/testing-writer/TESTING.md`                   | Testing and QA                           |
| `skills/debugging-writer/DEBUGGING.md`               | Debugging playbook                       |

## Known prototype limitations

- No authentication/authorization, per assignment scope.
- No real ERP/IoT connectivity; telemetry is HTTP payload ingestion (no device broker); no live GPS, road routing or traffic-aware ETA.
- Rescue scoring is a deterministic heuristic (`heuristic-v1`), not a trained AI model. The local AI-assisted triage assistant (`local-heuristic` / `local-triage-v1`) is offline, rule-based decision support and never overrides deterministic eligibility/capacity/scoring/completeness.
- No real dispatch-provider integration; approve records reservations and execute records the prototype dispatch state.
- There is no unversioned `/api` surface; every feature route (including dashboard and global search) is under `/api/v1`; there is no Hub CRUD endpoint; `TruckSlot` is derived and never persisted.
- Redis Stack caches read-only GET responses on `/api/v1` (TTL 60s, versioned key invalidation on successful mutations, RedisInsight at `http://localhost:8001`); PostgreSQL remains authoritative for capacity/idempotency/rescue state and Redis outage degrades to cache bypass. No message queue/broker.
- Booking-confirmation and rescue-dispatch emails are delivered only to local MailHog (SMTP `1025`, UI `http://localhost:8025`); there is no real external email provider and delivery is best-effort with no retries, no resend on replay, no email on v1 approval, rejected/incomplete/failed/duplicate decisions, and no email from simulations.
- Bounded simulations (`attempts` 2–20, `palletCount` 1–20, optional capacity 1–100 smaller than demand) run in-process against synthetic trucks cleaned up via cascade delete; they are verification tools, not external load tests.
- Single PostgreSQL database and modular monolith deployment.
- No CI/CD build-and-test pipeline and no observability stack; the only GitHub Actions workflow (`.github/workflows/update-git-log.yml`) appends pushed commits to `git-log.md`.

## Contributing guidelines

- Read `AGENTS.md`, `rules/`, and the relevant docs before editing; read existing files first.
- Stay within assignment scope; do not invent endpoints/fields/states/screens.
- Keep TypeScript strict with no `any`; validate external input with Zod; use standard envelopes and documented error codes.
- Backend feature pattern: router/controller/validation/service/model/types under `backend/src/features/<feature>/`; business invariants in services/DB transactions.
- Frontend layer rules: one-way imports `styles/tokens -> atoms -> molecules -> organisms -> templates -> pages`; `services/http` is the only network layer; Tailwind CSS v4 token utilities only (no `.module.css` files, no arbitrary hex); update component/service registries/docs in the same change.
- Tests: concurrency/transaction behavior verified against PostgreSQL; unit tests for domain helpers and planner. Run all checks before claiming done.
- English only in repository content; never commit secrets or edit generated agent adapters by hand.

## Roadmap / future improvements

- Keep extending the PostgreSQL integration suites (booking concurrency, idempotency, rescue approval) and add a CI workflow that runs `pnpm check` plus the explicit `pnpm build` step.
- Add end-to-end browser coverage of the operations console; today the frontend is covered by Vitest unit and component tests and the backend by Vitest + Supertest against real PostgreSQL.
- Future (out of scope for MVP): auth/RBAC, real IoT/ERP and GPS routing integrations, idempotent dispatch provider integration, observability stack.

## License

Interview assignment prototype. No production warranty; third-party trademarks and assets remain the property of their owners.
