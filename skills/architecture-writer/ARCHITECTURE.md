# ColdChain Pro — System Architecture (skills/architecture-writer/ARCHITECTURE.md)

> Technical source of truth for how ColdChain Pro is built. Derived from `skills/prd-writer/PRD.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`, `skills/plan-writer/PLAN.md`, `rules/`, `frontend/skill-docs/`, and `backend/README.md`.

## 1. Architectural Goals and Constraints

- TypeScript ecosystem for frontend and backend.
- One-command startup from a clean checkout: `docker compose up --build`.
- Core correctness over feature breadth: capacity, atomic split booking, concurrency locking, durable idempotency, deterministic rescue planning, conflict-safe approvals.
- Keep the prototype a deterministic modular monolith with one PostgreSQL database.
- Explicitly out of scope: authentication, RBAC, microservices, Kafka, Redis, paid AI APIs, real ERP/IoT/GPS, notifications, payments.
- Local rescue planning is a deterministic heuristic engine, not an AI/LLM system.

## 2. Recommended Tech Stack and Reasoning

| Layer    | Choice                                                                                                                                            | Reason                                                                                                                                                                                           |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Frontend | Next.js 16.5.2 (latest, App Router) + React 19 + TypeScript, TanStack Query, Zustand (shared UI state), Tailwind CSS v4 with design tokens, Axios | App Router routing, fast dev/build, strict typing, clear service boundary, query caching/invalidation, small shared UI state for badges/shell, single-command Next.js standalone Docker runtime. |
| Backend  | Node.js (>=20), Express 5 + TypeScript strict, Zod, Prisma 6, Winston, tsup (ESM)                                                                 | Minimal reliable HTTP layer, explicit validation at boundary, transactional ORM access, structured logging, single small bundle.                                                                 |
| Database | PostgreSQL 16                                                                                                                                     | Row-level locking (`SELECT ... FOR UPDATE`), real transactional concurrency, strong constraints and indexes. Required for concurrency tests; SQLite/mocks are not acceptable substitutes.        |
| Tests    | Vitest + Supertest (backend), Vitest + Testing Library (frontend)                                                                                 | Shared TS tooling, HTTP-level API tests, React component tests.                                                                                                                                  |
| Runtime  | Docker Compose (db + backend + frontend), Next.js standalone server                                                                               | Single-command evaluation startup with health checks and migrations.                                                                                                                             |

## 3. System Overview

```mermaid
flowchart LR
  Browser["Operations Console\nNext.js (latest) + React 19"] -->|"HTTP JSON /api"| API["Express API\nTypeScript"]
  API -->|"Prisma transactions"| DB[("PostgreSQL 16")]
  subgraph Backend modules
    Trucks[Trucks]
    Bookings[Bookings + Idempotency]
    Emergencies[Emergencies]
    Rescue[Rescue planner + decisions]
    Audit[Audit log]
    Dashboard[Dashboard KPIs]
  end
  API --> Trucks --> DB
  API --> Bookings --> DB
  API --> Emergencies --> DB
  API --> Rescue --> DB
  API --> Audit --> DB
  API --> Dashboard --> DB
```

```text
Browser
  -> Next.js operations console (components -> services -> http.service)
      -> Express API (/api)
          -> feature router -> controller (Zod) -> service (invariants, tx, locks)
              -> model -> Prisma -> PostgreSQL
          -> shared http/error/idempotency helpers
```

Only `frontend/src/services/http` talks over the network. Components/pages call domain services (`services/<domain>/<domain>.service.ts`), never HTTP directly. A mock can be swapped in the service layer, but final UI mutations must call the real backend.

## 4. Frontend Architecture

- **Layering (one direction):** `styles/tokens -> atoms -> molecules -> organisms -> templates -> pages`. Lower layers never import higher layers; pages never import pages.
- **Naming:** `X.Component.tsx`, `X.Layout.tsx`, `X.Types.ts`, `X.Tests.ts`, `X.Services.ts`, `X.Service.ts`, `X.Utils.ts`; lowercase layer folders; PascalCase component folders. No CSS Module/stylesheet files.
- **Barrels/imports:** every folder has `index.ts`; cross-layer imports use `@/`; relative imports stay within a folder.
- **Data flow:** page/component -> page `X.Services.ts` -> `services/<domain>/<domain>.service.ts` -> `services/http/http.service.ts` -> backend. Mutations refresh TanStack Query data after success.
- **State:** server state via TanStack Query; shared global UI state (notification alert badge count) via a small Zustand store under `frontend/src/store/` read through `src/hooks/useX/`; simple form/UI state local to the screen or its hook. No React code in `services/`, `utils/`, `store/`.
- **Styling:** Tailwind CSS v4 utility classes mapped from `@theme` design tokens in `src/styles/globals.css`; no `*.module.css` files or arbitrary hex/spacing; use `cn()` from `src/utils/ClassNames.Utils.ts`; `frontend/skill-docs/13-review-checklist.md` verifies structure/token discipline.
- **Screens:** Dashboard overview, Trucks list/create/edit, Bookings list/form, Emergencies list/create, Emergency detail + rescue generation, Rescue plan detail approve/reject, Audit log list. No auth screens.
- **Routing/state note:** Next.js latest App Router entries live at `frontend/src/app/layout.tsx` (providers wrapper) and `frontend/src/app/page.tsx` (operations shell with local section state -> `MainLayout` -> `Dashboard`); other screens are placeholders awaiting the frontend implementation phase. No react-router; TanStack Query owns server state and Zustand is limited to small shared UI state.
- **Docs:** detailed conventions live in `frontend/skill-docs/` (`01-architecture` through `14-agent-setup`); if summary rules conflict with docs, update both together in one change.

## 5. Backend Architecture

**Pattern:** modular monolith under `backend/src/features/<feature>/`.

Each feature follows the same file pattern:

- `<feature>.router.ts` — wire routes only.
- `<feature>.controller.ts` — parse/validate input via Zod, call service, send `{ data, meta? }`; stay thin.
- `<feature>.validation.ts` — Zod schemas; reject unknown fields where practical.
- `<feature>.service.ts` — business rules, transactions, locking, audit writes.
- `<feature>.model.ts` — Prisma data-access boundary; reusable queries only, avoid over-abstraction.
- `<feature>.types.ts` — module types.

Features: `trucks`, `bookings`, `emergencies`, `rescue`, `audit`, `dashboard`, `health`.

Cross-cutting code:

- `src/shared/`: `error.ts` (typed `AppError` + one error middleware + 404 handler), `http.ts` (success envelope), `async.ts` (async error propagation), `pagination.ts` (bounded pagination), `idempotency.ts` (canonical hashing/key handling), `request.ts` (header/query extraction).
- `src/bootstrap/`: `env.ts` (Zod-validated config), `logger.ts` (Winston), `database.ts` (Prisma client + readiness check), `shutdown.ts` (graceful shutdown), `index.ts`.
- `src/app.ts` assembles Express middleware (helmet, CORS, JSON limit, request-duration logging), mounts `/health`, `/api/health`, and `/api` feature routers, then 404/error handlers.
- `src/server.ts` starts the server and wires shutdown.
- `src/seed/seed.ts` deterministic, idempotent demo data.

Current scaffold status: routes/controllers are wired for the API surface, validation/error envelopes exist, health and seed work; feature service implementations are still stubs (unimplemented services throw `NOT_IMPLEMENTED` / 501) until later phases land.

## 6. Database Interaction

- Prisma schema in `backend/prisma/schema.prisma`; SQL migration in `backend/prisma/migrations/0001_init/migration.sql`.
- Entities: Truck, TruckTemperatureZone, Shipment, Booking, BookingAllocation, Emergency, RescuePlan, RescueAllocation, IdempotencyRecord, AuditLog. Details in `skills/backend-writer/DATABASE.md`.
- **Capacity accounting:** derived from active `BookingAllocation` rows plus active rescue reservations inside the transaction that locks truck rows. Never store a mutable `availableCapacity` source of truth.
- **Transactions & locks:** PostgreSQL transaction + `SELECT ... FOR UPDATE`; always lock truck IDs in sorted stable order; same order for booking and rescue approval to avoid deadlocks. Re-read status/temperature/capacity after acquiring locks. Bounded retries only for safe transient conflicts.
- **Idempotency:** durable unique `IdempotencyRecord.key` + canonical request hash + stored response, persisted in the same transaction as booking. Never an in-memory map. Handle unique-conflict/race safely.
- **Rescue transfers:** approval atomically transitions plan (`PENDING_APPROVAL` + matching `version`), revalidates candidates, releases/transfers source allocation quantity and creates destination reservations with no double counting (`sourceAllocationId` links source booking allocation), writes audit events, commits.
- **Audit:** append-only through application code; entity type/id polymorphic reference, structured metadata, no secrets/personal data.

## 7. API Architecture

- Base path `/api`; JSON content type; ISO 8601 UTC dates; Celsius temperatures; UUID IDs; positive integer pallet counts; Zod validation at HTTP boundary.
- Standard success `{ "data": ..., "meta"?: ... }`; standard error `{ "error": { "code", "message", "details" } }`.
- Documented error codes/statuses from `skills/api-spec-writer/API.md`; no invented client-facing codes except scaffold-only `NOT_IMPLEMENTED` until implemented.
- Health: `GET /health`, `GET /api/health`, `GET /health/ready` (checks DB).
- Interactive docs: Swagger UI at `GET /api-docs` and OpenAPI 3.0.3 JSON at `GET /api-docs.json` (`backend/src/docs/`).
- Feature routes: `/api/trucks`, `/api/bookings`, `/api/emergencies`, `/api/emergencies/:emergencyId/plan`, `/api/emergencies/:emergencyId/plans`, `/api/rescue-plans/:rescuePlanId`, `/api/rescue-plans/:rescuePlanId/approve`, `/api/rescue-plans/:rescuePlanId/reject`, `/api/audit-logs`, `/api/dashboard/overview`.
- Pagination bounded (default 20, max 100); filters per resource.
- No authentication headers or authorization layers. Never trust client-supplied capacity, totals, scores, eligibility or allocations; recompute server-side.
- Full contract and examples: `skills/api-spec-writer/API.md`.

## 8. Authentication / Authorization

None. Authentication, signup, login, JWT, RBAC and user management are explicitly out of scope. The UI may send an actor/dispatcher label for audit attribution, but it is not a security control. All invariants must be enforced by backend and database; the UI is not a trust boundary.

## 9. External Services and AI Architecture

- No external services: no ERP, IoT, live GPS/traffic, payments, notifications, cloud storage, analytics or paid LLM APIs.
- No AI agents at runtime and no MCP servers. Rescue planning is a local deterministic heuristic engine:
  - Module `rescue.planner.ts` declares constants `PLANNER_VERSION = "heuristic-v1"` and `PLANNER_WEIGHTS = { distance: 40, eta: 30, capacityFit: 20, routeCompatibility: 10 }`.
  - Stage A eligibility filters first; Stage B normalization/scoring only on eligible candidates; tie-breaks deterministic; missing location/ETA uses a documented neutral policy and exposes limitation.
  - Incomplete rescue plans are marked incomplete and cannot be approved as complete.
- Coding-agent support is documentation/rule based only (see `skills/agents-writer/AGENTS.md`); agents interact with the repo, not as runtime services.

## 10. Environment Configuration

| Variable              | Where                 | Default / example                                                         | Purpose                                                                                                                                          |
| --------------------- | --------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `POSTGRES_DB`         | root `.env` (Compose) | `coldchain`                                                               | Database name                                                                                                                                    |
| `POSTGRES_USER`       | root `.env`           | `coldchain`                                                               | Database user                                                                                                                                    |
| `POSTGRES_PASSWORD`   | root `.env`           | `coldchain` (placeholder only)                                            | Database password                                                                                                                                |
| `API_PORT`            | root `.env`           | `4000`                                                                    | Host API port                                                                                                                                    |
| `WEB_PORT`            | root `.env`           | `3000`                                                                    | Host web port                                                                                                                                    |
| `POSTGRES_PORT`       | root `.env` (Compose) | `5432`                                                                    | Host DB port                                                                                                                                     |
| `ADMINER_PORT`        | root `.env` (Compose) | `8081`                                                                    | Host Adminer dashboard port                                                                                                                      |
| `NODE_ENV`            | `backend/.env`        | `development`                                                             | Runtime mode                                                                                                                                     |
| `PORT`                | `backend/.env`        | `4000`                                                                    | API listen port                                                                                                                                  |
| `DATABASE_URL`        | `backend/.env`        | `postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public` | PostgreSQL connection URL consumed by Prisma from Docker Compose PostgreSQL image (`postgres:16-alpine`); Compose injects internal `db` host URL |
| `CORS_ORIGIN`         | `backend/.env`        | `http://localhost:3000`                                                   | Comma-separated browser allowlist                                                                                                                |
| `LOG_LEVEL`           | `backend/.env`        | `info`                                                                    | `error`/`warn`/`info`/`http`/`debug`                                                                                                             |
| `NEXT_PUBLIC_API_URL` | `frontend/.env`       | `http://localhost:4000`                                                   | API base URL consumed by `services/http/http.config.ts`                                                                                          |
| `NEXT_PUBLIC_APP_ENV` | `frontend/.env`       | `development`                                                             | Frontend env value validated once in `config/env.ts`                                                                                             |

Secrets and connection strings live in environment variables only. Keep `.env.example` files updated with safe placeholders; never commit real `.env` files, `.env.test`, credentials or database volumes.

## 11. Error Handling and Logging

- One typed `AppError` plus one Express error middleware (`src/shared/error.ts`); 404 handler for unknown routes.
- Stable error envelope and documented HTTP statuses. Never return stack traces, SQL, secrets or raw database/node errors to clients.
- Validation errors are 400 `VALIDATION_ERROR`; business conflicts use documented 409/422 codes.
- Request logging records method, URL, status, duration; structured Winston logger with configurable `LOG_LEVEL`. Never log credentials or sensitive payloads.
- Transaction errors are not swallowed; known transient conflicts may be retried with a bounded policy only when safe/atomic.
- `GET /health/ready` returns `DATABASE_UNAVAILABLE` (503) when PostgreSQL is down.
- Frontend services throw typed errors; pages show error views/plain-language conflicts and refresh data on mutation errors/conflicts.

## 12. Security Boundaries

- No auth by design; still validate every external input (Zod) and reject unknown fields where practical.
- Payload size limited (`express.json({ limit: "100kb" })`), `helmet`, explicit CORS allowlist, `x-powered-by` disabled.
- Never trust client-supplied totals, capacity, scores, eligibility, actor trust or allocations; recompute critical values server-side.
- Idempotency and capacity live in PostgreSQL; no in-memory source of truth.
- Audit entries append-only, no secrets or unnecessary personal data.
- No destructive git/filesystem actions by agents without approval; no commits unless requested; repo content/docs/comments in English.
- Docker volumes/env files excluded from commits; `.env.example` holds only safe placeholders.

## 13. Testing Approach

- **Unit tests:** temperature compatibility, capacity calculation, allocation distribution, planner eligibility/scoring/tie-breaks, canonical hashing, state transitions, error/pagination/idempotency helpers.
- **Integration tests against real PostgreSQL:** booking creation, split allocation, rollback, idempotency replay/reuse, concurrent last-slot booking, emergency creation, rescue planning, concurrent approvals, duplicate-reservation prevention.
- **No SQLite/mocks for concurrency/transaction tests; no in-memory idempotency/capacity; no mock final backend.**
- Backend checks: `pnpm typecheck`, `pnpm test`, `pnpm build` in `backend/`.
- Frontend checks: `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` in `frontend/`, plus the structure/token rules in `frontend/skill-docs/13-review-checklist.md`.
- Full guide: `skills/testing-writer/TESTING.md`. Do not claim a feature works unless actually run and verified.

## 14. Deployment Approach

- `docker compose up --build` from repo root starts PostgreSQL 16 (`db` with healthcheck), backend (builds `./backend`, waits for `db` healthy), frontend (builds `./frontend` with `NEXT_PUBLIC_API_URL` build arg, Next.js standalone server on port 3000 mapped to `WEB_PORT`), and Adminer (`adminer:latest`, port 8080 mapped to `ADMINER_PORT` default 8081) for inspecting the local database.
- Backend startup (`docker-entrypoint.sh`) runs `prisma migrate deploy` and idempotent seed before launching the API; see `backend/Dockerfile` and `frontend/Dockerfile`.
- Root `.env.example` documents Compose overrides (`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `API_PORT`, `WEB_PORT`, `ADMINER_PORT`); never commit real `.env`.
- Verify clean-start behavior from an empty volume; health at `GET http://localhost:4000/health` and `GET /health/ready`, Swagger UI at `http://localhost:4000/api-docs`, Adminer at `http://localhost:8081`.
- Production note: prototype has no auth/TLS/backup/monitoring stack; it is an interview prototype, not a hardened production deployment.

## 15. Folder Structure

```text
cold-chain/
├── docker-compose.yml            # postgres + backend + frontend + adminer
├── .env.example                  # root Compose overrides (safe placeholders)
├── AGENTS.md                    # generated agent rules (source: rules/)
├── rules/                        # shared + scoped guardrails (source of truth)
│   ├── always/                   # workflow, code quality, security/persistence
│   └── scoped/                   # frontend.md, backend.md
├── skills/                       # writer output docs (PRD.md ... DEBUGGING.md)
├── .commandcode/skills/          # skill sources: <name>/SKILL.md
├── scripts/sync-agent-rules.sh(.mjs)  # generates AGENTS/CLAUDE/GEMINI and per-tool skill/agent adapters
├── frontend/
│   ├── skill-docs/               # frontend guardrails (01..14 docs, skills/ + design assets, templates)
│   ├── src/
│   │   ├── app/                  # Next.js App Router (layout.tsx, providers.tsx, page.tsx)
│   │   ├── styles/tokens/        # design tokens + globals.css
│   │   ├── components/           # atoms, molecules, organisms, templates, pages
│   │   ├── services/             # http + domain services
│   │   ├── config/               # env parsing
│   │   └── test/                 # setup + render helper
│   ├── next.config.ts, vitest.config.ts
│   └── Dockerfile
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── src/
│   │   ├── app.ts, server.ts
│   │   ├── bootstrap/
│   │   ├── shared/
│   │   ├── features/            # health, trucks, bookings, emergencies, rescue, audit, dashboard
│   │   └── seed/seed.ts
│   ├── tests/unit, tests/integration
│   ├── skill-docs/               # backend README + templates
│   ├── Dockerfile, docker-entrypoint.sh
│   └── README.md
└── frontend/skill-docs/design-system-writer/assets/  # brand, icons and UI mockup assets
```

## 16. MVP vs Future Scalability

**MVP (build now):** modular monolith, two services + one Postgres, Next.js console, deterministic planner, Docker Compose. Do not introduce Redis, queues, microservices or paid APIs.

**Future (not in scope, documented only):** authentication/RBAC, real ERP/IoT ingestion, live GPS/routing APIs for true ETA, separate dispatch service with idempotent external side effects, read replicas/caching, observability stack, CI/CD pipeline, separation of capacity ledger/rescue holds with expiry. Any future addition must preserve existing invariants and update docs in the same change.
