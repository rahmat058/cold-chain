# ColdChain Pro — RajTech Cold-Chain Cargo Capacity & Emergency Re-allocation Platform (skills/readme-writer/README.md)

## Quick start

```bash
docker compose up --build
```

Run this single command from the repository root after `git pull` to build and start the complete stack: PostgreSQL, Express API with migrations and seed data, the Next.js operations console, and the local Adminer database dashboard. Open `http://localhost:3000` (or `WEB_PORT`); the API is at `http://localhost:4000` with health at `http://localhost:4000/health`, readiness at `http://localhost:4000/health/ready`, Swagger UI at `http://localhost:4000/api-docs` (OpenAPI JSON at `http://localhost:4000/api-docs.json`), and Adminer at `http://localhost:8081` (or `ADMINER_PORT`).

> Documentation-first status: this repository is at the project setup/documentation phase. The full stack scaffold, Prisma schema/migrations, deterministic seed, guardrails and agent adapters are in place. Feature routes/controllers are wired, while unimplemented feature services return `501 NOT_IMPLEMENTED` until their implementation phases land. Health endpoints, seed and the frontend shell work now. See `skills/plan-writer/PLAN.md` and `skills/features-writer/FEATURES.md`.

## AI coding agents used

Agents used to build this project: **Command Code**.

All coding agents read shared sources and generated adapters. Edit only `rules/` or `.commandcode/skills/<name>/SKILL.md` (and each writer skill's output doc under `skills/<name>/`; design `DESIGN.md` + assets live in `frontend/skill-docs/design-system-writer/`), then run:

```bash
scripts/sync-agent-rules.sh
scripts/sync-agent-rules.sh --check
```

Original, unmodified agent logs are required by the assignment and live in `git-log.md` — preserve them exactly.

## What this project is

ColdChain Pro is a B2B cold-chain cargo capacity and emergency re-allocation platform. Pharmaceutical distributors, seafood exporters and perishable food suppliers book individual temperature-controlled pallet slots on refrigerated trucks instead of full-truck rentals. When a truck breaks down or loses cooling mid-route, the platform identifies affected cargo and proposes compatible rescue trucks for dispatcher approval.

Core goals (from `skills/prd-writer/PRD.md`):

- Prevent capacity overselling under concurrent booking requests.
- Make multi-truck shipment booking atomic (all pallets or none).
- Replay duplicate booking requests by `Idempotency-Key`; reject key reuse with different payload (`409 IDEMPOTENCY_KEY_REUSED`).
- Find temperature-compatible rescue trucks with deterministic eligibility filters and scoring (distance 40, ETA 30, capacity fit 20, route compatibility 10).
- Prevent concurrent dispatcher approvals from creating duplicate dispatches.
- Expose an operations console and an append-only audit trail.
- Start everything with one Docker Compose command.

Out of scope: authentication, signup, login, JWT, RBAC, payments, notifications, real IoT/ERP, live GPS, paid AI APIs, Kafka, Redis and microservices.

## Features

- Truck management with derived allocated/available pallet capacity.
- Atomic split-shipment booking with deterministic allocation and all-or-nothing rollback.
- Durable idempotent booking endpoint with request hash replay protection.
- Emergency creation (`COOLING_FAILURE`, `TEMPERATURE_BREACH`) with affected cargo discovery and truck status policy.
- Two-stage deterministic rescue planner with reasons, score breakdown, planner version and incomplete-plan marking.
- Conflict-safe rescue approval/rejection with conditional status/version transition.
- Append-only audit log and database-derived dashboard overview.
- Operations console screens: Dashboard overview, Trucks list/create/edit, Bookings list/form, Emergencies list/create, Emergency detail + rescue plan generation, Rescue plan detail approve/reject, Audit log list.
- Health/readiness endpoints, Swagger/OpenAPI documentation, deterministic idempotent seed data, and a PostgreSQL integration test harness (suites are added as booking/rescue phases land).

Detailed behavior lives in `skills/prd-writer/PRD.md`; build guide in `skills/features-writer/FEATURES.md`; API contract in `skills/api-spec-writer/API.md`.

## Tech stack

| Layer    | Choice                                                                                                                 |
| -------- | ---------------------------------------------------------------------------------------------------------------------- |
| Frontend | Next.js 16.5.2 (latest, App Router) + React 19 + TypeScript, TanStack Query, Zustand (shared UI state), Axios, Tailwind CSS v4 with design tokens |
| Backend  | Express 5 + TypeScript strict, Zod, Prisma 6, Winston, tsup                                                            |
| Database | PostgreSQL 16                                                                                                          |
| Tests    | Vitest + Supertest (backend), Vitest + Testing Library (frontend)                                                      |
| Runtime  | Docker Compose (db + backend + frontend + adminer), Next.js standalone server on port 3000                             |
| Tooling  | pnpm, Node 20.9+, TypeScript 5.8 strict                                                                                |

## Folder structure

```text
cold-chain/
├── docker-compose.yml           # postgres + backend + frontend + adminer
├── .env.example                 # root Compose overrides (safe placeholders)
├── README.md                    # evaluator-facing project README
├── git-log.md                   # required original AI agent logs
├── AGENTS.md                    # generated agent rules (source: rules/)
├── rules/                       # shared + scoped guardrails (source of truth)
│   ├── always/                  # workflow, code quality, security/persistence
│   └── scoped/                  # frontend.md, backend.md
├── skills/                      # writer output docs (PRD.md ... DEBUGGING.md)
├── .commandcode/skills/         # skill sources: <name>/SKILL.md
├── scripts/sync-agent-rules.sh  # regenerates AGENTS adapters from rules and skills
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

Prerequisites: Node 20.9+, a pnpm version compatible with lockfile v9, and Docker Desktop (PostgreSQL 16 runs from the `postgres:16-alpine` image via `docker compose up -d db`). Full guide: `skills/setup-guide-writer/SETUP.md`.

Start the Docker PostgreSQL service:

```bash
docker compose up -d db
```

For host-run backend development, keep `DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public` in ignored `backend/.env`; Compose injects the internal `@db:5432` URL automatically. Never commit `.env` or credentials.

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

Full stack (from repo root): `docker compose up --build` -> web at `http://localhost:3000`, API at `http://localhost:4000`, Swagger UI at `http://localhost:4000/api-docs`, Adminer at `http://localhost:8081`. The backend container runs `prisma migrate deploy` and idempotent seed before serving.

## How to run the project

- **Development without Docker:** start Docker PostgreSQL (`docker compose up -d db`), backend `pnpm dev`, frontend `pnpm dev`.
- **Full stack with Docker:** `docker compose up --build` from repo root.
- **Production-like container check:** use the same Compose command from a clean checkout; verify `GET /health/ready` returns `ready` and open the operations console.

## Configuration and environment variables

Root `.env.example` (Compose defaults; override with a local `.env`; `POSTGRES_PORT` and `ADMINER_PORT` map the local DB/Adminer ports):

```env
POSTGRES_DB=coldchain
POSTGRES_USER=coldchain
POSTGRES_PASSWORD=coldchain
POSTGRES_PORT=5432
API_PORT=4000
WEB_PORT=3000
ADMINER_PORT=8081
```

Backend (`backend/.env.example`):

```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public
CORS_ORIGIN=http://localhost:3000
LOG_LEVEL=info
```

Frontend (`frontend/.env.example`):

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_APP_ENV=development
```

Never commit `.env`, `.env.test`, secrets, credentials or local database volumes. The container entrypoint runs migrations and seed using Compose-injected env; no secrets are baked into images.

## Database setup

Schema/backend guide: `skills/backend-writer/DATABASE.md`. Commands:

```bash
cd backend
pnpm prisma:generate
pnpm prisma:migrate     # local dev migrations
pnpm prisma:deploy      # apply migrations in containers/deploy
pnpm db:seed            # deterministic, idempotent seed
```

Seed data (from `backend/src/seed/seed.ts`):

- `TRUCK-001`: 10 slots, -25..-15°C, AVAILABLE, Dhaka -> Chattogram; seeded with 8 active pallets, leaving 2 free slots for the concurrency scenario.
- `TRUCK-002`: 8 slots, 2..8°C, AVAILABLE, Dhaka -> Chattogram; 4 active pallets.
- `TRUCK-003`: 12 slots, -25..-15°C, AVAILABLE, Dhaka -> Chattogram.
- `TRUCK-004`: 10 slots, 2..8°C, AVAILABLE, Dhaka -> Sylhet.
- `TRUCK-005`: 8 slots, -22..-18°C, MAINTENANCE, Dhaka -> Khulna.
- `SHIP-SEED-1001` (frozen, 8 pallets, BOOKED), `SHIP-SEED-1002` (chilled, 4 pallets, BOOKED), `SHIP-SEED-1003` (frozen, 6 pallets, DRAFT for split booking).

## API summary

Base path `/api`, JSON envelopes `{ data, meta? }` and `{ error: { code, message, details } }`. Full contract and examples: `skills/api-spec-writer/API.md`.

- `GET /health`, `GET /api/health`, `GET /health/ready`
- `GET /api-docs` (Swagger UI), `GET /api-docs.json` (OpenAPI 3.0.3 JSON)
- `GET/POST /api/trucks`, `GET/PATCH /api/trucks/:truckId`
- `POST/GET /api/bookings`, `GET /api/bookings/:bookingId`, `POST /api/bookings/:bookingId/cancel` (requires `Idempotency-Key` on create)
- `POST/GET /api/emergencies`, `GET /api/emergencies/:emergencyId`
- `POST /api/emergencies/:emergencyId/plan`, `GET /api/emergencies/:emergencyId/plans`
- `GET /api/rescue-plans/:rescuePlanId`, `POST /api/rescue-plans/:rescuePlanId/approve`, `POST /api/rescue-plans/:rescuePlanId/reject`
- `GET /api/audit-logs`
- `GET /api/dashboard/overview`

No authentication is implemented; the API is a prototype.

## Usage and example workflow (target acceptance)

1. Start the stack; open the operations console.
2. Review dashboard KPIs derived from seed data; inspect trucks and capacity breakdown.
3. Submit a booking (e.g., `SHIP-SEED-1003`, 6 frozen pallets, -22..-18°C) with an `Idempotency-Key`; observe split allocation on compatible available trucks; replay the same request and confirm no duplicate booking.
4. Submit different payload with the same key; confirm `409 IDEMPOTENCY_KEY_REUSED`.
5. Create a `COOLING_FAILURE` emergency for a truck carrying active cargo; review affected shipments; generate a rescue plan.
6. In rescue plan detail, review eligible/rejected candidates with reasons and scores; approve or reject; on concurrent approval, only one succeeds and one receives `409 RESCUE_PLAN_ALREADY_PROCESSED`.
7. Review the audit log for all actions.

Demo scenarios A–G and acceptance criteria: `skills/prd-writer/PRD.md` — `12. Demo Scenarios (Acceptance)`.

## Verification and checks

`pnpm check` runs `typecheck`, `lint`, `format:check` and `test` in frontend, and `typecheck`, `format:check` and `test` in backend; it does not run `pnpm build`, so run the explicit set too (and review `frontend/skill-docs/13-review-checklist.md` for frontend structure/token rules):

```bash
cd backend && pnpm typecheck && pnpm format:check && pnpm test && pnpm build
cd frontend && pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build
scripts/sync-agent-rules.sh --check    # from repo root when rules/skills changed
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
- Rescue scoring is a deterministic heuristic (`heuristic-v1`), not a trained AI model.
- No real dispatch-provider integration; approval records the prototype dispatch state.
- Single PostgreSQL database and modular monolith deployment.
- Feature services still being implemented after the documentation/setup phase (routes may return `501 NOT_IMPLEMENTED` until complete).
- No CI/CD pipeline or observability stack configured yet.

## Contributing guidelines

- Read `AGENTS.md`, `rules/`, and the relevant docs before editing; read existing files first.
- Stay within assignment scope; do not invent endpoints/fields/states/screens.
- Keep TypeScript strict with no `any`; validate external input with Zod; use standard envelopes and documented error codes.
- Backend feature pattern: router/controller/validation/service/model/types under `backend/src/features/<feature>/`; business invariants in services/DB transactions.
- Frontend layer rules: one-way imports `styles/tokens -> atoms -> molecules -> organisms -> templates -> pages`; `services/http` is the only network layer; Tailwind CSS v4 token utilities only (no `.module.css` files, no arbitrary hex); update component/service registries/docs in the same change.
- Tests: concurrency/transaction behavior verified against PostgreSQL; unit tests for domain helpers and planner. Run all checks before claiming done.
- English only in repository content; never commit secrets or edit generated agent adapters by hand.

## Roadmap / future improvements

- Complete booking engine, idempotency, emergency creation and rescue planner/approval phases.
- Wire all operations console screens to the real backend with full loading/empty/error/conflict states.
- Expand PostgreSQL integration tests for all seven demo scenarios; add CI.
- Future (out of scope for MVP): auth/RBAC, real IoT/ERP and GPS routing integrations, idempotent dispatch provider integration, observability stack.

## License

Interview assignment prototype. No production warranty; third-party trademarks and assets remain the property of their owners.
