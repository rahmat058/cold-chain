# ColdChain Pro — RajTech Cold-Chain Cargo Capacity & Emergency Re-allocation Platform (skills/readme-writer/README.md)

## Quick start — single command after `git pull`

```bash
docker compose up --build
```

Run this single command from the repository root after `git pull` to build and start the complete stack: PostgreSQL, Redis 7 read-response cache, Express API with migrations and seed data, the Next.js operations console, the local Adminer PostgreSQL dashboard and the Redis Commander web dashboard. Open `http://localhost:3000` (or `WEB_PORT`); the API is at `http://localhost:4000` with health at `http://localhost:4000/health`, readiness at `http://localhost:4000/health/ready` (includes `redis: up|down`), Swagger UI at `http://localhost:4000/api-docs` (OpenAPI JSON at `http://localhost:4000/api-docs.json`), Adminer at `http://localhost:8081` (or `ADMINER_PORT`), and Redis Commander at `http://localhost:8082` (or `REDIS_UI_PORT`).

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
- Replay duplicate booking requests by `Idempotency-Key`; reject key reuse with different payload (`409 IDEMPOTENCY_KEY_REUSED`). Emergency/IoT alert creation uses the same durable scoped idempotency.
- Find temperature-compatible rescue trucks with deterministic eligibility filters and scoring (distance 40, ETA 30, capacity fit 20, route compatibility 10), assisted by an offline local triage summary that cannot override deterministic guarantees.
- Prevent concurrent dispatcher approvals from creating duplicate dispatches.
- Expose an operations console and an append-only audit trail.
- Start everything with one Docker Compose command.

Out of scope: authentication, signup, login, JWT, RBAC, payments, notifications, real IoT/ERP, live GPS, paid AI APIs, Kafka/message queues and microservices.

## Features

- Truck management with derived allocated/available pallet capacity, plus truck editing and a transactional delete cascade.
- Atomic split-shipment booking with deterministic allocation and all-or-nothing rollback, plus booking edit, cancel and delete.
- Durable scoped idempotent booking and emergency creation endpoints with request hash replay protection (`IdempotencyRecord(scope, key)`).
- Emergency creation (`COOLING_FAILURE`, `TEMPERATURE_BREACH`) with affected cargo discovery and truck status policy, report editing and emergency deletion.
- Two-stage deterministic rescue planner with reasons, score breakdown, planner version, incomplete-plan marking and a local offline AI-assisted triage summary boundary (`local-heuristic` / `local-triage-v1`).
- Conflict-safe rescue approval/rejection with conditional status/version transition, plus rescue-plan deletion.
- Grouped global search across trucks, bookings, emergencies, rescue plans and locations (`GET /api/search`).
- Append-only audit log and database-derived dashboard overview; bounded transient PostgreSQL retries; Redis read-response caching with version invalidation (`X-Cache: HIT/MISS/BYPASS`) and Redis Commander dashboard; `Cache-Control: no-store` on `/api`.
- Operations console screens: marketing pages, Dashboard overview, Trucks list/create/edit/delete, Bookings list/form/edit/cancel/delete (editable Idempotency-Key), Emergencies list/create/edit/delete (Idempotency-Key), Emergency detail + rescue plan generation, Rescue operations list, Rescue plan detail approve/reject + local triage assistant, Audit log list — inside a collapsible sidebar shell with a global search command palette (`Ctrl+K` / `Cmd+K`).
- Health/readiness endpoints (PostgreSQL + Redis status), Swagger/OpenAPI documentation, deterministic idempotent seed data, and unit + real PostgreSQL integration/stress suites covering trucks, bookings, emergencies, rescue, search, retries, triage and Redis cache middleware.

Detailed behavior lives in `skills/prd-writer/PRD.md`; build guide in `skills/features-writer/FEATURES.md`; API contract in `skills/api-spec-writer/API.md`.

## Tech stack

| Layer    | Choice                                                                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | Next.js 16.5.2 (latest, App Router) + React 19 + TypeScript, TanStack Query, Zustand (shared UI state), Axios, Tailwind CSS v4 with design tokens |
| Backend  | Express 5 + TypeScript strict, Zod, Prisma 6, Redis client (`redis` v6), Winston, tsup                                                              |
| Database | PostgreSQL 16                                                                                                                                     |
| Cache    | Redis 7 (`redis:7-alpine`, append-only persistence) for read-only `/api` response caching + Redis Commander web dashboard                          |
| Tests    | Vitest + Supertest (backend), Vitest + Testing Library (frontend)                                                                                 |
| Runtime  | Docker Compose (db + redis + backend + frontend + adminer + redis-commander), backend health gating frontend startup                              |
| Tooling  | pnpm, Node 20.9+, TypeScript 5.8 strict                                                                                                           |

## Folder structure

```text
cold-chain/
├── docker-compose.yml           # postgres + redis + backend + frontend + adminer + redis-commander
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

Prerequisites: Node 20.9+, a pnpm version compatible with lockfile v9, and Docker Desktop (PostgreSQL 16 and Redis 7 run from `postgres:16-alpine` and `redis:7-alpine` via `docker compose up -d db redis`). Full guide: `skills/setup-guide-writer/SETUP.md`.

Start the Docker PostgreSQL and Redis services:

```bash
docker compose up -d db redis
```

For host-run backend development, keep `DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public` and `REDIS_URL=redis://localhost:6379` in ignored `backend/.env`; Compose loads `backend/.env` and `frontend/.env` via `env_file` and overrides the internal `@db:5432` and `redis:6379` URLs automatically. Never commit `.env` or credentials.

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

Full stack (from repo root): `docker compose up --build` -> web at `http://localhost:3000`, API at `http://localhost:4000`, Swagger UI at `http://localhost:4000/api-docs`, Adminer at `http://localhost:8081`, Redis Commander at `http://localhost:8082`. The backend container runs `prisma migrate deploy` and idempotent seed before serving; Redis caches read-only `/api` GET responses.

## How to run the project

- **Development without Docker:** start Docker PostgreSQL + Redis (`docker compose up -d db redis`), backend `pnpm dev`, frontend `pnpm dev`.
- **Full stack with Docker:** `docker compose up --build` from repo root.
- **Production-like container check:** use the same Compose command from a clean checkout; verify `GET /health/ready` returns `ready` with `redis: up`, open the operations console, and inspect `coldchain:cache:*` keys in Redis Commander.

## Configuration and environment variables

Root `.env.example` (Compose defaults; override with a local `.env`; `POSTGRES_PORT`, `ADMINER_PORT`, `REDIS_PORT` and `REDIS_UI_PORT` map the local DB/Adminer/Redis/Redis Commander ports):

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

Backend (`backend/.env.example`):

```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public
CORS_ORIGIN=http://localhost:3000
LOG_LEVEL=info
REDIS_URL=redis://localhost:6379
REDIS_CACHE_TTL_SECONDS=60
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

Seed data (from `backend/src/seed/seed.ts`, deterministic and idempotent):

- `TRUCK-001`: 10 slots, -25..-15°C, OUT_OF_SERVICE, Dhaka -> Chattogram; 8 active pallets allocated.
- `TRUCK-002`: 8 slots, 2..8°C, MAINTENANCE, Dhaka -> Chattogram; 4 active pallets allocated.
- `TRUCK-003`: 12 slots, -25..-15°C, AVAILABLE, Dhaka -> Chattogram.
- `TRUCK-004`: 10 slots, 2..8°C, AVAILABLE, Dhaka -> Sylhet.
- `TRUCK-005`: 8 slots, -22..-18°C, MAINTENANCE, Dhaka -> Khulna.
- `SHIP-SEED-1001` (frozen, 8 pallets, BOOKED), `SHIP-SEED-1002` (chilled, 4 pallets, BOOKED), `SHIP-SEED-1003` (frozen, 6 pallets, DRAFT, Dhaka -> Khulna).
- Emergencies: a cooling failure on `TRUCK-001` (CRITICAL, `PENDING_APPROVAL`) with one pending `RescuePlan` (`heuristic-v1`, complete) proposing 8 pallets on `TRUCK-003`, plus a temperature breach on `TRUCK-002` (HIGH, `DETECTED`).
- Audit and idempotency: 13 append-only audit events plus one completed `IdempotencyRecord` for the seeded booking. Re-running `pnpm db:seed` resets the demo emergency/plan state and keeps every row deterministic.

## API summary

Base path `/api`, JSON envelopes `{ data, meta? }` and `{ error: { code, message, details } }`. Full contract and examples: `skills/api-spec-writer/API.md`.

- `GET /health`, `GET /api/health`, `GET /health/ready`
- `GET /api-docs` (Swagger UI), `GET /api-docs.json` (OpenAPI 3.0.3 JSON)
- `GET/POST /api/trucks`, `GET/PATCH/DELETE /api/trucks/:truckId`
- `POST/GET /api/bookings`, `GET/PATCH/DELETE /api/bookings/:bookingId`, `POST /api/bookings/:bookingId/cancel` (requires `Idempotency-Key` on create)
- `POST/GET /api/emergencies`, `GET/PATCH/DELETE /api/emergencies/:emergencyId` (requires `Idempotency-Key` on create)
- `POST /api/emergencies/:emergencyId/plan`, `GET /api/emergencies/:emergencyId/plans` (plan responses include local triage `assistant`)
- `GET/DELETE /api/rescue-plans/:rescuePlanId`, `POST /api/rescue-plans/:rescuePlanId/approve`, `POST /api/rescue-plans/:rescuePlanId/reject`
- `GET /api/search?q=<term>` — grouped global search across trucks, bookings, emergencies, rescue plans and locations
- `GET /api/audit-logs`
- `GET /api/dashboard/overview`

No authentication is implemented; the API is a prototype.

## Usage and example workflow (target acceptance)

1. Start the stack; open the operations console.
2. Review dashboard KPIs derived from seed data; inspect trucks and capacity breakdown.
3. Submit a booking (e.g., `SHIP-SEED-1003`, 6 frozen pallets, -22..-18°C) with an `Idempotency-Key`; observe split allocation on compatible available trucks; replay the same request and confirm no duplicate booking.
4. Submit different payload with the same key; confirm `409 IDEMPOTENCY_KEY_REUSED`.
5. Create a `COOLING_FAILURE` emergency for a truck carrying active cargo (with `Idempotency-Key`); review affected shipments; generate a rescue plan.
6. In rescue plan detail, review the local triage assistant summary, eligible/rejected candidates with reasons and scores; approve or reject; on concurrent approval, only one succeeds and one receives `409 RESCUE_PLAN_ALREADY_PROCESSED`.
7. Use the header search (`Ctrl+K` / `Cmd+K`) to find a truck, booking, emergency, rescue plan or location; selecting a result opens the screen with the matching row or header highlighted.
8. Edit or delete trucks, bookings, emergencies and rescue plans from the console; every delete asks for confirmation in a shared dialog and the audit history stays intact.
9. Review the audit log for all actions; repeat a GET and check `X-Cache: HIT`, then mutate and confirm the next GET is `MISS` via Redis Commander (`http://localhost:8082`).

Demo scenarios A–G and acceptance criteria: `skills/prd-writer/PRD.md` — `12. Demo Scenarios (Acceptance)`.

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
- No real ERP/IoT connectivity; no live GPS, road routing or traffic-aware ETA.
- Rescue scoring is a deterministic heuristic (`heuristic-v1`), not a trained AI model. The local AI-assisted triage assistant (`local-heuristic` / `local-triage-v1`) is offline, rule-based decision support and never overrides deterministic eligibility/capacity/scoring/completeness.
- No real dispatch-provider integration; approval records the prototype dispatch state.
- Redis 7 caches read-only `/api` GET responses (TTL 60s, versioned key invalidation on successful mutations, Redis Commander at `http://localhost:8082`); PostgreSQL remains authoritative for capacity/idempotency/rescue state and Redis outage degrades to cache bypass. No message queue/broker.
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
