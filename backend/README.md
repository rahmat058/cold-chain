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
│   ├── schema.prisma        # Hub, Truck (+version), TruckTemperatureZone, Shipment, Booking, BookingAllocation,
│   │                        # Emergency, TelemetryReading, RescuePlan (+revision), RescueAllocation,
│   │                        # IdempotencyRecord (+statusCode/expiresAt), AuditLog
│   └── migrations/          # SQL migrations 0001_init .. 0004_v1_prd_alignment (prisma migrate)
├── src/
│   ├── server.ts            # bootstrap -> listen -> graceful shutdown
│   ├── app.ts               # Express app, middleware, /health, legacy /api + additive /api/v1 mounts, Swagger docs
│   ├── bootstrap/           # env.ts (zod), logger.ts (winston), database.ts (Prisma client + readiness),
│   │                        # redis.ts (Redis client, cache bypass), mail.ts (nodemailer SMTP), shutdown.ts, index.ts
│   ├── docs/                # openapi.ts contract (both /api and /api/v1) + swagger.ts UI/JSON mounting
│   ├── shared/              # cross-cutting primitives owned by no single feature:
│   │   ├── error.ts         # AppError + single error middleware (incl. TRUCK_VERSION_CONFLICT)
│   │   ├── http.ts          # success envelope helper
│   │   ├── async.ts         # async handler wrapper
│   │   ├── cache.ts         # Redis response-cache helper, versioned keys, JSON get/set + invalidation
│   │   ├── mail.ts          # best-effort mail client seam (logs failures, never throws/retries)
│   │   ├── locks.ts         # sorted truck/booking/emergency row locks (`SELECT ... FOR UPDATE`)
│   │   ├── capacity.ts      # derived capacity from active allocations/reservations
│   │   ├── idempotency.ts   # canonical request hashing
│   │   ├── idempotencyStore.ts # scoped durable claim/replay/complete helpers + 24h TTL reset
│   │   ├── retry.ts         # bounded retry for safe transient PostgreSQL conflicts
│   │   ├── temperature.ts   # zone/range compatibility checks
│   │   ├── routing.ts       # route compatibility / allocation helpers
│   │   ├── pagination.ts, request.ts, numbers.ts
│   ├── features/            # one feature module per folder, each with the same file pattern
│   │   ├── health/          # /health, /api/health, /health/ready
│   │   ├── hubs/            # hub lookup/resolution + DTO mapper (no router/endpoint)
│   │   ├── trucks/          # legacy + v1 routers, controller, validation, service, model, types, derived slots projection
│   │   ├── telemetry/       # telemetry ingestion router/controller/validation/rules/service/model/types
│   │   ├── bookings/        # atomic split booking + durable idempotency + MailHog email + update/cancel + spoilageDeadline alias
│   │   ├── emergencies/     # emergency model/service + shared creation helper + legacy adapters
│   │   ├── disruptions/     # v1 disruption router/controller/validation/service/types + plan generation/list routes
│   │   ├── rescue/          # planner + triage, plan history, two-step approve/execute/reject transactions, rescue mail, adapters
│   │   ├── simulations/     # bounded flash-surge/retry-storm scenarios against synthetic trucks
│   │   ├── search/          # grouped global search across trucks, bookings, emergencies, plans and locations
│   │   ├── audit/           # append-only audit log queries
│   │   └── dashboard/       # database-derived KPI aggregation
│   └── seed/seed.ts         # idempotent demo hubs/fleet/shipments/allocations/emergency/plan/telemetry
├── tests/
│   ├── unit/                # allocation, cache, docs (Swagger contract), health, idempotency, mail, pagination,
│   │                        # planner, retry, revision mappings, simulations validation, telemetry, temperature,
│   │                        # triage and truck slots unit tests
│   └── integration/         # real PostgreSQL suites: trucks, trucksV1, bookings, bookingsV1, bookingMail, emergencies,
│   │                        # rescue, disruptionsRescueV1, rescueMail, telemetry, simulations, search, cache
│   │                        # + shared helpers.ts (NODE_ENV=test loads local .env.test; see folder README)
├── skill-docs/              # backend README + templates (router, controller, validation, service, model, types, test, checklist)
├── Dockerfile, docker-entrypoint.sh
└── README.md
```

Feature modules follow the same convention where applicable (`health` has only `health.router.ts`; `dashboard` has no validation file; `hubs` has no router): `<name>.router.ts` wires routes, `<name>.controller.ts` validates input and stays thin, `<name>.service.ts` owns business invariants and transactions, `<name>.model.ts` is the Prisma data-access boundary, `<name>.validation.ts` holds Zod schemas, and `<name>.types.ts` holds module types. Cross-cutting helpers live in `src/shared/`; bootstrap lives in `src/bootstrap/`.

## Status

All backend feature APIs are implemented and tested against real PostgreSQL: trucks with derived capacity, `version` optimistic concurrency, hub references and full CRUD; derived truck slots projection; atomic split booking with durable idempotency plus detail, edit, cancel guard and `spoilageDeadline` alias; scoped durable idempotency for booking/emergency/telemetry with `statusCode` and 24-hour expiry; emergency/disruption creation (`COOLING_FAILURE`, `TEMPERATURE_BREACH`, `BREAKDOWN`, `DELAY`) with affected cargo and truck-status policy; telemetry ingestion with deterministic breach/severity, reading persistence, open-breach reuse and audit; deterministic two-stage rescue planning with a local AI-assisted triage summary; v1 two-step approval (`APPROVED`/reserved, no email) and execution (`DISPATCHED`, one email) plus pending-only rejection, with legacy one-step approval preserved; bounded Flash Surge and Retry Storm simulations; grouped global search, append-only audit logs and dashboard overview. The additive `/api/v1` surface is mounted alongside legacy `/api` with adapters for legacy emergency/rescue naming (`version`/`emergencyId`). Read-only GET responses on both surfaces are cached in Redis (default TTL 60 seconds, `X-Cache: HIT/MISS/BYPASS`) using versioned keys and invalidated centrally on successful mutations; `Cache-Control: no-store` is still sent so browsers do not locally cache responses. Critical write transactions use bounded retries for known transient PostgreSQL conflicts, and high-contention booking/approval tests cover stress-scale concurrent requests. The frontend is wired to these endpoints for every operations screen, including the truck detail page (slots + telemetry), booking detail page, emergency detail, rescue plan detail decision/triage/execute flows, Load Tests screen, global search and the shared delete/update flows. The API surface is documented in Swagger/OpenAPI and aligned with the frontend domain services (`/api/v1` for trucks, bookings, disruptions, rescue, audit, simulations; `/api` for search and dashboard overview).

## API documentation

> PRD v1 model mapping: the conceptual PRD database models map to the canonical Prisma models and derived slot projection documented in `../skills/prd-writer/PRD.md` §8. All required `/api/v1` routes are mounted and covered by the integration suites listed in `tests/integration/README.md`.

Swagger UI is served at `http://localhost:4000/api-docs` (OpenAPI JSON at `http://localhost:4000/api-docs.json`) and documents both the legacy `/api` compatibility surface and the canonical `/api/v1` routes. When running the root Compose stack, pgAdmin is available at `http://localhost:5050` for inspecting PostgreSQL tables, RedisInsight is available at `http://localhost:8001` for inspecting the Redis cache, and MailHog is available at `http://localhost:8025` (SMTP `localhost:1025`) for local booking-confirmation and rescue-dispatch emails. `GET /health/ready` reports PostgreSQL readiness plus `redis: "up" | "down"`; when Redis is unavailable the API keeps serving requests with cache bypass.

## Setup

```bash
cp .env.example .env
pnpm install
pnpm prisma:generate
```

Start PostgreSQL, Redis Stack and MailHog from the Docker images `postgres:16-alpine`, `redis/redis-stack:latest` and `mailhog/mailhog:latest` (from repo root: `docker compose up -d db redis mailhog`), then:

```bash
pnpm prisma:migrate        # create/apply migrations locally (0001..0004)
pnpm db:seed               # idempotent demo data (hubs, fleet, cargo, emergency/plan, telemetry)
pnpm dev                   # http://localhost:4000
```

If Redis is not running locally, the API still starts and serves reads directly from PostgreSQL with cache bypass (`X-Cache: BYPASS`). Full stack from the repo root: `docker compose up --build` (the backend entrypoint runs `prisma migrate deploy` including `0004_v1_prd_alignment` and the idempotent seed before serving).

## Tests

- `pnpm test` runs all suites; `pnpm test:unit` runs `tests/unit` without external services; `pnpm test:integration` runs `tests/integration` against a running PostgreSQL instance with `NODE_ENV=test` (loads the ignored `backend/.env.test`, falling back to validated defaults when absent).
- Integration suites use real PostgreSQL transactions and row locks for booking/emergency/telemetry/rescue concurrency, idempotency, rollback, mail delivery/dedup, simulations and Redis cache middleware; never SQLite or mocks. The integration helper truncates `Hub` and `TelemetryReading` along with the other tables. Suites: `trucks`, `trucksV1`, `bookings`, `bookingsV1`, `bookingMail`, `emergencies`, `rescue`, `disruptionsRescueV1`, `rescueMail`, `telemetry`, `simulations`, `search`, `cache` (see [`tests/integration/README.md`](tests/integration/README.md) for the baseline list and file headers for the v1 suites).
- Unit tests cover allocation/capacity math, the cache helper, Swagger contract (including v1 paths/schema fixtures), health, idempotency, mail formatting, pagination, planner math, retry, temperature compatibility, the local triage assistant, derived truck slots, telemetry breach/severity rules, simulation validation and v1 alias/revision adapter mappings.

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
| `REDIS_CACHE_TTL_SECONDS` | `60`                          | TTL for cached read-only `/api` and `/api/v1` GET responses (1–3600)                                                         |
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
- In `src/app.ts`, cacheable GET routes under `/api` and `/api/v1` (except `/api/health*`) return `X-Cache: HIT` when served from Redis and `X-Cache: MISS` when computed from PostgreSQL and then cached. Successful mutating responses on either surface (2xx/3xx) increment the cache version before responding, immediately invalidating all cached reads. Validation/business errors are never cached and never invalidate.
- `/api` and `/api/v1` responses continue to send `Cache-Control: no-store` so clients/browsers do not keep local copies; Redis is the only server-side read cache. Authoritative capacity, idempotency and rescue decision checks never read from Redis — they always use PostgreSQL row locks inside the transaction.
- Tests: `tests/unit/cache.test.ts` (TTL, JSON parse, versioning, fallback) and `tests/integration/cache.test.ts` (HIT/MISS, mutation invalidation, error caching avoidance, bypass). In Compose, inspect keys through RedisInsight at `http://localhost:8001` or `docker compose exec redis redis-cli KEYS 'coldchain:cache:*'`.

## Booking confirmation and rescue dispatch emails

- `POST /api/bookings` and `POST /api/v1/bookings` send a plain-text confirmation email after a newly created `CONFIRMED` booking commits, using `bookings.mail.ts` (message formatter) and the `nodemailer` SMTP transport configured in `src/bootstrap/mail.ts`. Simulations disable confirmation email.
- `POST /api/v1/rescue-plans/:rescuePlanId/execute` sends a plain-text dispatch email after an approved complete plan transitions to `DISPATCHED` and commits; the legacy one-step `POST /api/rescue-plans/:rescuePlanId/approve` also sends it after its `PENDING_APPROVAL -> DISPATCHED` commit. Both use `rescue.mail.ts`. v1 approve sends no email; rejected, incomplete, failed, duplicate and concurrent-losing requests send no email; duplicate execute does not resend.
- Configuration comes from `MAIL_ENABLED`, `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`, `BOOKING_CONFIRMATION_TO` and `RESCUE_DISPATCH_TO`. Compose loads `backend/.env` and overrides `MAIL_ENABLED=true`, `SMTP_HOST=mailhog` and `SMTP_PORT=1025`; host-run development uses `localhost:1025` against `docker compose up -d mailhog`.
- Delivery is best-effort after commit: failures log a warning and the operation still succeeds (`201` booking / `200` decision); there are no retries, idempotent replays (`BOOKING` scope completed) and failed/duplicate retries never resend, and `PATCH`, cancel, delete, reject, simulations and seed paths do not send email.
- Inspect messages at `http://localhost:8025` (MailHog UI) or `GET http://localhost:8025/api/v2/messages`. Tests: `tests/unit/mail.test.ts`, `tests/integration/bookingMail.test.ts` and `tests/integration/rescueMail.test.ts` (plus v1 execute/approve assertions in `disruptionsRescueV1.test.ts`).

## API surface (mounted)

- `GET /health`, `GET /api/health`, `GET /health/ready`
- `GET /api-docs` (Swagger UI), `GET /api-docs.json` (OpenAPI 3.0.3 document covering `/api` and `/api/v1`)

Canonical PRD v1 surface under `/api/v1`:

- `GET/POST /api/v1/trucks`, `GET/PATCH/DELETE /api/v1/trucks/:truckId` — DTO includes `version`, `temperatureBounds`, `originHub`/`destinationHub`; `PATCH` accepts optional `expectedVersion` (`409 TRUCK_VERSION_CONFLICT`); `DELETE` returns `{ id }`.
- `GET /api/v1/trucks/:truckId/slots` — derived slot map (`totalCapacity`, `allocatedPallets`, `availablePallets`, `slots[]` with `AVAILABLE`/`OCCUPIED`/`RESERVED`, shipment reference, allocation id/type).
- `POST /api/v1/trucks/:truckId/telemetry` — requires `Idempotency-Key` (`TELEMETRY` scope); body `{ observedTemp, recordedAt?, source? }`; returns `{ telemetryId, truckId, observedTemp, recordedAt, breach, severity, truckStatus, disruption, affectedShipments }`.
- `GET/POST /api/v1/bookings`, `GET/PATCH /api/v1/bookings/:bookingId`, `POST /api/v1/bookings/:bookingId/cancel` — accepts `spoilageDeadline` alias, resolves hubs, returns both deadline fields; cancel blocked (`409 BOOKING_NOT_EDITABLE`) while rescue allocations are active.
- `GET/POST /api/v1/disruptions`, `GET/PATCH/DELETE /api/v1/disruptions/:disruptionId` — mapped to the emergency service; types include `BREAKDOWN`/`DELAY`; detail rescue-plan summaries use `revision`/`disruptionId`.
- `POST /api/v1/disruptions/:disruptionId/rescue-plans/generate`, `GET /api/v1/disruptions/:disruptionId/rescue-plans`, `GET/DELETE /api/v1/rescue-plans/:rescuePlanId` — plan details use `revision`/`disruptionId`.
- `POST /api/v1/rescue-plans/:rescuePlanId/approve` — `{ expectedRevision, dispatcher }`; `PENDING_APPROVAL -> APPROVED`, allocations `RESERVED`, source cargo transferred/released, no email.
- `POST /api/v1/rescue-plans/:rescuePlanId/execute` — `{ expectedRevision, dispatcher }`; `APPROVED -> DISPATCHED`, allocations `DISPATCHED`, one best-effort dispatch email after commit; duplicate/stale -> `409` and no email.
- `POST /api/v1/rescue-plans/:rescuePlanId/reject` — `{ expectedRevision, dispatcher, reason }`; pending-only.
- `GET /api/v1/audit-logs` — alias of the append-only audit list.
- `POST /api/v1/simulations/flash-surge`, `POST /api/v1/simulations/retry-storm` — bounded isolated concurrency scenarios returning verified results (`oversold`, `idempotencyHeld`) and writing `SIMULATION_*_COMPLETED` audits.

Legacy compatibility surface under `/api` (kept working):

- `/api/trucks`, `/api/bookings`, `/api/emergencies`, `/api/emergencies/:emergencyId/plan`, `/api/emergencies/:emergencyId/plans`, `/api/rescue-plans/:rescuePlanId`, `/api/search`, `/api/audit-logs`, `/api/dashboard/overview`. Legacy trucks/bookings/audit share handlers and additive fields; legacy emergency/rescue responses adapt `revision`/`disruptionId` back to `version`/`emergencyId`; legacy approve remains one-step.

Key emergency and rescue routes:

- `POST /api/emergencies` / `POST /api/v1/disruptions` — require `Idempotency-Key`; create a report, apply truck status policy (`COOLING_FAILURE`/`BREAKDOWN` -> `OUT_OF_SERVICE`, `TEMPERATURE_BREACH` -> `MAINTENANCE`, `DELAY` unchanged), capture affected cargo and audit (same key + same payload replays stored response; different payload returns `409 IDEMPOTENCY_KEY_REUSED`).
- `GET /api/emergencies` / `GET /api/v1/disruptions` — filtered/paginated list (`type` includes `BREAKDOWN`/`DELAY`).
- `GET/PATCH/DELETE /api/emergencies/:emergencyId` and `/api/v1/disruptions/:disruptionId` — detail with affected cargo and rescue plans; report edit (`severity`, `description`, `observedTemp`, `null` clears reading); transactional delete with `EMERGENCY_DELETED` audit.
- `POST /api/emergencies/:emergencyId/plan` / `POST /api/v1/disruptions/:disruptionId/rescue-plans/generate` — deterministic plan (`{ strategy: "BALANCED" }`) plus local `local-heuristic · local-triage-v1` assistant summary.
- `GET /api/emergencies/:emergencyId/plans`, `GET /api/v1/disruptions/:disruptionId/rescue-plans`, `GET/DELETE /api/rescue-plans/:rescuePlanId` and v1 equivalents — plan history/detail/delete.
- `POST /api/rescue-plans/:rescuePlanId/approve` (legacy one-step approve+dispatch), `POST /api/rescue-plans/:rescuePlanId/reject`, and v1 `/approve` → `/execute` → `/reject`.

Fleet, booking and search routes:

- `GET/POST /api/trucks`, `GET/PATCH/DELETE /api/trucks/:truckId` (and v1) — `PATCH` edits approved fields (`null` clears optional route/coordinates; `409 TRUCK_NOT_ELIGIBLE` for business-rule violations; optional `expectedVersion` -> `409 TRUCK_VERSION_CONFLICT`); `DELETE` runs a transactional cascade over temperature zones, telemetry readings, allocations, linked emergencies/rescue plans and affected bookings/shipments while keeping append-only audit logs (`TRUCK_DELETED`).
- `POST/GET /api/bookings`, `GET/PATCH /api/bookings/:bookingId`, `POST /api/bookings/:bookingId/cancel` (and v1) — `PATCH` reallocates a `CONFIRMED`/`DISRUPTED` booking in one locked transaction (`409 BOOKING_NOT_EDITABLE`, `409 INSUFFICIENT_CAPACITY`); `POST /cancel` releases active allocations and marks the booking and shipment cancelled unless active `RESERVED`/`DISPATCHED` rescue allocations block it (`409 BOOKING_NOT_EDITABLE`); no booking delete endpoint.
- `GET /api/search?q=<term>` — case-insensitive global search across trucks, bookings, emergencies, rescue plans and deduplicated locations; `q` is required, trimmed and 1–100 characters, unknown query params return `400 VALIDATION_ERROR`, and each entity group is capped at 5 results.

Response and error envelopes follow `../skills/api-spec-writer/API.md`: success is `{ data, meta? }`, errors are `{ error: { code, message, details } }`.

## How emergencies, disruptions and telemetry work

### Create and list/detail

1. `POST /api/emergencies` and `POST /api/v1/disruptions` require a trimmed `Idempotency-Key` (max 200 chars; missing -> `400 IDEMPOTENCY_KEY_REQUIRED`). The body is validated with Zod (`truckId` UUID, supported `type`/`severity`, non-empty length-limited `description`, optional finite `observedTemp`) and unknown fields are rejected. The truck must exist (`404 NOT_FOUND`).
2. Inside one PostgreSQL transaction the service claims a scoped `IdempotencyRecord` (`scope = EMERGENCY`): same key + canonical payload replays the stored response with no new emergency/status/audit writes; same key + different payload rolls back and returns `409 IDEMPOTENCY_KEY_REUSED` (confirmed with an `IDEMPOTENCY_CONFLICT` audit containing `scope: "EMERGENCY"`). For a new claim the shared `createEmergencyInTransaction` helper applies the truck status policy (`COOLING_FAILURE`/`BREAKDOWN -> OUT_OF_SERVICE`; `TEMPERATURE_BREACH -> MAINTENANCE`; `DELAY -> unchanged`, incrementing `Truck.version` and auditing `TRUCK_STATUS_CHANGED` only when status changes), reads active `BookingAllocation` rows on the truck (bookings `CONFIRMED`/`DISRUPTED`) and builds the `affectedShipments` snapshot before persisting the emergency as `DETECTED`; it writes audit events, stores the response JSON/status code on the idempotency record and commits atomically.
3. `GET /api/emergencies` / `GET /api/v1/disruptions` apply `status`, `severity`, `type`, `page` and `limit` filters with bounded pagination. Detail returns the emergency/disruption, stored affected-cargo snapshot and rescue-plan summaries (`version` for legacy, `revision`/`disruptionId` for v1); unknown IDs return `404 NOT_FOUND`. List and detail read only the stored snapshot, so later booking cancellations or rescue plans never rewrite the affected cargo captured at creation time.
4. A truck that is `OUT_OF_SERVICE` (or otherwise not `AVAILABLE`) is never eligible as a rescue candidate.

### Telemetry ingestion (`POST /api/v1/trucks/:truckId/telemetry`)

1. Requires `Idempotency-Key` (`scope = TELEMETRY`). Body is strict `{ observedTemp, recordedAt?, source? }`; `recordedAt` defaults to now and `source` to `manual`.
2. Inside one retried transaction the service claims the telemetry idempotency record (replay returns the stored response; hash mismatch -> `409 IDEMPOTENCY_KEY_REUSED` + `IDEMPOTENCY_CONFLICT` audit `scope: "TELEMETRY"`), locks the truck row, loads temperature zones and active allocations, and evaluates the breach rule: outside any active shipment's required range or outside all truck zones (inclusive bounds are safe). Severity from absolute deviation: `>=5 CRITICAL`, `>=3 HIGH`, `>=1 MEDIUM`, `>0 LOW`.
3. Breach: reuse an existing open `TEMPERATURE_BREACH` disruption for the truck (`DETECTED`/`PLANNING`/`PENDING_APPROVAL`/`APPROVED`/`DISPATCHED`) when present, otherwise create one through the shared emergency helper; set truck status to `MAINTENANCE` (version increment) when needed; snapshot affected shipments. Non-breach: persist reading + `TRUCK_TELEMETRY_RECORDED` audit only, leaving status/version unchanged.
4. Persists `TelemetryReading` (breach flag, linked `emergencyId`) and writes `TRUCK_TELEMETRY_RECORDED` (plus `EMERGENCY_CREATED`/`TRUCK_STATUS_CHANGED` on creation/status change). Response `201`: `{ telemetryId, truckId, observedTemp, recordedAt, breach, severity, truckStatus, disruption, affectedShipments }`. Repeated breached readings reuse the open disruption (no duplicate open breach events).

### Edit a report

1. `PATCH /api/emergencies/:emergencyId` and `PATCH /api/v1/disruptions/:disruptionId` accept at least one of `severity`, `description`, `observedTemp` (`null` clears the stored reading). Truck, type and status cannot be changed after reporting; unknown fields and empty bodies return `400 VALIDATION_ERROR`.
2. The service opens a transaction, locks the emergency row with `SELECT ... FOR UPDATE`, compares incoming values with the current record, updates only changed fields and writes an `EMERGENCY_UPDATED` audit event containing `changedFields`, `from` and `to`.
3. The response is the refreshed detail with affected shipments and rescue-plan summaries, so the frontend can update its list/detail caches.

## How rescue planning and approval work

### Plan generation

1. `POST /api/emergencies/:emergencyId/plan` and `POST /api/v1/disruptions/:disruptionId/rescue-plans/generate` open one PostgreSQL transaction, lock the emergency row, reject statuses outside `DETECTED`/`PLANNING`/`PENDING_APPROVAL`/`REJECTED` with `409 RESCUE_PLAN_ALREADY_PROCESSED` before any truck lock or plan write, then reload all trucks (locked in sorted ID order) with derived available capacity, builds affected units from active allocations on the affected truck and runs the deterministic two-stage planner in `rescue.planner.ts` (planner version `heuristic-v1`).
2. Stage A applies hard eligibility filters (candidate status, not the affected truck, temperature-zone coverage, remaining derived capacity, route policy) and records rejection reasons. Stage B scores only eligible candidates with fixed weights (distance 40, ETA 30, capacity fit 20, route compatibility 10) and deterministic tie-breaks.
3. The deterministic `localTriageAssistant` (`rescue.triage.ts`, provider `local-heuristic`, version `local-triage-v1`) produces an advisory summary, recommendation (`READY_FOR_REVIEW | INCOMPLETE_RESCUE | NO_AFFECTED_CARGO`), risk flags and candidate notes from the planner draft. It works fully offline without a paid API key, persists under `explanation.assistant`, is returned in generation/detail responses, and cannot alter eligibility, weights, ordering, proposed pallets or completeness. The plan is persisted as `PENDING_APPROVAL`, `revision = 1`, with proposed `RescueAllocation` rows, an explanation JSON snapshot (candidates, rejected candidates, score breakdowns, limitations, `complete` flag, assistant) and `plannerVersion: heuristic-v1`. If full cargo cannot be covered the plan is marked incomplete (`complete: false`) and cannot be approved/executed as complete. Generation is advisory only — no capacity is reserved. The emergency moves to `PENDING_APPROVAL` through the conditional update only when needed (`DETECTED`, `PLANNING` or `REJECTED`); a failed conditional transition returns `409 RESCUE_PLAN_ALREADY_PROCESSED`. `RESCUE_PLAN_GENERATED` is always audited (including `triageAssistantVersion`) and `EMERGENCY_STATUS_CHANGED` is audited only when the status actually transitions (skipped when already `PENDING_APPROVAL`).
4. v1 generation/detail/list responses return `disruptionId` and `revision`; legacy `/api` controllers adapt them to `emergencyId` (detail) and `version`.

### Approve/execute flows (v1 two-step)

All decision paths share one transaction (`timeout: 15s`) that locks the emergency row first, conditionally transitions the plan on `status` + `revision = expectedRevision`, checks `complete: true` (`422 TRUCK_NOT_ELIGIBLE` otherwise), locks involved trucks in sorted ID order and revalidates candidates (`409 RESCUE_CAPACITY_CHANGED` on status/temperature change; capacity is re-checked only for approve/legacy because reserved allocations already hold it on execute). Stale revisions, wrong statuses, duplicate decisions and competing emergency-level approvals return `409 RESCUE_PLAN_ALREADY_PROCESSED` (P2002 is mapped to it); failed decisions write a best-effort `RESCUE_PLAN_CONFLICT` audit through `recordAuditBestEffort` outside the rolled-back transaction.

`POST /api/v1/rescue-plans/:rescuePlanId/approve` with `{ expectedRevision, dispatcher }`:

1. `PENDING_APPROVAL -> APPROVED`, `revision + 1`, `approvedBy = dispatcher`.
2. Source allocations are locked and validated (belong to affected truck, still `ACTIVE`, booking `CONFIRMED`/`DISRUPTED`, matching shipment, total transfer <= source pallets) and transferred/released atomically (`TRANSFERRED` + `releasedAt` or partial decrement); rescue allocations move `PROPOSED -> RESERVED`.
3. Emergency moves to `APPROVED` unless already `APPROVED`/`DISPATCHED`; audits `ALLOCATION_TRANSFERRED`, `RESCUE_ALLOCATION_RESERVED`, `EMERGENCY_STATUS_CHANGED` (when changed) and `RESCUE_PLAN_APPROVED`. **No email is sent.**
4. Response `200`: `{ rescuePlanId, disruptionId, revision, status: "APPROVED", approvedBy, allocations: [{ truckId, truckNumber, shipmentId, palletCount, status: "RESERVED" }] }`.

`POST /api/v1/rescue-plans/:rescuePlanId/execute` with `{ expectedRevision, dispatcher }`:

1. `APPROVED -> DISPATCHED`, `revision + 1` (preserves existing `approvedBy`); stale/duplicate execute returns `409 RESCUE_PLAN_ALREADY_PROCESSED`.
2. Revalidates candidate `AVAILABLE` status and temperature compatibility (`409 RESCUE_CAPACITY_CHANGED`); moves rescue allocations `RESERVED -> DISPATCHED` (mismatch -> 409) and the emergency to `DISPATCHED`.
3. Audits `RESCUE_ALLOCATION_DISPATCHED`, `EMERGENCY_STATUS_CHANGED` (when changed) and `RESCUE_PLAN_DISPATCHED`.
4. After commit, sends one best-effort dispatch email for the dispatched plan; duplicate execute sends no email.
5. Response `200`: `{ rescuePlanId, disruptionId, revision, status: "DISPATCHED", approvedBy, allocations: [{ ..., status: "DISPATCHED" }] }`.

Legacy `POST /api/rescue-plans/:rescuePlanId/approve` with `{ expectedVersion, dispatcher }` keeps the old one-step behavior: conditional `PENDING_APPROVAL` + `revision = expectedVersion` transition directly to `DISPATCHED`, source transfer + rescue allocations `DISPATCHED`, audits `RESCUE_PLAN_APPROVED` and `RESCUE_PLAN_DISPATCHED`, and one dispatch email after commit. Retrying or losing a concurrent approval cannot duplicate dispatch because the plan is no longer pending at that revision.

### Reject flow

`POST /api/v1/rescue-plans/:rescuePlanId/reject` with `{ expectedRevision, dispatcher, reason }` (legacy `/api` uses `expectedVersion`) locks the emergency row and performs the same conditional `PENDING_APPROVAL` + `revision` transition, setting `status = REJECTED`, `decisionReason = reason`, `approvedBy = dispatcher` and incrementing `revision`. A stale/already-processed plan returns `409 RESCUE_PLAN_ALREADY_PROCESSED` and records a `RESCUE_PLAN_CONFLICT` audit. If no other pending plans remain and the emergency is still in `DETECTED`/`PLANNING`/`PENDING_APPROVAL`/`APPROVED`, the emergency is marked `REJECTED`. `RESCUE_PLAN_REJECTED` and the emergency status change are audited; rejected plans can never be approved later.

The frontend flow that confirms and calls these endpoints is documented in the [frontend README](../frontend/README.md).

## Truck slots, hubs, versions and simulations

- **Hubs:** `hubs.service.ts` resolves truck/shipment origin/destination text against `Hub.code` then `Hub.name` case-insensitively on create/update; unmatched text leaves `originHubId`/`destinationHubId` null. There is no hub CRUD endpoint.
- **Versioning:** `Truck.version` starts at 1, increments on every `PATCH` and every system status change (emergency/disruption or telemetry), never on allocation-only rows. `PATCH` with stale `expectedVersion` returns `409 TRUCK_VERSION_CONFLICT` with details `{ expectedVersion, currentVersion }` inside the locked transaction.
- **Slots:** `GET /api/v1/trucks/:truckId/slots` loads active booking allocations (`ACTIVE`, booking `CONFIRMED`/`DISRUPTED`) and active rescue allocations (`RESERVED`/`DISPATCHED`) and projects `slots[]` ordered by allocation `createdAt`/id (`OCCUPIED` for bookings, `RESERVED` for rescue holds, `AVAILABLE` fill, ids `${truckId}:${slotNumber}`, never more than `totalCapacity`). Slots are computed on read, never persisted and never used for capacity math. Checks: `tests/unit/trucksSlots.test.ts`, `tests/integration/trucksV1.test.ts`.
- **Simulations:** `POST /api/v1/simulations/flash-surge` and `/retry-storm` validate bounded payloads (`attempts` 2–20 default 8, `palletCount` 1–20 default 1, optional flash-surge `capacity` 1–100 and `< attempts * palletCount`), create a synthetic truck with a unique temperature range (`SIM-{FS|RS}-{simulationId}`), fire real `executeBookingCreation` calls concurrently with confirmation email disabled, derive results (`oversold`, `idempotencyHeld`, counts) from PostgreSQL state, clean up the synthetic truck via the cascade delete path in `finally`, and write `SIMULATION_FLASH_SURGE_COMPLETED` / `SIMULATION_RETRY_STORM_COMPLETED` audits. Checks: `tests/unit/simulationsValidation.test.ts`, `tests/integration/simulations.test.ts`.

## Non-negotiable backend invariants

- Capacity is derived from active allocation rows, never a stale `availableCapacity` column; derived `TruckSlot` slots are informational only.
- Booking, telemetry and rescue decisions run in one PostgreSQL transaction with sorted `SELECT ... FOR UPDATE` locks (emergency row before trucks for rescue decisions; booking row before trucks for bookings/cancel).
- Idempotency is durable in `IdempotencyRecord` keyed by `(scope, key)` with a canonical request hash and 24-hour `expiresAt`; bookings use `scope = BOOKING`, emergency/disruption creation uses `scope = EMERGENCY` and telemetry uses `scope = TELEMETRY`.
- Stored `statusCode` and response replay exactly; expired locked records reset for a new request; conflict audits are written best-effort outside rolled-back transactions.
- `Truck.version` increments on PATCH and system status changes; stale `expectedVersion` returns `409 TRUCK_VERSION_CONFLICT`; `RescuePlan.revision` increments on approve/execute/reject and stale `expectedRevision` returns `409 RESCUE_PLAN_ALREADY_PROCESSED`.
- Critical write transactions use bounded retry for known transient PostgreSQL conflicts; business conflicts are never retried.
- Planner filters are deterministic; scoring only runs on eligible candidates; incomplete plans cannot be approved/executed as complete. The local triage assistant is advisory only and cannot override deterministic eligibility, capacity, scores or completeness.
- Emergency/disruption edits lock the row, update only report fields and write an audit event.
- Affected cargo is snapshotted at emergency/disruption creation in `Emergency.affectedShipments`; list/detail read only that stored snapshot. Telemetry breaches reuse an open `TEMPERATURE_BREACH` disruption instead of creating duplicates.
- Cancelling a booking is rejected while linked rescue allocations are `RESERVED` or `DISPATCHED`.
- v1 approve never sends email; v1 execute and legacy one-step approve send exactly one best-effort email after commit; duplicate/losing decisions send none.
- No authentication in this prototype, but never trust client-supplied totals, scores, eligibility, capacity, slot maps or idempotency responses.
