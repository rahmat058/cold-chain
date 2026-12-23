# RajTech Cold-Chain API

Express + TypeScript + Prisma + PostgreSQL backend for the RajTech cold-chain cargo capacity and emergency re-allocation platform.

Related documentation:

- [Root README](../README.md) — quick start, Docker Compose and project overview.
- [Frontend README](../frontend/README.md) — operations console routes, emergency detail and rescue decision UI flow.
- Requirement docs: [`../skills/prd-writer/PRD.md`](../skills/prd-writer/PRD.md), [`../skills/api-spec-writer/API.md`](../skills/api-spec-writer/API.md), [`../skills/backend-writer/DATABASE.md`](../skills/backend-writer/DATABASE.md), [`../skills/plan-writer/PLAN.md`](../skills/plan-writer/PLAN.md).

## Agent rules

This repository keeps shared rules in `../rules/`, skills in `../.commandcode/skills/` and subagents in `../.commandcode/agents/`, and syncs them with `../scripts/sync-agent-rules.mjs` into `AGENTS.md`, the nested `frontend/AGENTS.md` and `backend/AGENTS.md`, and the per-tool adapter folders (`.agents/skills/`, `.claude/`, `.cursor/`, `.codex/`, `.gemini/`, `.windsurf/`, `.github/`). Read `../AGENTS.md` first. Never hand-edit a generated adapter.

Backend templates and the feature done checklist live in `skill-docs/README.md` and `skill-docs/templates/` (router, controller, validation, service, model, types, test, checklist). Use them with `../rules/scoped/backend.md` and `../.commandcode/skills/backend-feature/SKILL.md`.

## Stack

| Piece      | Choice                                                                    |
| ---------- | ------------------------------------------------------------------------- |
| Language   | TypeScript (strict)                                                       |
| HTTP       | Express 5                                                                 |
| Database   | PostgreSQL 16                                                             |
| Cache      | Redis Stack (read-response cache, `redis` v6; RedisInsight)               |
| Mail       | MailHog SMTP via nodemailer (best-effort booking + rescue dispatch email) |
| ORM        | Prisma 6                                                                  |
| Validation | Zod at the HTTP boundary                                                  |
| Logging    | Winston                                                                   |
| Tests      | Vitest + Supertest                                                        |
| Build      | tsup (ESM)                                                                |
| Containers | Dockerfile + root `docker-compose.yml`                                    |

## Folder structure

```text
backend/
├── prisma/
│   ├── schema.prisma        # Truck, TruckTemperatureZone, Shipment, Booking, BookingAllocation,
│   │                        # Emergency, RescuePlan, RescueAllocation, IdempotencyRecord, AuditLog
│   └── migrations/          # SQL migrations (prisma migrate)
├── src/
│   ├── server.ts            # bootstrap -> listen -> graceful shutdown
│   ├── app.ts               # Express app, middleware, /health, /api route mounts, Swagger docs
│   ├── bootstrap/           # env.ts (zod), logger.ts (winston), database.ts (Prisma client + readiness),
│   │                        # redis.ts (Redis client, cache bypass), mail.ts (nodemailer SMTP), shutdown.ts, index.ts
│   ├── docs/                # openapi.ts contract + swagger.ts UI/JSON mounting
│   ├── shared/              # cross-cutting primitives owned by no single feature:
│   │   ├── error.ts         # AppError + single error middleware
│   │   ├── http.ts          # success envelope helper
│   │   ├── async.ts         # async handler wrapper
│   │   ├── cache.ts         # Redis response-cache helper, versioned keys, JSON get/set + invalidation
│   │   ├── mail.ts          # best-effort mail client seam (logs failures, never throws/retries)
│   │   ├── locks.ts         # sorted truck row locks (`SELECT ... FOR UPDATE`)
│   │   ├── capacity.ts      # derived capacity from active allocations/reservations
│   │   ├── idempotency.ts   # canonical request hashing
│   │   ├── idempotencyStore.ts # scoped durable claim/replay/complete helpers
│   │   ├── retry.ts         # bounded retry for safe transient PostgreSQL conflicts
│   │   ├── temperature.ts   # zone/range compatibility checks
│   │   ├── routing.ts       # route compatibility / allocation helpers
│   │   ├── pagination.ts, request.ts, numbers.ts
│   ├── features/            # one feature module per folder, each with the same file pattern
│   │   ├── health/          # /health, /api/health, /health/ready
│   │   ├── trucks/          # router, controller, validation, service, model, types (list/get/create/update/delete)
│   │   ├── bookings/        # atomic split booking + durable idempotency + best-effort MailHog confirmation email + update + cancel
│   │   ├── emergencies/     # create, list/detail, PATCH report edit, DELETE, affected cargo, audit
│   │   ├── rescue/          # deterministic planner + local triage assistant, plan history, approve/reject transactions, rescue dispatch mail, plan delete
│   │   ├── search/          # grouped global search across trucks, bookings, emergencies, plans and locations
│   │   ├── audit/           # append-only audit log queries
│   │   └── dashboard/       # database-derived KPI aggregation
│   └── seed/seed.ts         # idempotent demo fleet + shipments + allocations + emergency/plan
├── tests/
│   ├── unit/                # allocation, cache, docs (Swagger contract), health, idempotency, mail, pagination,
│   │                        # planner, retry, temperature and triage unit tests
│   └── integration/         # real PostgreSQL suites: trucks, bookings, bookingMail, emergencies, rescue, rescueMail,
│                            # search, cache + shared helpers.ts (NODE_ENV=test loads local .env.test; see folder README)
├── skill-docs/              # backend README + templates (router, controller, validation, service, model, types, test, checklist)
├── Dockerfile, docker-entrypoint.sh
└── README.md
```

Feature modules follow the same convention where applicable (`health` has only `health.router.ts`; `dashboard` has no validation file): `<name>.router.ts` wires routes, `<name>.controller.ts` validates input and stays thin, `<name>.service.ts` owns business invariants and transactions, `<name>.model.ts` is the Prisma data-access boundary, `<name>.validation.ts` holds Zod schemas, and `<name>.types.ts` holds module types. Cross-cutting helpers live in `src/shared/`; bootstrap lives in `src/bootstrap/`.

## Status

All backend feature APIs are implemented and tested against real PostgreSQL: trucks with derived capacity and full CRUD, atomic split booking with durable idempotency plus detail, edit and cancel, scoped durable idempotency for emergency/IoT alert creation, emergency creation with affected cargo and truck-status policy, emergency report editing and deletion with audit logging, deterministic two-stage rescue planning with a local AI-assisted triage summary, concurrent-safe approval/rejection and rescue-plan deletion, grouped global search, append-only audit logs and dashboard overview. Read-only `/api` GET responses are cached in Redis (default TTL 60 seconds, `X-Cache: HIT/MISS/BYPASS`) using versioned keys and invalidated centrally on successful mutations; `Cache-Control: no-store` is still sent so browsers do not locally cache responses. Critical write transactions use bounded retries for known transient PostgreSQL conflicts, and high-contention booking/approval tests cover stress-scale concurrent requests. The frontend is wired to these endpoints for every operations screen, including the truck and booking detail pages (`GET /api/trucks/:truckId`, `GET /api/bookings/:bookingId`), emergency detail and rescue plan detail decision/triage flows, global search and the shared delete/update flows. The API surface is documented in Swagger/OpenAPI and aligned with the frontend domain services.

## API documentation

Swagger UI is served at `http://localhost:4000/api-docs` (OpenAPI JSON at `http://localhost:4000/api-docs.json`). When running the root Compose stack, pgAdmin is available at `http://localhost:5050` for inspecting PostgreSQL tables, RedisInsight is available at `http://localhost:8001` for inspecting the Redis cache, and MailHog is available at `http://localhost:8025` (SMTP `localhost:1025`) for local booking-confirmation and rescue-dispatch emails. `GET /health/ready` reports PostgreSQL readiness plus `redis: "up" | "down"`; when Redis is unavailable the API keeps serving requests with cache bypass.

## Setup

```bash
cp .env.example .env
pnpm install
pnpm prisma:generate
```

Start PostgreSQL, Redis Stack and MailHog from the Docker images `postgres:16-alpine`, `redis/redis-stack:latest` and `mailhog/mailhog:latest` (from repo root: `docker compose up -d db redis mailhog`), then:

```bash
pnpm prisma:migrate        # create/apply migrations locally
pnpm db:seed               # idempotent demo data
pnpm dev                   # http://localhost:4000
```

If Redis is not running locally, the API still starts and serves reads directly from PostgreSQL with cache bypass (`X-Cache: BYPASS`). Full stack from the repo root: `docker compose up --build`.

## Tests

- `pnpm test` runs all suites; `pnpm test:unit` runs `tests/unit` without external services; `pnpm test:integration` runs `tests/integration` against a running PostgreSQL instance with `NODE_ENV=test` (loads the ignored `backend/.env.test`, falling back to validated defaults when absent).
- Integration suites use real PostgreSQL transactions and row locks for booking/emergency/rescue concurrency, idempotency, rollback, mail delivery/dedup and Redis cache middleware; never SQLite or mocks. See [`tests/integration/README.md`](tests/integration/README.md) for the suite list.
- Unit tests cover allocation/capacity math, the cache helper, Swagger contract, health, idempotency, mail formatting, pagination, planner math, retry, temperature compatibility and the local triage assistant.

## Scripts

| Command                 | Purpose                                                         |
| ----------------------- | --------------------------------------------------------------- |
| `pnpm dev`              | tsx watch server                                                |
| `pnpm build`            | bundle `server` and `seed` to `dist/`                           |
| `pnpm start`            | run compiled server                                             |
| `pnpm typecheck`        | `tsc --noEmit`                                                  |
| `pnpm format`           | Prettier write                                                  |
| `pnpm format:check`     | Prettier check                                                  |
| `pnpm format:root-md`   | format repo markdown (`../**/*.md`, excludes `git-log.md`)      |
| `pnpm test`             | Vitest run (all suites)                                         |
| `pnpm test:unit`        | Vitest unit tests (`tests/unit`)                                |
| `pnpm test:integration` | Vitest integration tests (`tests/integration`, real PostgreSQL) |
| `pnpm prisma:generate`  | generate Prisma client                                          |
| `pnpm prisma:migrate`   | `prisma migrate dev`                                            |
| `pnpm prisma:deploy`    | `prisma migrate deploy`                                         |
| `pnpm db:seed`          | run idempotent seed                                             |
| `pnpm prisma:seed`      | alias of `db:seed`                                              |
| `pnpm check`            | typecheck + format:check + test (not build)                     |

## Environment variables

| Variable                  | Default                       | Notes                                                                                                                        |
| ------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                | `development`                 | `development` \| `production` \| `test`                                                                                      |
| `PORT`                    | `4000`                        | API port                                                                                                                     |
| `DATABASE_URL`            | Docker Compose PostgreSQL URL | PostgreSQL 16 Docker service (`postgres:16-alpine`) connection URL                                                           |
| `REDIS_URL`               | `redis://localhost:6379`      | Redis Stack URL (`redis://redis:6379` inside Compose)                                                                        |
| `REDIS_CACHE_TTL_SECONDS` | `60`                          | TTL for cached read-only `/api` GET responses (1–3600)                                                                       |
| `CORS_ORIGIN`             | `http://localhost:3000`       | comma-separated allowlist                                                                                                    |
| `LOG_LEVEL`               | `info`                        | `error` \| `warn` \| `info` \| `http` \| `debug`                                                                             |
| `MAIL_ENABLED`            | `false`                       | enables SMTP booking-confirmation and rescue-dispatch delivery (code default `false`; `.env.example` and Compose set `true`) |
| `SMTP_HOST`               | `localhost`                   | SMTP host (`mailhog` inside Compose)                                                                                         |
| `SMTP_PORT`               | `1025`                        | MailHog SMTP port                                                                                                            |
| `MAIL_FROM`               | `no-reply@coldchain.local`    | confirmation and dispatch email sender                                                                                       |
| `BOOKING_CONFIRMATION_TO` | `ops@coldchain.local`         | configured inbox for booking confirmation emails                                                                             |
| `RESCUE_DISPATCH_TO`      | `ops@coldchain.local`         | configured inbox for rescue dispatch emails                                                                                  |

## Redis response caching

- `src/bootstrap/redis.ts` creates the `redis` v6 client, connects during bootstrap, invalidates the cache namespace on every `ready` event, and disconnects during graceful shutdown. If Redis is unavailable, the API still starts and every cache operation degrades to a bypass (`X-Cache: BYPASS`).
- `src/shared/cache.ts` stores JSON cache entries with a TTL and a shared version key (`coldchain:cache:version`). Request keys look like `coldchain:cache:v<version>:http:<originalUrl>`.
- In `src/app.ts`, cacheable GET routes under `/api` (except `/api/health*`) return `X-Cache: HIT` when served from Redis and `X-Cache: MISS` when computed from PostgreSQL and then cached. Successful mutating `/api` responses (2xx/3xx) increment the cache version before responding, immediately invalidating all cached reads. Validation/business errors are never cached and never invalidate.
- `/api` responses continue to send `Cache-Control: no-store` so clients/browsers do not keep local copies; Redis is the only server-side read cache. Authoritative capacity, idempotency and rescue approval checks never read from Redis — they always use PostgreSQL row locks inside the transaction.
- Tests: `tests/unit/cache.test.ts` (TTL, JSON parse, versioning, fallback) and `tests/integration/cache.test.ts` (HIT/MISS, mutation invalidation, error caching avoidance, bypass). In Compose, inspect keys through RedisInsight at `http://localhost:8001` or `docker compose exec redis redis-cli KEYS 'coldchain:cache:*'`.

## Booking confirmation and rescue dispatch emails

- `POST /api/bookings` sends a plain-text confirmation email after a newly created `CONFIRMED` booking commits, using `bookings.mail.ts` (message formatter) and the `nodemailer` SMTP transport configured in `src/bootstrap/mail.ts`.
- `POST /api/rescue-plans/:rescuePlanId/approve` sends a plain-text dispatch email after a complete plan transitions to `DISPATCHED` and commits, using `rescue.mail.ts` (message formatter) and the same SMTP transport. Rejected, incomplete, failed, duplicate and concurrent-losing requests send no email.
- Configuration comes from `MAIL_ENABLED`, `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`, `BOOKING_CONFIRMATION_TO` and `RESCUE_DISPATCH_TO`. Compose loads `backend/.env` and overrides `MAIL_ENABLED=true`, `SMTP_HOST=mailhog` and `SMTP_PORT=1025`; host-run development uses `localhost:1025` against `docker compose up -d mailhog`.
- Delivery is best-effort after commit: failures log a warning and the operation still succeeds (`201` booking / `200` approval); there are no retries, idempotent replays (`BOOKING` scope completed) and failed/duplicate approval retries never resend, and `PATCH`, cancel, delete, reject and seed paths do not send email.
- Inspect messages at `http://localhost:8025` (MailHog UI) or `GET http://localhost:8025/api/v2/messages`. Tests: `tests/unit/mail.test.ts`, `tests/integration/bookingMail.test.ts` and `tests/integration/rescueMail.test.ts`.

## API surface (mounted)

- `GET /health`, `GET /api/health`, `GET /health/ready`
- `GET /api-docs` (Swagger UI), `GET /api-docs.json` (OpenAPI 3.0.3 document)
- `/api/trucks`, `/api/bookings`, `/api/emergencies`, `/api/emergencies/:emergencyId/plan`, `/api/emergencies/:emergencyId/plans`, `/api/rescue-plans/:rescuePlanId`, `/api/search`, `/api/audit-logs`, `/api/dashboard/overview`

Key emergency and rescue routes:

- `POST /api/emergencies` — requires `Idempotency-Key`; create a report, apply truck status policy, capture affected cargo and audit (same key + same payload replays stored response; different payload returns `409 IDEMPOTENCY_KEY_REUSED`).
- `GET /api/emergencies` — filtered/paginated list.
- `GET /api/emergencies/:emergencyId` — emergency detail with affected cargo and rescue plans.
- `PATCH /api/emergencies/:emergencyId` — edit `severity`, `description`, `observedTemp` (`null` clears reading).
- `DELETE /api/emergencies/:emergencyId` — delete the emergency with its rescue plans and rescue allocations in one locked transaction (`EMERGENCY_DELETED`; audit logs preserved).
- `POST /api/emergencies/:emergencyId/plan` — deterministic plan generation (`{ strategy: "BALANCED" }`) plus local `local-heuristic · local-triage-v1` assistant summary.
- `GET /api/emergencies/:emergencyId/plans`, `GET /api/rescue-plans/:rescuePlanId` — plan history/detail.
- `DELETE /api/rescue-plans/:rescuePlanId` — delete a plan and its rescue allocations, locking the emergency row and recording `RESCUE_PLAN_DELETED`.
- `POST /api/rescue-plans/:rescuePlanId/approve` — approve and dispatch a pending plan atomically.
- `POST /api/rescue-plans/:rescuePlanId/reject` — reject a pending plan with a reason.

Fleet, booking and search routes:

- `GET/POST /api/trucks`, `GET/PATCH/DELETE /api/trucks/:truckId` — `PATCH` edits approved fields (`null` clears optional route/coordinates; `409 TRUCK_NOT_ELIGIBLE` for business-rule violations); `DELETE` runs a transactional cascade over temperature zones, allocations, linked emergencies/rescue plans and affected bookings/shipments while keeping append-only audit logs (`TRUCK_DELETED`).
- `POST/GET /api/bookings`, `GET/PATCH /api/bookings/:bookingId`, `POST /api/bookings/:bookingId/cancel` — `PATCH` reallocates a `CONFIRMED`/`DISRUPTED` booking in one locked transaction (`409 BOOKING_NOT_EDITABLE`, `409 INSUFFICIENT_CAPACITY`); `POST /cancel` releases active allocations and marks the booking and shipment cancelled (no booking delete endpoint).
- `GET /api/search?q=<term>` — case-insensitive global search across trucks, bookings, emergencies, rescue plans and deduplicated locations; `q` is required, trimmed and 1–100 characters, unknown query params return `400 VALIDATION_ERROR`, and each entity group is capped at 5 results.

Response and error envelopes follow `../skills/api-spec-writer/API.md`: success is `{ data, meta? }`, errors are `{ error: { code, message, details } }`.

## How emergencies work

### Create and list/detail

1. `POST /api/emergencies` requires a trimmed `Idempotency-Key` (max 200 chars; missing -> `400 IDEMPOTENCY_KEY_REQUIRED`). The body is validated with Zod (`truckId` UUID, supported `type`/`severity`, non-empty length-limited `description`, optional finite `observedTemp`) and unknown fields are rejected. The truck must exist (`404 NOT_FOUND`).
2. Inside one PostgreSQL transaction the service claims a scoped `IdempotencyRecord` (`scope = EMERGENCY`): same key + canonical payload replays the stored `EmergencyDto` with no new emergency/status/audit writes; same key + different payload rolls back and returns `409 IDEMPOTENCY_KEY_REUSED` (confirmed with an `IDEMPOTENCY_CONFLICT` audit containing `scope: "EMERGENCY"`). For a new claim it applies the truck status policy (`COOLING_FAILURE -> OUT_OF_SERVICE`; `TEMPERATURE_BREACH -> MAINTENANCE`), reads active `BookingAllocation` rows on the truck (bookings `CONFIRMED`/`DISRUPTED`) and builds the `affectedShipments` snapshot before persisting the emergency as `DETECTED` with that snapshot in `Emergency.affectedShipments`; it writes audit events, stores the response JSON on the idempotency record and commits atomically.
3. `GET /api/emergencies` applies `status`, `severity`, `type`, `page` and `limit` filters with bounded pagination. `GET /api/emergencies/:emergencyId` returns the emergency, the stored affected-cargo snapshot and rescue-plan summaries; unknown IDs return `404 NOT_FOUND`. List and detail read only the stored snapshot, so later booking cancellations or rescue plans never rewrite the affected cargo captured at creation time.
4. A truck with an unresolved cooling failure (`OUT_OF_SERVICE`) is never eligible as a rescue candidate.

### Edit a report

1. `PATCH /api/emergencies/:emergencyId` accepts at least one of `severity`, `description`, `observedTemp` (`null` clears the stored reading). Truck, type and status cannot be changed after reporting; unknown fields and empty bodies return `400 VALIDATION_ERROR`.
2. The service opens a transaction, locks the emergency row with `SELECT ... FOR UPDATE`, compares incoming values with the current record, updates only changed fields and writes an `EMERGENCY_UPDATED` audit event containing `changedFields`, `from` and `to`.
3. The response is the refreshed emergency detail with affected shipments and rescue-plan summaries, so the frontend can update its list/detail caches.

## How rescue planning and approval work

### Plan generation

1. `POST /api/emergencies/:emergencyId/plan` opens one PostgreSQL transaction, locks the emergency row, rejects statuses outside `DETECTED`/`PLANNING`/`PENDING_APPROVAL`/`REJECTED` with `409 RESCUE_PLAN_ALREADY_PROCESSED` before any truck lock or plan write, then reloads all trucks (locked in sorted ID order) with derived available capacity, builds affected units from active allocations on the affected truck and runs the deterministic two-stage planner in `rescue.planner.ts` (planner version `heuristic-v1`).
2. Stage A applies hard eligibility filters (candidate status, not the affected truck, temperature-zone coverage, remaining derived capacity, route policy) and records rejection reasons. Stage B scores only eligible candidates with fixed weights (distance 40, ETA 30, capacity fit 20, route compatibility 10) and deterministic tie-breaks.
3. The deterministic `localTriageAssistant` (`rescue.triage.ts`, provider `local-heuristic`, version `local-triage-v1`) produces an advisory summary, recommendation (`READY_FOR_REVIEW | INCOMPLETE_RESCUE | NO_AFFECTED_CARGO`), risk flags and candidate notes from the planner draft. It works fully offline without a paid API key, persists under `explanation.assistant`, is returned in generation/detail responses, and cannot alter eligibility, weights, ordering, proposed pallets or completeness. The plan is persisted as `PENDING_APPROVAL`, version `1`, with proposed `RescueAllocation` rows, an explanation JSON snapshot (candidates, rejected candidates, score breakdowns, limitations, `complete` flag, assistant) and `plannerVersion: heuristic-v1`. If full cargo cannot be covered the plan is marked incomplete (`complete: false`) and cannot be approved as complete. Generation is advisory only — no capacity is reserved. The emergency moves to `PENDING_APPROVAL` through the conditional update only when needed (`DETECTED`, `PLANNING` or `REJECTED`); a failed conditional transition returns `409 RESCUE_PLAN_ALREADY_PROCESSED`. `RESCUE_PLAN_GENERATED` is always audited (including `triageAssistantVersion`) and `EMERGENCY_STATUS_CHANGED` is audited only when the status actually transitions (skipped when already `PENDING_APPROVAL`).

### Approve flow (transaction and locks)

`POST /api/rescue-plans/:rescuePlanId/approve` with `{ expectedVersion, dispatcher }`:

1. The service runs everything in one PostgreSQL transaction (`timeout: 15s`). It locks the emergency row first (`SELECT ... FOR UPDATE` via `model.lockEmergencyRow`), keeping emergency-level decisions serialized.
2. Conditional transition: update only when `status = PENDING_APPROVAL` and `version = expectedVersion`, setting `status = DISPATCHED`, incrementing `version`, recording `approvedBy = dispatcher` and `updatedAt`. If the update count is not 1 (already processed or stale version), it throws `409 RESCUE_PLAN_ALREADY_PROCESSED`. Concurrent approvals therefore have exactly one winner.
3. Completeness check: the stored explanation must have `complete: true`; otherwise it throws `422 TRUCK_NOT_ELIGIBLE` ("Incomplete rescue plans cannot be approved as complete") and the transaction rolls back.
4. Lock all involved trucks in sorted ID order (`lockTruckRows` combines candidate truck IDs and the affected truck ID). For every proposed allocation group it revalidates:
   - the candidate is not the affected truck and is still `AVAILABLE`;
   - its temperature zones still cover each shipment's required range (`zonesCoverRange`);
   - available capacity derived from active allocations/reservations still covers the demanded pallets. Any failure throws `409 RESCUE_CAPACITY_CHANGED`.
5. Source allocations are locked and validated: the source allocation must belong to the affected truck, still be `ACTIVE`, come from a `CONFIRMED` or `DISRUPTED` booking and match the shipment, and the total transferred from a source allocation must not exceed its pallet count (`409 RESCUE_CAPACITY_CHANGED` otherwise).
6. Allocations are transferred atomically without double counting: plan allocations move `PROPOSED -> DISPATCHED`; each source allocation is either marked `TRANSFERRED` (with `releasedAt`) when fully moved or decremented by the transferred pallet count when partial. Because capacity is always derived from active allocation rows, the affected truck loses capacity and rescue trucks gain it within the same commit.
7. Audit events are written inside the transaction: `ALLOCATION_TRANSFERRED`, `RESCUE_ALLOCATION_DISPATCHED`, emergency status change to `DISPATCHED` (when not already dispatched), `RESCUE_PLAN_APPROVED` and `RESCUE_PLAN_DISPATCHED`. A unique-constraint violation from a competing emergency-level approval also maps to `409 RESCUE_PLAN_ALREADY_PROCESSED`. Retrying approval after success cannot create a duplicate dispatch because the plan is no longer `PENDING_APPROVAL` at the expected version.
8. Response `200` returns `{ rescuePlanId, status: "DISPATCHED", approvedBy, allocations: [{ truckId, truckNumber, shipmentId, palletCount }] }`.

### Reject flow

`POST /api/rescue-plans/:rescuePlanId/reject` with `{ expectedVersion, dispatcher, reason }` locks the emergency row and performs the same conditional `PENDING_APPROVAL` + version transition, setting `status = REJECTED`, `decisionReason = reason`, `approvedBy = dispatcher` and incrementing the version. A stale/already-processed plan returns `409 RESCUE_PLAN_ALREADY_PROCESSED`. If no other pending plans remain and the emergency is still in `DETECTED`/`PLANNING`/`PENDING_APPROVAL`/`APPROVED`, the emergency is marked `REJECTED`. `RESCUE_PLAN_REJECTED` and the emergency status change are audited; rejected plans can never be approved later.

The frontend flow that confirms and calls these endpoints is documented in the [frontend README](../frontend/README.md).

## Non-negotiable backend invariants

- Capacity is derived from active allocation rows, never a stale `availableCapacity` column.
- Booking and rescue approval run in one PostgreSQL transaction with sorted `SELECT ... FOR UPDATE` locks.
- Idempotency is durable in `IdempotencyRecord` keyed by `(scope, key)` with a canonical request hash; bookings use `scope = BOOKING` and emergency/IoT alert creation uses `scope = EMERGENCY`.
- Critical write transactions use bounded retry for known transient PostgreSQL conflicts; business conflicts are never retried.
- Planner filters are deterministic; scoring only runs on eligible candidates; incomplete plans cannot be approved as complete. The local triage assistant is advisory only and cannot override deterministic eligibility, capacity, scores or completeness.
- Emergency edits lock the row, update only report fields and write an audit event.
- Affected cargo is snapshotted at emergency creation in `Emergency.affectedShipments`; list/detail read only that stored snapshot.
- No authentication in this prototype, but never trust client-supplied totals, scores, eligibility or capacity.
