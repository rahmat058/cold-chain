# ColdChain Pro — System Architecture (skills/architecture-writer/ARCHITECTURE.md)

> Technical source of truth for how ColdChain Pro is built. Derived from `skills/prd-writer/PRD.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`, `skills/plan-writer/PLAN.md`, `rules/`, `frontend/skill-docs/`, and `backend/README.md`.

## 1. Architectural Goals and Constraints

- TypeScript ecosystem for frontend and backend.
- One-command startup from a clean checkout: `docker compose up --build`.
- Core correctness over feature breadth: capacity, atomic split booking, concurrency locking, durable idempotency, deterministic rescue planning, conflict-safe approvals.
- Keep the prototype a deterministic modular monolith with one PostgreSQL database and a Redis read-response cache.
- Explicitly out of scope: authentication, RBAC, microservices, Kafka/message brokers, paid AI APIs, real ERP/IoT/GPS, external notification providers (beyond the local MailHog booking-confirmation and rescue-dispatch emails), payments.
- Local rescue planning is a deterministic heuristic engine assisted by an offline, rule-based triage summary boundary; it is not a trained model or external LLM/paid API. Redis Stack caches read-only `/api/v1` GET responses only; no message queue is used for the synchronous transactional core. The only external side effects are the best-effort local MailHog booking-confirmation and rescue-dispatch emails.

## 2. Recommended Tech Stack and Reasoning

| Layer    | Choice                                                                                                                                            | Reason                                                                                                                                                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | Next.js 16.5.2 (latest, App Router) + React 19 + TypeScript, TanStack Query, Zustand (shared UI state), Tailwind CSS v4 with design tokens, Axios | App Router routing, fast dev/build, strict typing, clear service boundary, query caching/invalidation, small shared UI state for badges/shell, Next.js Docker runtime.                                                                  |
| Backend  | Node.js (>=20), Express 5 + TypeScript strict, Zod, Prisma 6, Winston, tsup (ESM)                                                                 | Minimal reliable HTTP layer, explicit validation at boundary, transactional ORM access, structured logging, single small bundle.                                                                                                        |
| Database | PostgreSQL 16                                                                                                                                     | Row-level locking (`SELECT ... FOR UPDATE`), real transactional concurrency, strong constraints and indexes. Required for concurrency tests; SQLite/mocks are not acceptable substitutes.                                               |
| Cache    | Redis Stack (`redis/redis-stack`) + RedisInsight                                                                                                  | Server-side cache-aside for read-only `/api/v1` GET responses with TTL + version invalidation; web dashboard for inspecting cache keys; reads bypass to PostgreSQL when Redis is unavailable.                                           |
| Mail     | MailHog (`mailhog/mailhog`, SMTP 1025, UI 8025) + nodemailer                                                                                      | Best-effort local booking-confirmation email after a new `CONFIRMED` booking commits and rescue-dispatch email after a complete plan transitions to `DISPATCHED`; never retried, never fails the operation, no external email provider. |
| Tests    | Vitest + Supertest (backend), Vitest + Testing Library (frontend)                                                                                 | Shared TS tooling, HTTP-level API tests, React component tests.                                                                                                                                                                         |
| Runtime  | Docker Compose (db + redis + backend + frontend + pgadmin + mailhog dev targets)                                                                  | Single-command evaluation startup with health checks, migrations and seed; backend health gates frontend startup.                                                                                                                       |

## 3. System Overview

```mermaid
flowchart LR
  Browser["Operations Console\nNext.js (latest) + React 19"] -->|"HTTP JSON /api"| API["Express API\nTypeScript"]
  API -->|"Prisma transactions"| DB[("PostgreSQL 16")]
  API -->|"Cache-aside GET responses"| REDIS[("Redis Stack read cache\n+ RedisInsight UI")]
  API -->|"Best-effort booking + rescue dispatch email"| MAILHOG[("MailHog\nSMTP 1025 / UI 8025")]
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
          -> cache middleware (GET reads from Redis, version-invalidated after mutations)
          -> feature router -> controller (Zod) -> service (invariants, tx, locks)
              -> model -> Prisma -> PostgreSQL
          -> shared http/error/idempotency/cache/retry helpers
```

Only `frontend/src/services/http` talks over the network. Components/pages call domain services (`services/<domain>/<domain>.service.ts`), never HTTP directly. A mock can be swapped in the service layer, but final UI mutations must call the real backend.

## 4. Frontend Architecture

- **Layering (one direction):** `styles/tokens -> atoms -> molecules -> organisms -> templates -> pages`. Lower layers never import higher layers; pages never import pages.
- **Naming:** `X.Component.tsx`, `X.Layout.tsx`, `X.Types.ts`, `X.Tests.ts`, `X.Services.ts`, `X.Service.ts`, `X.Utils.ts`; lowercase layer folders; PascalCase component folders. No CSS Module/stylesheet files.
- **Barrels/imports:** every folder has `index.ts`; cross-layer imports use `@/`; relative imports stay within a folder.
- **Data flow:** page/component -> page `X.Services.ts` -> `services/<domain>/<domain>.service.ts` -> `services/http/http.service.ts` -> backend. Mutations refresh TanStack Query data after success.
- **State:** server state via TanStack Query; shared global UI state (notification alert badge count) via a small Zustand store under `frontend/src/store/` read through `src/hooks/useX/`; simple form/UI state local to the screen or its hook. No React code in `services/`, `utils/`, `store/`.
- **Styling:** Tailwind CSS v4 utility classes mapped from `@theme` design tokens in `src/styles/globals.css`; no `*.module.css` files or arbitrary hex/spacing; use `cn()` from `src/utils/ClassNames.Utils.ts`; `frontend/skill-docs/13-review-checklist.md` verifies structure/token discipline.
- **Screens:** Dashboard overview, Trucks list/create/edit, Bookings list/form (editable Idempotency-Key), Emergencies list/create (create-mode Idempotency-Key), Emergency detail + rescue generation, Rescue plan detail approve/reject + local triage assistant, Audit log list. No auth screens.
- **Routing/state note:** Next.js latest App Router entries live at `frontend/src/app/` (`layout.tsx` providers wrapper, route `page.tsx` entries) and render page folders under `src/components/pages/`; all operations screens are wired to real services. No react-router; TanStack Query owns server state and Zustand is limited to small shared UI state.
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

- `src/shared/`: `error.ts` (typed `AppError` + one error middleware + 404 handler), `http.ts` (success envelope), `async.ts` (async error propagation), `pagination.ts` (bounded pagination), `idempotency.ts` (canonical hashing/key handling), `idempotencyStore.ts` (scoped durable claim/replay/complete helpers), `cache.ts` (Redis cache helper: TTL JSON get/set, versioned keys, invalidation, ping/fallback), `retry.ts` (bounded retries for known transient PostgreSQL conflicts), `request.ts` (header/query extraction).
- `src/bootstrap/`: `env.ts` (Zod-validated config), `logger.ts` (Winston), `database.ts` (Prisma client + readiness check), `redis.ts` (Redis v6 client + cache provider registration + readiness), `shutdown.ts` (graceful shutdown), `index.ts`.
- `src/app.ts` assembles Express middleware (helmet, CORS, JSON limit, request-duration logging), mounts `/health`, `/health/ready` and `/api/v1` feature routers, then 404/error handlers.
- `src/server.ts` starts the server and wires shutdown.
- `src/seed/seed.ts` deterministic, idempotent demo data.

Implementation status: all feature services are implemented and covered by unit tests plus real PostgreSQL integration/stress tests; read-only `/api/v1` GET responses use Redis cache-aside caching (`X-Cache: HIT/MISS/BYPASS`) with mutation invalidation, and `/api/v1` responses still send `Cache-Control: no-store`.

## 6. Database Interaction

- Prisma schema in `backend/prisma/schema.prisma`; SQL migrations in `backend/prisma/migrations/` (`0001_init`, `0002_emergency_affected_shipments`, `0003_idempotency_scope`).
- Entities: Truck, TruckTemperatureZone, Shipment, Booking, BookingAllocation, Emergency, RescuePlan, RescueAllocation, IdempotencyRecord, AuditLog. Details in `skills/backend-writer/DATABASE.md`.
- **Capacity accounting:** derived from active `BookingAllocation` rows plus active rescue reservations inside the transaction that locks truck rows. Never store a mutable `availableCapacity` source of truth.
- **Transactions & locks:** PostgreSQL transaction + `SELECT ... FOR UPDATE`; always lock truck IDs in sorted stable order; same order for booking and rescue approval to avoid deadlocks. Re-read status/temperature/capacity after acquiring locks. Bounded retries (`src/shared/retry.ts`, max 3 attempts with jitter) only for safe transient PostgreSQL conflicts (e.g. `P2034`, SQLSTATE `40P01`/`40001`); never retry business `AppError`s.
- **Idempotency:** durable `IdempotencyRecord` keyed by `(scope, key)` with canonical request hash + stored response persisted in the same transaction as creation. Bookings use `scope = BOOKING`; emergency/IoT alert creation uses `scope = EMERGENCY`. Replay same key+payload returns stored response; same key+different payload returns `409 IDEMPOTENCY_KEY_REUSED`; concurrent same-key requests serialize on the unique row. Never an in-memory map.
- **Caching / queueing:** Redis Stack caches read-only `/api/v1` GET responses via `src/shared/cache.ts` (default TTL 60s from `REDIS_CACHE_TTL_SECONDS`, key format `coldchain:cache:v<version>:http:<originalUrl>`, `X-Cache: HIT|MISS|BYPASS`). Every successful mutating `/api/v1` response increments `coldchain:cache:version` before responding, invalidating all cached reads; errors are never cached. Redis outage degrades to bypass/PostgreSQL. Capacity, idempotency and rescue decision state is authoritative and always read inside PostgreSQL locking transactions — never from Redis. `/api/v1` responses keep `Cache-Control: no-store` so browsers do not hold local copies; TanStack Query is the UI cache. RedisInsight (`http://localhost:8001`) provides a web dashboard for cache keys. No BullMQ/Kafka/message queue: the only external side effects are the best-effort local MailHog booking-confirmation and rescue-dispatch emails below; a queue would only be added later with real external side effects (e.g. durable outbox for dispatch/webhooks).
- **Booking confirmation email:** after `POST /api/v1/bookings` commits a newly created `CONFIRMED` booking, `bookings.mail.ts` formats a plain-text confirmation and `src/bootstrap/mail.ts` sends it through the nodemailer SMTP transport to `BOOKING_CONFIRMATION_TO` from `MAIL_FROM` using `MAIL_ENABLED`, `SMTP_HOST` and `SMTP_PORT`. Delivery is best-effort: failures log a warning and never fail/retry the booking; idempotent replays, rollbacks, `PATCH`, cancel and seed paths send no email. Compose routes SMTP to MailHog (`mailhog:1025`, UI `http://localhost:8025`).
- **Rescue dispatch email:** after `POST /api/v1/rescue-plans/:rescuePlanId/execute` commits a complete approved plan as `DISPATCHED`, `rescue.mail.ts` formats a plain-text dispatch email and `src/bootstrap/mail.ts` sends it to `RESCUE_DISPATCH_TO` from `MAIL_FROM` using the same SMTP settings. Delivery is best-effort: failures log a warning and never fail/retry the execution; rejected, incomplete, failed, duplicate and concurrent-losing requests send no email.
- **Rescue transfers:** approval atomically transitions plan (`PENDING_APPROVAL` + matching `revision`), revalidates candidates, releases/transfers source allocation quantity and creates destination reservations with no double counting (`sourceAllocationId` links source booking allocation), writes audit events, commits.
- **Audit:** append-only through application code; entity type/id polymorphic reference, structured metadata, no secrets/personal data.

## 7. API Architecture

- Base path `/api/v1` (health at `/health`); JSON content type; ISO 8601 UTC dates; Celsius temperatures; UUID IDs; positive integer pallet counts; Zod validation at HTTP boundary.
- Standard success `{ "data": ..., "meta"?: ... }`; standard error `{ "error": { "code", "message", "details" } }`.
- Documented error codes/statuses from `skills/api-spec-writer/API.md`; no invented client-facing codes except scaffold-only `NOT_IMPLEMENTED` until implemented.
- Health: `GET /health`, `GET /health/ready` (checks PostgreSQL readiness and reports `redis: "up" | "down"`).
- Interactive docs: Swagger UI at `GET /api-docs` and OpenAPI 3.0.3 JSON at `GET /api-docs.json` (`backend/src/docs/`).
- Feature routes: `/api/v1/trucks` (+ slots), `/api/v1/trucks/:truckId/telemetry`, `/api/v1/bookings`, `/api/v1/disruptions` (+ rescue-plan generate/list), `/api/v1/rescue-plans/:rescuePlanId` (+ approve/execute/reject), `/api/v1/audit-logs`, `/api/v1/dashboard/overview`, `/api/v1/search`, `/api/v1/simulations/*`.
- `POST /api/v1/bookings` sends a best-effort local MailHog confirmation email for a newly created `CONFIRMED` booking; transport failures never alter the `201` response and idempotent replays do not resend.
- `POST /api/v1/rescue-plans/:rescuePlanId/execute` sends a best-effort local MailHog dispatch email for a complete approved plan transitioning to `DISPATCHED`; transport failures never alter the `200` response, retries do not resend, and rejected/failed/duplicate requests send none.
- Pagination bounded (default 20, max 100); filters per resource.
- No authentication headers or authorization layers. Never trust client-supplied capacity, totals, scores, eligibility or allocations; recompute server-side.
- Full contract and examples: `skills/api-spec-writer/API.md`.

## 8. Authentication / Authorization

None. Authentication, signup, login, JWT, RBAC and user management are explicitly out of scope. The UI may send an actor/dispatcher label for audit attribution, but it is not a security control. All invariants must be enforced by backend and database; the UI is not a trust boundary.

## 9. External Services and AI Architecture

- No external services: no ERP, IoT, live GPS/traffic, payments, external notification providers, cloud storage, analytics or paid LLM APIs. Local MailHog booking-confirmation and rescue-dispatch emails are the only notification side effects.
- No autonomous runtime agents and no MCP servers. Rescue planning is a hybrid of a deterministic heuristic engine plus a local AI-assisted triage boundary:
  - Module `rescue.planner.ts` declares constants `PLANNER_VERSION = "heuristic-v1"` and `PLANNER_WEIGHTS = { distance: 40, eta: 30, capacityFit: 20, routeCompatibility: 10 }`.
  - Stage A eligibility filters first; Stage B normalization/scoring only on eligible candidates; tie-breaks deterministic; missing location/ETA uses a documented neutral policy and exposes limitation.
  - Incomplete rescue plans are marked incomplete and cannot be approved as complete.
  - Module `rescue.triage.ts` implements `localTriageAssistant` (provider `local-heuristic`, version `local-triage-v1`): an offline, rule-based decision-support boundary that emits an advisory `assistant` summary, recommendation (`READY_FOR_REVIEW | INCOMPLETE_RESCUE | NO_AFFECTED_CARGO`), risk flags and candidate notes from the deterministic draft. It cannot alter eligibility, weights, ordering, proposed pallets or completeness; it works locally without a paid API key and is replaceable by another local provider without changing those guarantees.
- Coding-agent support is documentation/rule based only (see `skills/agents-writer/AGENTS.md`); agents interact with the repo, not as runtime services.

## 10. Environment Configuration

| Variable                  | Where                 | Default / example                                                         | Purpose                                                                                                                                          |
| ------------------------- | --------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `POSTGRES_DB`             | root `.env` (Compose) | `coldchain`                                                               | Database name                                                                                                                                    |
| `POSTGRES_USER`           | root `.env`           | `coldchain`                                                               | Database user                                                                                                                                    |
| `POSTGRES_PASSWORD`       | root `.env`           | `coldchain` (placeholder only)                                            | Database password                                                                                                                                |
| `API_PORT`                | root `.env`           | `4000`                                                                    | Host API port                                                                                                                                    |
| `WEB_PORT`                | root `.env`           | `3000`                                                                    | Host web port                                                                                                                                    |
| `POSTGRES_PORT`           | root `.env` (Compose) | `5432`                                                                    | Host DB port                                                                                                                                     |
| `PGADMIN_EMAIL`           | root `.env` (Compose) | `admin@example.com`                                                       | pgAdmin login email (local placeholder)                                                                                                          |
| `PGADMIN_PASSWORD`        | root `.env` (Compose) | `admin`                                                                   | pgAdmin login password (local placeholder)                                                                                                       |
| `PGADMIN_PORT`            | root `.env` (Compose) | `5050`                                                                    | Host pgAdmin dashboard port                                                                                                                      |
| `REDIS_PORT`              | root `.env` (Compose) | `6379`                                                                    | Host Redis Stack port                                                                                                                            |
| `REDIS_UI_PORT`           | root `.env` (Compose) | `8001`                                                                    | Host RedisInsight dashboard port                                                                                                                 |
| `MAILHOG_SMTP_PORT`       | root `.env` (Compose) | `1025`                                                                    | Host MailHog SMTP port                                                                                                                           |
| `MAILHOG_UI_PORT`         | root `.env` (Compose) | `8025`                                                                    | Host MailHog web UI port                                                                                                                         |
| `NODE_ENV`                | `backend/.env`        | `development`                                                             | Runtime mode                                                                                                                                     |
| `PORT`                    | `backend/.env`        | `4000`                                                                    | API listen port                                                                                                                                  |
| `DATABASE_URL`            | `backend/.env`        | `postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public` | PostgreSQL connection URL consumed by Prisma from Docker Compose PostgreSQL image (`postgres:16-alpine`); Compose injects internal `db` host URL |
| `REDIS_URL`               | `backend/.env`        | `redis://localhost:6379`                                                  | Redis Stack URL for read-response cache; Compose injects `redis://redis:6379`                                                                    |
| `REDIS_CACHE_TTL_SECONDS` | `backend/.env`        | `60`                                                                      | TTL for cached read-only `/api/v1` GET responses (1–3600)                                                                                        |
| `CORS_ORIGIN`             | `backend/.env`        | `http://localhost:3000`                                                   | Comma-separated browser allowlist                                                                                                                |
| `LOG_LEVEL`               | `backend/.env`        | `info`                                                                    | `error`/`warn`/`info`/`http`/`debug`                                                                                                             |
| `MAIL_ENABLED`            | `backend/.env`        | `false` (Compose sets `true`)                                             | Enables best-effort booking-confirmation and rescue-dispatch email delivery                                                                      |
| `SMTP_HOST`               | `backend/.env`        | `localhost` (Compose uses `mailhog`)                                      | SMTP host for MailHog                                                                                                                            |
| `SMTP_PORT`               | `backend/.env`        | `1025`                                                                    | MailHog SMTP port                                                                                                                                |
| `MAIL_FROM`               | `backend/.env`        | `no-reply@coldchain.local`                                                | Confirmation and dispatch email sender                                                                                                           |
| `BOOKING_CONFIRMATION_TO` | `backend/.env`        | `ops@coldchain.local`                                                     | Configured inbox for booking-confirmation email                                                                                                  |
| `RESCUE_DISPATCH_TO`      | `backend/.env`        | `ops@coldchain.local`                                                     | Configured inbox for rescue-dispatch email                                                                                                       |
| `NEXT_PUBLIC_API_URL`     | `frontend/.env`       | `http://localhost:4000`                                                   | API base URL consumed by `services/http/http.config.ts`                                                                                          |
| `NEXT_PUBLIC_APP_ENV`     | `frontend/.env`       | `development`                                                             | Frontend env value validated once in `config/env.ts`                                                                                             |

Secrets and connection strings live in environment variables only. Keep `.env.example` files updated with safe placeholders; never commit real `.env` files, `.env.test`, credentials or database volumes.

## 11. Error Handling and Logging

- One typed `AppError` plus one Express error middleware (`src/shared/error.ts`); 404 handler for unknown routes.
- Stable error envelope and documented HTTP statuses. Never return stack traces, SQL, secrets or raw database/node errors to clients.
- Validation errors are 400 `VALIDATION_ERROR`; business conflicts use documented 409/422 codes.
- Request logging records method, URL, status, duration; structured Winston logger with configurable `LOG_LEVEL`. Never log credentials or sensitive payloads.
- Transaction errors are not swallowed; known transient PostgreSQL conflicts are retried with a bounded policy (`src/shared/retry.ts`) only when safe/atomic, and business conflicts are never retried.
- `/api/v1` responses send `Cache-Control: no-store`; Redis caches read-only `/api/v1` GET responses server-side and invalidates them via a version counter on successful mutations. No message queue is used.
- `GET /health/ready` returns `DATABASE_UNAVAILABLE` (503) when PostgreSQL is down and includes `redis: "up" | "down"`; Redis unavailability degrades reads to cache bypass rather than failing requests.
- Frontend services throw typed errors; pages show error views/plain-language conflicts and refresh data on mutation errors/conflicts.

## 12. Security Boundaries

- No auth by design; still validate every external input (Zod) and reject unknown fields where practical.
- Payload size limited (`express.json({ limit: "100kb" })`), `helmet`, explicit CORS allowlist, `x-powered-by` disabled.
- Never trust client-supplied totals, capacity, scores, eligibility, actor trust or allocations; recompute critical values server-side.
- Idempotency and capacity live in PostgreSQL; no in-memory source of truth. Redis holds only short-lived read-response cache entries and is invalidated on every successful mutation.
- Audit entries append-only, no secrets or unnecessary personal data.
- No destructive git/filesystem actions by agents without approval; no commits unless requested; repo content/docs/comments in English.
- Docker volumes/env files excluded from commits; `.env.example` holds only safe placeholders.

## 13. Testing Approach

- **Unit tests:** temperature compatibility, capacity calculation, allocation distribution, planner eligibility/scoring/tie-breaks, local triage assistant determinism/guardrails, retry helper predicate/attempts, Redis cache helper get/set/version/fallback, booking and rescue dispatch mail formatting/send/fallback, canonical hashing, state transitions, error/pagination/idempotency helpers.
- **Integration tests against real PostgreSQL:** booking creation, split allocation, rollback, idempotency replay/reuse, concurrent/stress last-slot booking, booking confirmation email delivery/failure/dedup, emergency creation with scoped idempotency (replay, misuse, concurrent retries, rollback), rescue planning + triage assistant, concurrent/stress approvals, rescue dispatch email delivery/failure/dedup on retry and concurrent approvals, competing plans with spare capacity, duplicate-reservation prevention, and cache middleware HIT/MISS + mutation invalidation + bypass tests.
- **No SQLite/mocks for concurrency/transaction tests; no in-memory idempotency/capacity; no mock final backend.**
- Backend checks: `pnpm typecheck`, `pnpm test`, `pnpm build` in `backend/`.
- Frontend checks: `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` in `frontend/`, plus the structure/token rules in `frontend/skill-docs/13-review-checklist.md`.
- Full guide: `skills/testing-writer/TESTING.md`. Do not claim a feature works unless actually run and verified.

## 14. Deployment Approach

- `docker compose up --build` from repo root starts PostgreSQL 16 (`db` with healthcheck), Redis Stack (`redis` with RedisInsight on port 8001, append-only persistence and `redis-cli ping` healthcheck), backend (`dev` target with bind mount; waits for `db`/`redis`/`mailhog`, runs `prisma generate/deploy` + idempotent seed + `pnpm dev`, exposes `/health/ready` healthcheck), frontend (`dev` target with `NEXT_PUBLIC_API_URL` build arg/config, waits for backend healthy, `next dev` on port 3000 mapped to `WEB_PORT`), pgAdmin (`dpage/pgadmin4:latest`, port 80 mapped to `PGADMIN_PORT` default 5050; login from `PGADMIN_EMAIL`/`PGADMIN_PASSWORD`, server `db`), and MailHog (`mailhog/mailhog:latest`, SMTP 1025 mapped to `MAILHOG_SMTP_PORT`, UI 8025 mapped to `MAILHOG_UI_PORT`).
- Production Docker stages still exist in the app Dockerfiles; `backend/docker-entrypoint.sh` runs `prisma migrate deploy` and the idempotent seed before compiled `dist/server.js`; see `backend/Dockerfile` and `frontend/Dockerfile`.
- Root `.env.example` documents Compose overrides (`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `API_PORT`, `WEB_PORT`, `PGADMIN_EMAIL`, `PGADMIN_PASSWORD`, `PGADMIN_PORT`, `REDIS_PORT`, `REDIS_UI_PORT`, `MAILHOG_SMTP_PORT`, `MAILHOG_UI_PORT`); never commit real `.env`. Compose loads `backend/.env` and `frontend/.env` via `env_file` (optional when absent) and overrides only container-network URLs and mail host/port (`mailhog:1025`).
- Verify clean-start behavior from an empty volume; health at `GET http://localhost:4000/health` and `GET /health/ready` (reports `redis: up`), Swagger UI at `http://localhost:4000/api-docs`, pgAdmin at `http://localhost:5050`, RedisInsight at `http://localhost:8001`, MailHog at `http://localhost:8025`. Verify repeated GET responses show `X-Cache: MISS` then `HIT`, a mutation increments `coldchain:cache:version`, and a new booking sends one MailHog confirmation while a replay sends none.
- Production note: prototype has no auth/TLS/backup/monitoring stack; it is an interview prototype, not a hardened production deployment.

## 15. Folder Structure

```text
cold-chain/
├── docker-compose.yml            # postgres + redis-stack + backend + frontend + pgadmin + mailhog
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

**MVP (build now):** modular monolith, two services + one Postgres + Redis read cache, Next.js console, deterministic planner + local triage assistant, Docker Compose. Do not introduce Kafka/message queues, microservices, paid APIs or authoritative server caches for capacity/idempotency/rescue state.

**Future (not in scope, documented only):** authentication/RBAC, real ERP/IoT ingestion, live GPS/routing APIs for true ETA, separate dispatch service with idempotent external side effects, read replicas/advanced caching, observability stack, CI/CD pipeline, separation of capacity ledger/rescue holds with expiry. Any future addition must preserve existing invariants and update docs in the same change. A durable outbox/queue is deferred until real external side effects exist; caches must never be used for authoritative capacity/allocation checks.
