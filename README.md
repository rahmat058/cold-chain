# ColdChain Pro — RajTech Cold-Chain Cargo Capacity & Emergency Re-allocation Platform

## Quick start

```bash
docker compose up --build
```

Open the operations console at `http://localhost:3000`. The API is at `http://localhost:4000` with health at `http://localhost:4000/health` and interactive API documentation (Swagger UI) at `http://localhost:4000/api-docs` (OpenAPI JSON at `http://localhost:4000/api-docs.json`).

> The backend feature APIs (trucks, atomic bookings with durable idempotency, emergencies, deterministic rescue planning, concurrent-safe approvals, audit log and dashboard overview) are implemented and covered by unit and real PostgreSQL integration tests. The frontend domain service layer is aligned with the API contract; the operations console currently ships the live dashboard screen, while the remaining screens are still to wire.

## Run the stack

Once the images are built (`cold-chain-backend`, `cold-chain-frontend`, `postgres:16-alpine`), start the backend, frontend and database with Compose from the repository root:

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
- Swagger UI: `http://localhost:4000/api-docs`
- PostgreSQL dashboard (Adminer): `http://localhost:8081`

| Service              | URL                              | Purpose                                         |
| -------------------- | -------------------------------- | ----------------------------------------------- |
| Frontend             | `http://localhost:3000`          | Operations console                              |
| Backend API          | `http://localhost:4000`          | REST API                                        |
| Health check         | `http://localhost:4000/health`   | API liveness                                    |
| Swagger UI           | `http://localhost:4000/api-docs` | Interactive API documentation                   |
| PostgreSQL dashboard | `http://localhost:8081`          | Adminer — inspect tables and verify seeded data |

Adminer login: System `PostgreSQL`, Server `db`, Username `coldchain`, Password `coldchain`, Database `coldchain`. After login, open tables such as `Truck` (5 seeded rows), `Shipment` (3), and `BookingAllocation` (2 active) to confirm the database was seeded.

You can also verify data from the terminal:

```bash
docker compose exec db psql -U coldchain -d coldchain -c "\dt"
docker compose exec db psql -U coldchain -d coldchain -c 'SELECT * FROM "Truck";'
```

Useful commands:

```bash
docker compose logs -f      # follow logs for all services
docker compose down         # stop containers, keep the database volume
docker compose down -v      # stop containers and remove the database volume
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
- Replay duplicate booking requests by `Idempotency-Key`; reject key reuse with a different payload.
- Find temperature-compatible rescue trucks with deterministic eligibility and scoring.
- Prevent concurrent dispatcher approvals from creating duplicate dispatches.
- Expose an operations console and an append-only audit trail.
- Start everything with one Docker Compose command.

Out of scope: authentication, signup, login, JWT, RBAC, payments, notifications, real IoT/ERP, live GPS, paid AI APIs, Kafka, Redis and microservices.

## Tech stack

| Layer    | Choice                                                                                                          |
| -------- | --------------------------------------------------------------------------------------------------------------- |
| Frontend | Next.js 16.5.2 (latest, App Router) + React 19 + TypeScript, TanStack Query, Tailwind CSS v4 with design tokens |
| Backend  | Express 5 + TypeScript, Zod, Prisma 6, Winston, tsup                                                            |
| Database | PostgreSQL 16                                                                                                   |
| Tests    | Vitest, Supertest (backend), Testing Library (frontend)                                                         |
| Runtime  | Docker Compose from the repo root                                                                               |

## Folder structure

```text
cold-chain/
├── docker-compose.yml       # postgres + backend + frontend + adminer
├── .env.example             # root Compose overrides (safe placeholders)
├── AGENTS.md                # generated agent rules (source: rules/)
├── rules/                   # shared + scoped guardrails (single source of truth)
├── skills/                  # skills: <name>/SKILL.md + writer output docs (PRD.md, ...)
├── scripts/sync-agent-rules.sh  # regenerates AGENTS adapters and skills copies
├── git-log.md               # required original AI agent logs
├── frontend/
│   ├── skill-docs/          # Next.js/frontend guardrails (01..14 docs, design-system-writer DESIGN + assets, templates)
│   ├── src/                 # Next.js App Router (app/), styles/tokens, components, services, config, test
│   ├── next.config.ts, vitest.config.ts
│   └── Dockerfile
├── backend/
│   ├── prisma/              # schema.prisma + migrations
│   ├── skill-docs/          # backend README + templates (router, controller, validation, service, model, types, test, checklist)
│   ├── src/                 # bootstrap, shared, features/*, seed
│   ├── tests/               # unit + integration
│   ├── Dockerfile, docker-entrypoint.sh
│   └── README.md
```

## AI coding agents

Agents used to build this project: **Command Code**.

Coding agents read the same rules through the generated `AGENTS.md` adapters and `.commandcode/skills/`. Edit only `rules/` or `skills/<name>/SKILL.md` (and each writer skill's output doc; design `DESIGN.md` + assets live in `frontend/skill-docs/design-system-writer/`), then run:

```bash
scripts/sync-agent-rules.sh
scripts/sync-agent-rules.sh --check
```

## Local development (without Docker)

Prerequisites: Node 20.9+, a pnpm version compatible with lockfile v9, and Docker Desktop (PostgreSQL 16 runs from the `postgres:16-alpine` image via `docker compose up -d db`).

Start the Docker PostgreSQL service first:

```bash
docker compose up -d db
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

Root `.env.example` can override Compose defaults (`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `API_PORT`, `WEB_PORT`, `ADMINER_PORT`).

Backend (`backend/.env.example`): `NODE_ENV`, `PORT`, `DATABASE_URL`, `CORS_ORIGIN`, `LOG_LEVEL`. PostgreSQL is the local Docker Compose `db` service using image `postgres:16-alpine`; host-run backend connects with `DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public`, while Compose injects the internal `@db:5432` URL.

Frontend (`frontend/.env.example`): `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_ENV`.

Never commit a real `.env` file.

## API summary

Base path `/api`, JSON envelopes `{ data, meta? }` and `{ error: { code, message, details } }`. Full contract: `skills/api-spec-writer/API.md`. Interactive Swagger UI: `GET /api-docs`; OpenAPI JSON: `GET /api-docs.json`.

- `GET /health`, `GET /api/health`, `GET /health/ready`
- `GET/POST /api/trucks`, `GET/PATCH /api/trucks/:truckId`
- `POST/GET /api/bookings`, `GET /api/bookings/:bookingId`, `POST /api/bookings/:bookingId/cancel`
- `POST/GET /api/emergencies`, `GET /api/emergencies/:emergencyId`
- `POST /api/emergencies/:emergencyId/plan`, `GET /api/emergencies/:emergencyId/plans`
- `GET /api/rescue-plans/:rescuePlanId`, `POST /api/rescue-plans/:rescuePlanId/approve`, `POST /api/rescue-plans/:rescuePlanId/reject`
- `GET /api/audit-logs`
- `GET /api/dashboard/overview`

## Seed data

`backend/src/seed/seed.ts` is deterministic and idempotent:

- Fleet: TRUCK-001 (10 slots, frozen), TRUCK-002 (8, chilled), TRUCK-003 (12, frozen), TRUCK-004 (10, chilled), TRUCK-005 (8, frozen, MAINTENANCE).
- Shipments: SHIP-SEED-1001 (frozen, 8 pallets, active booking on TRUCK-001), SHIP-SEED-1002 (chilled, 4 pallets, active booking on TRUCK-002), SHIP-SEED-1003 (frozen, 6 pallets, DRAFT for split booking).
- TRUCK-001 has 2 free slots left for the concurrent last-slot scenario.

## Demo scenarios (target acceptance)

A split booking, atomic rollback, concurrent last-slot booking, idempotency replay, idempotency key reuse conflict, cooling failure rescue plan, and conflicting dispatcher approvals. Requirements and acceptance criteria: `skills/prd-writer/PRD.md` and `skills/plan-writer/PLAN.md`.

## Known prototype limitations

No authentication/authorization; no real IoT/ERP; no live GPS or road ETA; deterministic heuristic planner, not a trained AI model; no real dispatch provider; single PostgreSQL database and modular monolith. See `skills/plan-writer/PLAN.md` — `11. Known Prototype Limitations to Disclose`.

## License

Interview assignment prototype. No production warranty; third-party trademarks and assets remain the property of their owners.
