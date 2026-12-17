# RajTech Cold-Chain API

Express + TypeScript + Prisma + PostgreSQL backend for the RajTech cold-chain cargo capacity and emergency re-allocation platform.

Source of truth for domain and API requirements:

- `../skills/prd-writer/PRD.md`
- `../skills/api-spec-writer/API.md`
- `../skills/backend-writer/DATABASE.md`
- `../skills/plan-writer/PLAN.md`

## Agent rules

This repository keeps shared rules in `../rules/` and syncs them with `../scripts/sync-agent-rules.mjs` into `AGENTS.md` and the nested `frontend/AGENTS.md` and `backend/AGENTS.md`. Read `../AGENTS.md` first. Never hand-edit a generated adapter.

Backend templates and the feature done checklist live in `skill-docs/README.md` and `skill-docs/templates/` (router, controller, validation, service, model, types, test, checklist). Use them with `../rules/scoped/backend.md` and `../skills/backend-feature/SKILL.md`.

## Stack

| Piece      | Choice                                 |
| ---------- | -------------------------------------- |
| Language   | TypeScript (strict)                    |
| HTTP       | Express 5                              |
| Database   | PostgreSQL 16                          |
| ORM        | Prisma 6                               |
| Validation | Zod at the HTTP boundary               |
| Logging    | Winston                                |
| Tests      | Vitest + Supertest                     |
| Build      | tsup (ESM)                             |
| Containers | Dockerfile + root `docker-compose.yml` |

## Folder structure

```text
backend/
├── prisma/
│   ├── schema.prisma        # data model from skills/backend-writer/DATABASE.md
│   └── migrations/          # SQL migrations (prisma migrate)
├── src/
│   ├── server.ts            # bootstrap -> listen -> graceful shutdown
│   ├── app.ts               # Express app, middleware, /health, /api mount
│   ├── bootstrap/           # env (zod), logger, prisma client, shutdown
│   ├── shared/              # error envelope, async handler, pagination, idempotency helpers
│   ├── features/            # one modular feature per folder
│   │   ├── health/          # /health, /health/ready
│   │   ├── trucks/          # router, controller, service, model, validation, types
│   │   ├── bookings/        # idempotent booking engine
│   │   ├── emergencies/     # emergency creation and queries
│   │   ├── rescue/          # deterministic planner + dispatcher decisions
│   │   ├── audit/           # append-only audit log
│   │   └── dashboard/       # database-derived KPI aggregation
│   └── seed/seed.ts         # idempotent demo fleet + shipments + allocations
├── tests/
│   ├── unit/                # shared primitives and route-level tests
│   └── integration/         # real PostgreSQL concurrency/transaction tests
└── Dockerfile
```

Every feature folder follows the same convention: `<name>.router.ts` wires routes, `<name>.controller.ts` validates input and stays thin, `<name>.service.ts` owns business invariants and transactions, `<name>.model.ts` is the Prisma data-access boundary, `<name>.validation.ts` holds Zod schemas, and `<name>.types.ts` holds module types.

## Status

The backend feature APIs are implemented and tested against PostgreSQL: trucks with derived capacity, atomic split booking with durable idempotency, emergency creation with affected cargo and truck-status policy, deterministic two-stage rescue planning, concurrent-safe approval/rejection, append-only audit logs and dashboard overview. Unit and real PostgreSQL integration tests cover the PRD demo scenarios. The frontend domain service layer is aligned with the API contract; operations console screens beyond the dashboard remain to be wired.

## API documentation

Swagger UI is served at `http://localhost:4000/api-docs` (OpenAPI JSON at `http://localhost:4000/api-docs.json`). When running the root Compose stack, Adminer is available at `http://localhost:8081` for inspecting PostgreSQL tables.

## Setup

```bash
cp .env.example .env
pnpm install
pnpm prisma:generate
```

Start PostgreSQL from the Docker image `postgres:16-alpine` (from repo root: `docker compose up -d db`), then:

```bash
pnpm prisma:migrate        # create/apply migrations locally
pnpm db:seed               # idempotent demo data
pnpm dev                   # http://localhost:4000
```

Full stack from the repo root: `docker compose up --build`.

## Scripts

| Command                | Purpose                                     |
| ---------------------- | ------------------------------------------- |
| `pnpm dev`             | tsx watch server                            |
| `pnpm build`           | bundle `server` and `seed` to `dist/`       |
| `pnpm start`           | run compiled server                         |
| `pnpm typecheck`       | `tsc --noEmit`                              |
| `pnpm test`            | Vitest run                                  |
| `pnpm prisma:generate` | generate Prisma client                      |
| `pnpm prisma:migrate`  | `prisma migrate dev`                        |
| `pnpm prisma:deploy`   | `prisma migrate deploy`                     |
| `pnpm db:seed`         | run idempotent seed                         |
| `pnpm check`           | typecheck + format:check + test (not build) |

## Environment variables

| Variable       | Default                       | Notes                                                              |
| -------------- | ----------------------------- | ------------------------------------------------------------------ |
| `NODE_ENV`     | `development`                 | `development` \| `production` \| `test`                            |
| `PORT`         | `4000`                        | API port                                                           |
| `DATABASE_URL` | Docker Compose PostgreSQL URL | PostgreSQL 16 Docker service (`postgres:16-alpine`) connection URL |
| `CORS_ORIGIN`  | `http://localhost:3000`       | comma-separated allowlist                                          |
| `LOG_LEVEL`    | `info`                        | `error` \| `warn` \| `info` \| `http` \| `debug`                   |

## API surface (mounted)

- `GET /health`, `GET /api/health`, `GET /health/ready`
- `GET /api-docs` (Swagger UI), `GET /api-docs.json` (OpenAPI 3.0.3 document)
- `/api/trucks`, `/api/bookings`, `/api/emergencies`, `/api/rescue-plans`, `/api/audit-logs`, `/api/dashboard/overview`

Response and error envelopes follow `../skills/api-spec-writer/API.md`: success is `{ data, meta? }`, errors are `{ error: { code, message, details } }`.

## Non-negotiable backend invariants

- Capacity is derived from active allocation rows, never a stale `availableCapacity` column.
- Booking and rescue approval run in one PostgreSQL transaction with sorted `SELECT ... FOR UPDATE` locks.
- Idempotency is durable in `IdempotencyRecord` with a unique key and canonical request hash.
- Planner filters are deterministic; scoring only runs on eligible candidates.
- No authentication in this prototype, but never trust client-supplied totals, scores, eligibility or capacity.
