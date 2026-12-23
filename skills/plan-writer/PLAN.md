# ColdChain Pro — Implementation Plan (skills/plan-writer/PLAN.md)

> Execution plan derived from `skills/prd-writer/PRD.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, and `skills/agents-writer/AGENTS.md`.
> Do not include implementation code here; use this order for delivery and track progress against acceptance criteria.

## 1. Goal and Strategy

Deliver a working, demonstrable prototype focused on correctness of booking, capacity, idempotency, emergency handling and rescue approval over visual polish. Use the simplest reliable architecture: modular monolith with Next.js (latest) + React 19 operations console, Express + TypeScript API, Prisma, PostgreSQL 16, Redis Stack (`redis` v6 client) for read-response caching with RedisInsight dashboard, MailHog + nodemailer for best-effort booking-confirmation and rescue-dispatch emails, Zod validation, Vitest + Supertest, Docker Compose; scoped durable idempotency for bookings and emergency/IoT alerts, bounded transient retries, and a local offline triage assistant boundary.

No message brokers/queues, microservices, paid AI APIs, external notification providers or authentication. Redis is used only for non-authoritative read-response caching with TTL + version invalidation. The rescue planner is a local deterministic heuristic (`heuristic-v1`) with a local rule-based AI-assisted triage summary (`local-heuristic` / `local-triage-v1`). The only external side effects are the best-effort local MailHog booking-confirmation and rescue-dispatch emails, never retried.

## 2. Phases Overview

| Phase | Name                                          | Priority | Depends on       | Deliverables                                                                                                                                                                                                                                                                                                                           |
| ----- | --------------------------------------------- | -------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Repository and tool setup                     | High     | —                | Repo structure, strict TS configs, `.env.example`, `.gitignore`, docs/agent rules; raw agent logs started                                                                                                                                                                                                                              |
| 1     | Database and seed data                        | High     | Phase 0          | Prisma enums/models/relations/indexes/constraints, migration `0001_init`, deterministic idempotent seed, generated Prisma client                                                                                                                                                                                                       |
| 2     | Truck and capacity services                   | High     | Phase 1          | Truck list/detail/create/update/status APIs, temperature compatibility helper, capacity aggregation helper, eligibility helper                                                                                                                                                                                                         |
| 3     | Booking engine + idempotency + Redis cache    | High     | Phase 2          | Atomic split allocation, sorted row locks, capacity re-read, durable scoped idempotency for bookings + emergency/IoT alerts, canonical hash, audit writes, error mapping, bounded transient retries, Redis Stack read-response cache + invalidation, best-effort MailHog booking-confirmation email                                    |
| 4     | Emergency and rescue planner                  | High     | Phase 2, Phase 3 | Emergency creation + truck policy + affected cargo, deterministic eligibility filters, scoring/breakdowns/reasons, incomplete-plan marking, plan storage, local offline triage assistant boundary                                                                                                                                      |
| 5     | Dispatcher approval and audit                 | High     | Phase 4          | Approval/rejection transactions with version conflict, sorted truck locks, revalidation, source release/destination reservation, audit events                                                                                                                                                                                          |
| 6     | Frontend operations console                   | High     | Phase 2–5        | Required screens wired to the real API with loading/empty/error/conflict/pending states, accessibility, design tokens and local triage panel                                                                                                                                                                                           |
| 7     | Docker, verification and submission readiness | High     | All              | Dockerfiles, Compose (Postgres + Redis Stack + pgAdmin + MailHog), startup migration/seed, clean-volume test, all checks passing, README/agent log complete                                                                                                                                                                            |
| 8     | PRD v1 alignment (implemented)                | High     | Phases 1–7       | Additive `/api/v1` surface (hubs, `Truck.version`, derived slots, telemetry, disruptions, `RescuePlan.revision`, two-step approve/execute, audit alias, simulations), migration `0004_v1_prd_alignment`, legacy adapters, OpenAPI, frontend slots/telemetry/execute/Load Tests, tests and docs updated (`skills/prd-writer/PRD.md` §8) |

Phases are sequential for core invariants; do not start Phase 4–5 before booking locking/idempotency foundations are implemented and tested. UI can start screen scaffolding parallel to backend once API contracts are fixed, but final UI mutations must call the real backend. Phase 8 is the completed additive PRD v1 alignment layered on the existing application without breaking legacy `/api` or demo flows.

### Suggested time budget

| Phase group                         |        Time |
| ----------------------------------- | ----------: |
| Repository and setup                |      25 min |
| Prisma schema, migrations, seed     |      40 min |
| Truck and booking engine            |      90 min |
| Emergency and rescue workflow       |      75 min |
| Frontend operations console         |      65 min |
| Docker, tests, README, final checks |      45 min |
| **Total**                           | **6 hours** |

This is a focused prototype estimate. If time is lost, reduce UI polish and optional CRUD rather than removing concurrency tests or atomicity.

## 3. Task Breakdown by Phase

### Phase 0 — Repository and tool setup (Priority: High)

Tasks:

- Ensure repo structure follows `skills/architecture-writer/ARCHITECTURE.md` and frontend docs; keep single-command Docker target.
- Confirm TypeScript strict mode for frontend and backend (no `any`).
- Provide `.env.example` and `.gitignore` at root/backend/frontend; never commit secrets or real `.env`.
- Keep the migrated requirement content under `skills/` as the source; maintain the project docs set (`skills/prd-writer/PRD.md`..`skills/debugging-writer/DEBUGGING.md`).
- Set up agent rules/skills sources and run `scripts/sync-agent-rules.sh`; verify `--check`.
- Preserve raw AI coding agent logs in `git-log.md` from the start.

Dependencies: none.
Deliverables/milestone: both apps compile; repository structure documented; agent adapters synced; no secrets committed.
Exit criteria: `pnpm install` works per package; TypeScript configs compile; docs/rules present; no generated adapter hand edits.

### Phase 1 — Database and seed data (Priority: High)

Tasks:

- Define Prisma enums/models/relations/indexes per `skills/backend-writer/DATABASE.md` (`Truck`, `TruckTemperatureZone`, `Shipment`, `Booking`, `BookingAllocation`, `Emergency`, `RescuePlan`, `RescueAllocation`, `IdempotencyRecord`, `AuditLog`).
- Add constraints (positive capacities/pallets, min<=max temps, coordinate bounds, unique keys, one-active-booking-per-shipment policy, sourceAllocationId link).
- Generate and apply migration `0001_init`; review SQL for constraints/partial indexes not expressible in Prisma schema.
- Implement deterministic, idempotent `backend/src/seed/seed.ts` with fleet, shipments and active allocations from `skills/backend-writer/DATABASE.md` — `9. Seed Data`.
- Configure `prisma generate/migrate/deploy/seed` scripts.

Dependencies: Phase 0.
Milestone/deliverable: PostgreSQL starts; migrations apply from empty DB; seed safe to repeat; Prisma client builds.
Exit criteria: `pnpm prisma:migrate`, `pnpm db:seed` (twice) succeed; no duplicate seed rows; `GET /health/ready` reports database ready.

### Phase 2 — Truck and capacity services (Priority: High)

Tasks:

- Implement shared helpers: error/AppError + one middleware, success envelope, async handler, bounded pagination, idempotency hashing, request extraction.
- Implement temperature-range compatibility helper: truck zone fully contains shipment required range (boundary inclusive as documented; keep consistent in tests).
- Implement capacity aggregation: sum active `BookingAllocation` rows plus active rescue reservations inside transaction; never store `availableCapacity`.
- Implement operational eligibility helper: truck `AVAILABLE` for new allocations; cooling-failed truck never rescue candidate.
- Implement trucks feature per file pattern: list/detail with capacity breakdown, create, patch status/route/location/capacity/zones; validation (Zod, UUID, positive capacity, valid temps, unique truckNumber); audit writes; capacity reduction guard.

Dependencies: Phase 1.
Milestone/deliverable: Truck APIs and capacity/temperature helpers operational with unit tests.
Exit criteria: capacity matches seeded allocations; temperature boundary tests pass; invalid inputs rejected; truck changes audited.

### Phase 3 — Booking engine and idempotency (Priority: High)

Tasks:

1. Zod schema for booking/shipment request; reject unknown fields; canonicalization + canonical request hash.
2. Require `Idempotency-Key`; implement durable `IdempotencyRecord` handling (scoped `(scope, key)` unique: `BOOKING` for bookings, `EMERGENCY` for emergency/IoT alerts; request hash, stored response, processing/completed states; no in-memory maps).
3. Candidate truck selection (status `AVAILABLE`, temperature covers shipment range, route preference) and deterministic split allocation (route fit, remaining capacity descending, stable truck ID).
4. PostgreSQL transaction: lock selected truck rows in sorted ID order with `SELECT ... FOR UPDATE`; recompute active capacity after locks; all-or-nothing allocation.
5. Persist booking + all allocations; if insufficient, rollback with no partial rows; error mapping (`409 INSUFFICIENT_CAPACITY`, `409 SHIPMENT_ALREADY_BOOKED`, `422 NO_TEMPERATURE_COMPATIBLE_TRUCK`, `400 IDEMPOTENCY_KEY_REQUIRED`, `409 IDEMPOTENCY_KEY_REUSED`, documented retry conflict).
6. Durable idempotency behavior under concurrency: unique-constraint serialization, replay same key+hash, key reuse conflict, never two bookings, stored response in same transaction.
7. Booking list/detail/cancel; cancel releases active allocations atomically and is idempotent/clear already-cancelled; audit events for create/cancel/conflict.
8. Tests: unit for allocation distribution/hashing/state transitions; integration against real PostgreSQL for create, split, rollback, replay, key misuse, concurrent last slot; no SQLite/mocks for concurrency.

Dependencies: Phase 2.
Milestone/deliverable: Booking engine complete with all-or-nothing split allocation and durable idempotency.
Exit criteria: all booking scenarios A–E pass; concurrent booking never exceeds capacity; no partial booking returned; idempotency survives restart.

### Phase 4 — Emergency creation and rescue planner (Priority: High)

Tasks:

1. Emergency Zod schema and creation transaction: persist emergency, apply truck status policy (`COOLING_FAILURE` -> `OUT_OF_SERVICE`; explicit policy for `TEMPERATURE_BREACH`), find active allocations on affected truck -> affected shipments/pallets, write audit events.
2. Emergency list/detail endpoints (filters status/severity/type; detail includes affected cargo + rescue plans).
3. Planner handler: Stage A deterministic eligibility filters (candidate `AVAILABLE`, not affected truck, temperature zone covers shipment range, sufficient remaining capacity, explicit route policy, not incompatibly committed); record rejected candidate reasons.
4. Stage B deterministic scoring on eligible candidates only: weights in one module (`distance` 40, `eta` 30, `capacityFit` 20, `routeCompatibility` 10); normalize factors 0–100; deterministic tie-breaks; missing location/ETA -> documented neutral policy + exposed limitation.
5. Allocate proposed pallets to candidates; mark complete vs incomplete coverage; incomplete plan cannot be approved as complete; persist `RescuePlan` (`PENDING_APPROVAL`, plannerVersion `heuristic-v1`, explanation JSON) and `RescueAllocation` proposals (`PROPOSED`) without reserving capacity or dispatching.
6. Plan list/detail endpoints; audit events.
7. Unit tests for eligibility/scoring/tie-breaks/neutral fallback; integration tests for emergency creation/affected cargo/plan generation/determinism/exclusions.

Dependencies: Phase 2, Phase 3 (capacity/booking allocations).
Milestone/deliverable: Emergency workflow + deterministic rescue recommendations.
Exit criteria: incompatible temperature and insufficient capacity candidates excluded before scoring; same input produces same ordering/scores; unable-to-cover result clearly incomplete; unaffected truck status policy documented.

### Phase 5 — Dispatcher approval and audit (Priority: High)

Tasks:

1. Approval endpoint transaction: conditional transition where `status = PENDING_APPROVAL` and `version = expectedVersion`; if not exactly one affected row -> `409 RESCUE_PLAN_ALREADY_PROCESSED`.
2. Lock candidate trucks in sorted ID order (same order as booking); revalidate status/temperature/capacity inside transaction (`409 RESCUE_CAPACITY_CHANGED` if changed).
3. Atomically transfer/release source `BookingAllocation` quantity and create destination rescue reservation without double-counting pallets; update plan/emergency state consistently (`APPROVED` -> `DISPATCHED` per chosen state machine; incomplete plans blocked).
4. Rejection endpoint: only pending plan; conditional version transition; record dispatcher label, reason, timestamp; rejected plan not approvable later; audit events.
5. Audit log endpoint + append-only writes across all features (truck changes, booking create/cancel, allocations, emergencies, rescue plan generate/approve/reject/dispatch, idempotency conflicts); metadata without secrets/personal data.
6. Dashboard overview endpoint: all KPIs derived from DB.
7. Tests: unit state transitions; integration against PostgreSQL for approval, duplicate prevention, concurrent approvals (one success, one conflict), no duplicate reservations/dispatch on retry, rejected plan cannot be approved, audit entries.

Dependencies: Phase 4.
Milestone/deliverable: Conflict-safe rescue approval/rejection and complete audit trail.
Exit criteria: scenario G passes; one set of rescue allocations exists; two concurrent approvals yield one success and one `409`; retry does not duplicate dispatch; audit entries append-only.

### Phase 6 — Frontend operations console (Priority: High)

Tasks:

- Scaffold/reuse design-system components using tokens (`styles/tokens`), following layer import direction and naming conventions from `frontend/skill-docs/`.
- Implement domain services and HTTP calls via `services/http` only; align frontend types with backend contracts; TanStack Query for server state; refresh/invalidate queries after mutations.
- Build required screens per `skills/prd-writer/PRD.md` FR-08 and `frontend/skill-docs/design-system-writer/DESIGN.md` — `8. Navigation and Page Layouts`: Dashboard overview; Trucks list + create/edit; Bookings list + booking form (+ cancel); Emergencies list + create; Emergency detail + affected cargo + generate plan; Rescue plan detail with candidates/explanations + approve/reject; Audit log list.
- Handle loading, empty, error, pending, conflict, success/warning/critical states; disable actions while pending; plain-language conflict messages; no fake success; accessible labels/focus/semantics; keyboard-operable dialogs; status color+label/icon.
- Update registries: `frontend/skill-docs/04-components.md` (new components), `06-services.md` (new services), `10-mocks.md` (if any), `11-roadmap.md` (completed pages).

Dependencies: Phases 2–5 API contracts (contracts can be fixed earlier).
Milestone/deliverable: Functional operations console exercising the real backend.
Exit criteria: user can complete core demo workflows through UI; all mutations call real backend; `frontend/skill-docs/13-review-checklist.md` rules satisfied; `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` pass.

### Phase 7 — Docker, verification and submission readiness (Priority: High)

Tasks:

- Backend Dockerfiles for frontend/backend and root `docker-compose.yml` with PostgreSQL healthcheck, backend waiting for DB, `prisma migrate deploy` + idempotent seed on startup, correct frontend API URL.
- Frontend container runs the Next.js dev target (`next dev`) on port 3000 mapped to WEB_PORT and depends on the backend healthcheck (`/health/ready`) so the console starts after migrations/seed; backend CORS allows the web origin. Production Dockerfile stages remain available.
- Test from a clean Docker volume: stop old containers, fresh volume, run `docker compose up --build`, wait health, open console, exercise all demo scenarios; restart and verify data persists.
- Run all checks; update README (single command at top, actual agents used, limitations, demo flow); verify `git-log.md` contains original unmodified agent logs; no secrets committed.
- Complete submission checklist from `skills/plan-writer/PLAN.md` — `10. Submission Checklist`.

Dependencies: All phases.
Milestone/deliverable: Evaluator-ready repository.
Exit criteria: clean checkout starts with `docker compose up --build`; all checks pass; all seven demo scenarios demonstrable or automated; docs consistent; `.env`/secrets excluded.

### Phase 8 — PRD v1 alignment (Priority: High — implemented)

Tasks (implemented; tracked in detail by `skills/prd-writer/PRD.md` §8 and `backend/README.md` / `frontend/README.md`):

- [x] Migration `0004_v1_prd_alignment`: `Hub` table + optional `Truck`/`Shipment` hub links, `Truck.version`, `RescuePlan.revision` (in-place rename), `TelemetryReading`, `EmergencyType` `BREAKDOWN`/`DELAY`, `IdempotencyScope` `TELEMETRY`, `IdempotencyRecord.statusCode`/`expiresAt` backfill, CHECK constraints/indexes.
- [x] Shared idempotency `statusCode`/`expiresAt` with 24-hour TTL reset, `TRUCK_VERSION_CONFLICT` error code and scoped conflict audits (`BOOKING`/`EMERGENCY`/`TELEMETRY`).
- [x] Trucks v1: `version` in DTOs and system status increments, optional `expectedVersion`, hub resolution, derived `TruckSlot` projection endpoint (`GET /api/v1/trucks/:truckId/slots`) without persistence.
- [x] Telemetry ingestion `POST /api/v1/trucks/:truckId/telemetry`: required `Idempotency-Key`, lock/validate truck, deterministic breach/severity, reading persistence, open-breach reuse or shared-helper creation, `MAINTENANCE` status + version increment, audits, replay/reuse/expiry semantics.
- [x] v1 bookings `/api/v1/bookings` with `spoilageDeadline` alias, hub resolution, `BOOKING_ROLLED_BACK` audit outside rolled-back transactions, cancel guard blocking active `RESERVED`/`DISPATCHED` rescue allocations.
- [x] Disruptions v1 `/api/v1/disruptions` + expanded truck-status policy (`BREAKDOWN`/`DELAY`), shared in-transaction emergency creation helper, legacy emergency detail adapters.
- [x] Rescue v1: `revision` rename, plan generation/list/detail using `disruptionId`/`revision`, two-step `approve` (`APPROVED`, allocations `RESERVED`, no email) and `execute` (`DISPATCHED`, allocations `DISPATCHED`, one best-effort email after commit), pending-only reject with `expectedRevision`, stale/competing 409 conflicts, legacy one-step approve preserved.
- [x] Simulations `POST /api/v1/simulations/flash-surge` and `/retry-storm`: bounded validation, isolated synthetic truck with unique temperature range, real booking/idempotency services with confirmation email disabled, PostgreSQL-derived results, cleanup in `finally`, `SIMULATION_*_COMPLETED` audits.
- [x] OpenAPI updated for all `/api/v1` paths/schemas while keeping legacy `/api` paths; seed updated with 4 hubs, hub links, `revision`, telemetry reading, idempotency `statusCode`/`expiresAt`.
- [x] Frontend: services target `/api/v1` (search/dashboard stay `/api`), `useTruckSlots`/`useTruckTelemetry`/`useSimulations`, Truck detail slots + telemetry form, RescuePlanDetail approve→execute flow, Load Tests screen and nav item, tests updated.
- [x] Docs updated: `skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `skills/features-writer/FEATURES.md`, `skills/plan-writer/PLAN.md`, `skills/testing-writer/TESTING.md`, `backend/README.md`, `frontend/README.md`, root `README.md`, `skills/readme-writer/README.md`.

Dependencies: Phases 1–7.
Milestone/deliverable: additive `/api/v1` contract, legacy compatibility and new UI surfaces implemented and covered by tests.
Exit criteria: migration/seed apply on PostgreSQL; v1 unit + real-PostgreSQL integration suites (version/hubs/slots, telemetry, bookings alias/rollback/cancel, disruptions, two-step approve/execute + email dedup + legacy compatibility, simulations) pass; frontend tests for slots/telemetry/execute/simulations pass; OpenAPI contract tests pass; docs consistent.

## 4. Dependency and Ordering Summary

```text
Phase 0 setup
   -> Phase 1 DB + seed
        -> Phase 2 trucks + capacity/temperature helpers
             -> Phase 3 booking + durable idempotency
                  -> Phase 4 emergency + deterministic planner
                       -> Phase 5 approval/rejection + audit + dashboard
                            -> Phase 6 frontend screens (contracts fixed earlier)
                                 -> Phase 7 Docker + verification + submission

Cross-cutting throughout: tests (unit + real PostgreSQL integration), audit writes,
validation/error envelopes, agent logs, docs updates, check commands.
```

## 5. Milestones and Deliverables Checklist

- [ ] Phase 0: repo structure, strict TS, env examples, docs/rules, adapter sync, agent logs started.
- [ ] Phase 1: schema + migration + repeatable seed; DB readiness works.
- [ ] Phase 2: truck APIs, capacity derived from active allocations, temperature-helper tests.
- [ ] Phase 3: atomic split booking, rollback, durable idempotency, concurrent last-slot test.
- [ ] Phase 4: emergency creation with policy + affected cargo; deterministic planner with explanations/limitations/incomplete marking.
- [ ] Phase 5: one-winner approval, no duplicate reservations, rejection flow, audit + dashboard.
- [ ] Phase 6: all seven operations console screens wired to real backend with full states + accessibility.
- [ ] Phase 7: `docker compose up --build` clean-start verified; all checks pass; README + git-log ready.
- [x] Phase 8: PRD v1 alignment implemented (additive `/api/v1` surface, migration 0004, legacy compatibility adapters, frontend slots/telemetry/execute/Load Tests, tests and docs synced); see verification summary below.

## 6. Cross-Cutting Workstreams

### Database and backend setup

- Follow `skills/backend-writer/DATABASE.md`: schema/migration, seed, feature folder pattern, transactions/locks, durable idempotency, error middleware, Zod validation, structured logging.
- Verify with `pnpm typecheck`, `pnpm test`, `pnpm build`; integration tests against real PostgreSQL.

### Frontend and UI implementation

- Follow `frontend/skill-docs/` and `frontend/skill-docs/design-system-writer/DESIGN.md`: layers, naming, tokens only, services boundary, TanStack Query, real backend mutations, loading/empty/error/conflict/success states, accessibility.
- Verify with `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` and `frontend/skill-docs/13-review-checklist.md`.

### API development and integration

- Implement per `skills/api-spec-writer/API.md` envelopes, error codes, validation and pagination; keep frontend service types aligned; no invented client-facing codes except scaffold `NOT_IMPLEMENTED` until implemented.
- Refresh server data after mutations; show conflicts clearly.

### Agents and MCP

- No runtime AI agents/MCP for this prototype. Maintenance workflow uses `skills/agents-writer/AGENTS.md`: update rule/skill sources, run sync, preserve `git-log.md`; no paid AI APIs.

### Testing, deployment and production readiness

- Use `skills/testing-writer/TESTING.md`: unit + real PostgreSQL integration tests for all seven scenarios; UI/UX checks; no mocks for final backend.
- Docker Compose clean-start verification; health/readiness; migrations applied automatically; seed idempotent; no secrets committed. Production hardening (TLS, auth, monitoring, backups) is out of scope and disclosed as limitation.

### Testing plan

- Unit tests: temperature range compatibility, capacity calculation, allocation distribution, rescue candidate eligibility, score normalization and tie-breaking, request canonicalization/hash, state transition rules.
- Real PostgreSQL integration tests: create booking; split booking across trucks; rollback failed split booking; replay idempotent request; reject key reuse with different payload; concurrent/stress last-slot booking; emergency creation with affected cargo; emergency idempotency (replay, key misuse, concurrent retries, rollback); rescue plan generation with local triage assistant; rescue plan approval; concurrent/stress approvals; competing plans with spare capacity; verify no duplicate destination reservation.
- Do not use SQLite as a substitute for PostgreSQL concurrency tests. Locking and transaction behavior must be tested against the database engine used by the application.
- Core concurrency example: a truck with capacity 10 and 8 active allocations has 2 free slots; two concurrent 2-pallet booking requests must yield exactly one success, one conflict, and total active allocations of 10 (never 12), with no partial allocation rows for the failed booking.
- Stress, retry and caching verification: high-contention concurrent booking/approval/telemetry tests; bounded retries only for known transient PostgreSQL conflicts (`src/shared/retry.ts`) with unit tests for the retry predicate/attempt cap; unit + integration tests for Redis cache get/set/version/TTL, `X-Cache: HIT/MISS/BYPASS`, mutation invalidation and Redis-unavailable bypass. `Cache-Control: no-store` stays on `/api` and `/api/v1` responses while Redis is the server-side read cache; no message queue.

### Error handling and observability

- Use one typed application error class and one Express error middleware.
- Return stable error codes and structured envelopes; never expose raw database errors, SQL, secrets or stack traces.
- Log request ID, route, duration and error code; log transaction conflict retries; never log credentials or full sensitive payloads.
- Include health/readiness endpoints; avoid swallowing transaction errors.

### PRD v1 alignment verification summary

Implemented artifacts (see `skills/prd-writer/PRD.md` §8 and `backend/README.md` / `frontend/README.md`):

- Backend: migration `0004_v1_prd_alignment`; `hubs`, `telemetry`, `disruptions`, `simulations` modules; v1 routers/adapters (`trucks.v1.router.ts`, `rescue.adapters.ts`, `emergencies.adapters.ts`); shared idempotency `statusCode`/`expiresAt`; derived slots; two-step rescue decision transaction; OpenAPI v1 paths; seed updates.
- Backend tests: unit `trucksSlots`, `telemetry`, `simulationsValidation`, `revisionMappings` and extended docs contract; real-PostgreSQL integration `trucksV1`, `bookingsV1`, `telemetry`, `disruptionsRescueV1`, `simulations` (version/hubs/slots, alias/rollback/cancel guard, telemetry replay/reuse/expiry/concurrency, disruptions policy, approve/execute/reject conflicts + email dedup, legacy compatibility, bounded simulations + cleanup). Integration helpers truncate `Hub` and `TelemetryReading`.
- Frontend: `/api/v1` domain services (`trucks`, `bookings`, `emergencies`, `rescue`, `audit`, new `simulations`); hooks `useTruckSlots`, `useTruckTelemetry`, `useSimulations`, updated `useRescuePlanDetail`; `TruckSlots`, `TruckTelemetryForm`, approve/execute `RescueDecisionPanel`, `/simulations` Load Tests page and `Load Tests` sidebar item; service/hook/component tests updated.
- Docs: `skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md` (section 16 `/api/v1` contract + legacy compatibility notes), `skills/backend-writer/DATABASE.md`, `skills/features-writer/FEATURES.md`, `skills/plan-writer/PLAN.md`, `skills/testing-writer/TESTING.md`, `backend/README.md`, `frontend/README.md`, root `README.md` and `skills/readme-writer/README.md`.

Verification notes (documentation pass):

- Prettier checks passed using the repository config:
  - direct check of the 10 updated markdown docs (`pnpm exec prettier --config .prettierrc --check ...` from `backend/`) — all matched files use Prettier code style;
  - `cd backend && pnpm format:check` — passed;
  - `cd frontend && pnpm format:check` — passed.
- Backend unit suite passed: `cd backend && pnpm test:unit` -> 15 test files, 75 tests passed (includes `docs.test.ts` OpenAPI contract, `revisionMappings.test.ts`, `telemetry.test.ts`, `trucksSlots.test.ts`, `simulationsValidation.test.ts`).
- PostgreSQL-backed integration suites and typecheck/build/lint were not run during this documentation-only pass; run them with PostgreSQL/Redis/MailHog available before submission:
  - `cd backend && pnpm typecheck && pnpm format:check && pnpm test && pnpm build`
  - `cd frontend && pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build`
  - `docker compose up --build` (clean volume applies migrations 0001–0004 and seed; `/health/ready` green).
- Remaining notes: `/api` compatibility surface stays intentionally (legacy emergency/rescue DTOs keep `version`/`emergencyId`, legacy approve one-step sends dispatch email); global search and dashboard overview remain `/api`-only; there is no Hub CRUD endpoint; telemetry is HTTP payload ingestion (no real IoT broker); `TruckSlot` is never persisted; simulations are bounded in-process runs with best-effort synthetic truck cleanup and no confirmation emails; `IdempotencyRecord` rows expire/reset after 24 hours.
- `node scripts/sync-agent-rules.mjs --check` currently reports 51 out-of-date generated adapters (pre-existing working-tree drift); they were not regenerated in this documentation-only pass because generated adapters must not be hand-edited. Run `node scripts/sync-agent-rules.mjs` only when skill/rule/agent sources change and adapter updates are permitted.

## 7. Risks and Mitigations

| Risk                               | Problem                                             | Mitigation                                                                                                                                                                             |
| ---------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overselling / partial split        | Concurrent booking race or partial commit           | Postgres transaction + sorted `SELECT ... FOR UPDATE` + capacity recomputed inside tx + all-or-nothing rollback + concurrent integration test                                          |
| Idempotency duplicates             | Concurrent same-key retries                         | Unique `IdempotencyRecord(scope, key)` + canonical hash + stored response in same transaction + DB serialization, never in-memory map; handles bookings and emergency/IoT alerts       |
| Deadlocks                          | Inconsistent lock order between booking and rescue  | Always lock truck IDs in sorted order across operations; bounded retry helper (`src/shared/retry.ts`, max 3, jitter) only for known transient conflicts; business errors never retried |
| Duplicate rescue dispatch          | Two approvals race or retry duplicates              | Conditional status+version transition, one-row update check, revalidate/re-reserve atomically, retry-safe design, concurrent test                                                      |
| Double-counted pallets             | Source and rescue allocations both remain active    | `sourceAllocationId` link; transfer/release source quantity and create destination reservation atomically                                                                              |
| Wrong rescue recommendations       | Score overrides eligibility or non-determinism      | Stage A hard filters before Stage B scoring; weights in one module; deterministic tie-breaks; neutral missing-data policy exposed                                                      |
| Scope creep                        | Adding auth/infra/paid APIs                         | Enforce out-of-scope list in PRD/rules; flag assumptions; review against acceptance criteria                                                                                           |
| Fake UI success                    | UI optimistically shows success on failure/conflict | Real mutations only, disable while pending, plain-language error/conflict states, refresh after mutation, no fake success                                                              |
| SQLite/mock tests hiding race bugs | Non-representative concurrency tests                | Mandatory real PostgreSQL for transaction/concurrency tests; no mocks for final backend                                                                                                |
| Secret leakage                     | Committing `.env` / connection strings              | `.gitignore` env files; placeholders only in `.env.example`; verify before submission                                                                                                  |
| Agent drift between tools          | Generated adapters edited by hand or out of sync    | Single source in `rules/`+`.commandcode/skills/`; run sync and `--check`; never hand-edit adapters                                                                                     |
| Lost submission evidence           | Rewritten/summarized agent logs                     | Preserve raw `git-log.md`; never rewrite to look cleaner                                                                                                                               |

## 8. Definition of Done

- All acceptance scenarios A–G demonstrable through UI and/or automated tests; backend enforces all invariants against real PostgreSQL.
- All checks pass: backend `pnpm typecheck`, `pnpm test`, `pnpm build`; frontend `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` plus `frontend/skill-docs/13-review-checklist.md`; adapter sync check if rules/skills changed.
- `docker compose up --build` works from a clean checkout and health/readiness are green.
- No secrets, real `.env` files or local volumes committed.
- Documentation consistent with implementation: `skills/prd-writer/PRD.md`..`skills/debugging-writer/DEBUGGING.md`, README single-command at top, agents used listed, limitations disclosed, `git-log.md` preserved.
- No unverified feature claims; assumptions flagged; commits only if the human asks.

## 9. AI Coding Agent Workflow

Use an incremental workflow rather than asking an agent to generate the entire repository in one prompt.

Recommended prompt sequence:

1. Read PRD, database schema, API spec, and implementation plan. Summarize assumptions and identify conflicts before coding.
2. Create repository structure and project setup only.
3. Implement Prisma schema, migrations, and seed data.
4. Implement truck and temperature domain helpers with tests.
5. Implement booking transaction, locking, idempotency, and PostgreSQL integration tests.
6. Implement emergency and local rescue planner with tests.
7. Implement approval transaction and concurrency tests.
8. Implement frontend screens and API integration.
9. Implement Docker Compose and verify clean startup.
10. Review the entire repository against the acceptance criteria. Fix issues without weakening invariants.

Agent instructions:

- Do not invent requirements.
- Do not skip tests for concurrency-critical behavior.
- Do not use in-memory state for idempotency or capacity.
- Do not use mock data as the final backend.
- Do not claim a feature works unless it has been run and verified.
- Preserve original agent logs for `git-log.md`.
- Keep all repository content in English.

## 10. Submission Checklist

- [ ] Public GitHub repository.
- [ ] TypeScript used in frontend and backend.
- [ ] Express backend.
- [ ] Next.js frontend.
- [ ] Prisma + PostgreSQL.
- [ ] Atomic split booking.
- [ ] Concurrent oversell prevention.
- [ ] Durable idempotency.
- [ ] Redis Stack read-response cache with version invalidation + RedisInsight dashboard.
- [ ] Best-effort local MailHog booking-confirmation email for new `CONFIRMED` bookings and rescue-dispatch email for complete approved/dispatched plans (no retry, no resend on replay or failed/duplicate approval retries).
- [ ] Emergency creation.
- [ ] Local rescue planner with deterministic hard filters.
- [ ] Concurrent dispatcher approval protection.
- [ ] Audit log.
- [ ] Functional operations console.
- [ ] Real PostgreSQL integration tests.
- [ ] Docker Compose starts full application.
- [ ] README puts `docker compose up --build` at the top.
- [ ] README lists actual AI coding agents used.
- [ ] `git-log.md` contains original unmodified agent logs.
- [ ] No secrets or local `.env` files committed.
- [ ] Clean-clone test completed before submission.

## 11. Known Prototype Limitations to Disclose

- No authentication or authorization, per assignment scope.
- No real IoT ingestion or ERP integration.
- No live GPS, road routing, or traffic-aware ETA.
- Rescue scoring is a deterministic heuristic (`heuristic-v1`), not a trained AI model. The local AI-assisted triage assistant (`local-heuristic` / `local-triage-v1`) is offline, rule-based decision support; it never overrides deterministic eligibility/capacity/scoring/completeness and requires no paid API key.
- No real dispatch-provider integration; approval records the prototype dispatch state.
- Redis Stack caches read-only `/api` GET responses (default TTL 60s, versioned keys invalidated on successful mutations, `redis/redis-stack` + RedisInsight dashboard on port 8001); PostgreSQL remains authoritative for capacity/idempotency/rescue state and Redis outage degrades to cache bypass. No message queue/broker (BullMQ/Kafka) or live SSE/WebSocket push.
- Booking-confirmation and rescue-dispatch emails are delivered only to local MailHog (SMTP 1025, UI 8025) with no real external email provider; delivery is best-effort, never retried, and never resent on idempotent replay or failed/duplicate approval retries.
- Single PostgreSQL database and modular monolith deployment.
- Clean-start verification: backend healthcheck gates frontend startup; `docker compose up --build` from a fresh volume verifies migrations/seed, `/health/ready` reports `redis: up`, pgAdmin (`5050`), RedisInsight (`8001`) and MailHog (`8025`) load, repeated API GETs show `X-Cache: MISS` then `HIT`, a mutation invalidates the cache version, and a new booking produces exactly one MailHog message.

---

## Reference: Implementation Plan

> Archival migrated requirement content so this skill stays self-contained. The primary sections above are authoritative if they differ.

### Implementation Plan

#### 1. Goal

Deliver a working, demonstrable prototype within the assignment's 5–6 focused-hour estimate, using:

- Next.js + TypeScript frontend.
- Express.js + TypeScript backend.
- Prisma ORM.
- PostgreSQL.
- Docker Compose.
- Zod validation.
- Vitest and Supertest.
- Local deterministic rescue planner.

Prioritize correctness of booking, capacity, idempotency, and rescue approval over visual polish.

#### 2. Architecture Decision

Use a modular monolith with two application services and one database:

```text
Browser
  |
  v
Next.js Operations Console
  |
  | HTTP / JSON
  v
Express API
  |
  v
Domain modules
  |-- Trucks
  |-- Bookings
  |-- Idempotency
  |-- Emergencies
  |-- Rescue Planner
  |-- Dispatcher Decisions
  |-- Audit
  |
  v
Prisma
  |
  v
PostgreSQL
```

Do not add BullMQ/message queues, microservices, or a paid AI API for this scope. Redis is used only for read-response caching with invalidation.

#### 3. Repository Layout

```text
rajtech-cold-chain/
├── frontend/
│   ├── src/app/
│   ├── src/components/
│   ├── src/lib/
│   ├── src/hooks/
│   ├── src/types/
│   ├── Dockerfile
│   └── package.json
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/
│   │   ├── modules/
│   │   │   ├── trucks/
│   │   │   ├── bookings/
│   │   │   ├── emergencies/
│   │   │   ├── rescue/
│   │   │   └── audit/
│   │   ├── shared/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── README.md
├── git-log.md
├── .env.example
├── .gitignore
└── package.json
```

#### 4. Build Phases

##### Phase 0: Repository and tool setup

- Create a public GitHub repository.
- Initialize frontend and backend TypeScript projects.
- Add strict TypeScript settings.
- Add root scripts if useful.
- Create `.gitignore` and `.env.example`.
- Start capturing original AI coding agent logs immediately.

Exit criteria:

- Both apps compile.
- Repository structure is committed.
- No secrets are committed.

##### Phase 1: Database and seed data

- Define Prisma enums and models.
- Add relations, indexes, and constraints.
- Generate and apply migrations.
- Create deterministic seed data for frozen and chilled trucks.
- Seed sample shipments and allocations.

Exit criteria:

- PostgreSQL starts.
- Migrations run from an empty database.
- Seed is safe to run repeatedly or is guarded against duplicates.
- Prisma client generation succeeds.

##### Phase 2: Truck and capacity services

Implement:

- List truck details.
- Create/update truck.
- Temperature zone compatibility helper.
- Capacity aggregation helper.
- Operational eligibility helper.

Important:

- Do not store a mutable `availableCapacity` number as the source of truth.
- Calculate remaining capacity from active capacity-consuming allocations.
- Include rescue reservations in capacity accounting.
- Enforce positive integer pallet quantities.

Exit criteria:

- Capacity result matches seeded allocations.
- Temperature boundary behavior is covered by tests.

##### Phase 3: Booking engine

Implement booking in this order:

1. Zod request schema.
2. Stable request canonicalization and hash.
3. Idempotency key handling.
4. Candidate truck selection.
5. Transaction and sorted row locks.
6. Capacity re-read inside transaction.
7. Deterministic split allocation.
8. Booking and allocation writes.
9. Idempotency response persistence.
10. Audit event.
11. Error mapping.

Concurrency strategy:

- Use a PostgreSQL transaction.
- Lock selected truck rows using `SELECT ... FOR UPDATE`.
- Always lock truck IDs in a stable sorted order.
- Recompute active allocations after acquiring locks.
- Use a consistent lock order in booking and rescue code.
- Handle known transient transaction conflicts with bounded retry only.
- Never retry a non-idempotent external side effect. The best-effort MailHog booking-confirmation and rescue-dispatch emails are never retried and never block the committed booking or approval; this prototype has no real external dispatch provider.

Idempotency implementation note:

- A unique constraint on the idempotency key is mandatory.
- Concurrent same-key requests must be serialized by the database uniqueness mechanism.
- The request hash must be checked before returning a prior result.
- Persist the response in the same transaction as the booking.
- Consider PostgreSQL `INSERT ... ON CONFLICT` or handling the unique violation safely. Do not rely on an in-memory Map.

Exit criteria:

- Normal booking passes.
- Split booking passes.
- Insufficient capacity leaves no partial rows.
- Same key replays.
- Same key with different payload conflicts.
- Concurrent last-slot test proves no oversell.

##### Phase 4: Emergency and rescue planner

Implement:

1. Create emergency.
2. Update affected truck status under a documented policy.
3. Query active cargo allocations on the truck.
4. Generate eligible rescue candidates.
5. Reject incompatible temperature candidates before scoring.
6. Score eligible candidates deterministically.
7. Store plan and explanation snapshot.
8. Expose plan details.

Planner rules:

- A candidate must be available.
- A candidate must not be the failed truck.
- Candidate temperature zone must fully contain the shipment's required range.
- Candidate must have sufficient remaining capacity for its proposed pallet quantity.
- Route policy must be explicit.
- Score must not override eligibility.
- If complete rescue is impossible, return a clearly marked incomplete result and do not allow it to be approved as a complete rescue.
- Use deterministic local calculations. Do not call a paid LLM.

Exit criteria:

- Temperature-incompatible truck is excluded.
- Insufficient-capacity truck is excluded.
- Eligible candidates include reasons and score breakdown.
- Same input data produces same plan ordering and scores.

##### Phase 5: Dispatcher approval and audit

Implement:

- Conditional state transition using `status = PENDING_APPROVAL` and expected version.
- Candidate truck row locks.
- Capacity and temperature revalidation inside transaction.
- Source allocation transfer/release and destination reservation atomically.
- Audit log writes.
- Rejection with reason.
- Conflict responses for stale or already-processed plans.

Important:

- A plan generation is only a recommendation. It must not reserve capacity unless the product design explicitly introduces temporary holds with expiry.
- Approval is the point where capacity is committed.
- Two simultaneous approvals must not produce two dispatches.
- A rescue transfer must not double-count the same pallets on source and destination trucks.

Exit criteria:

- One of two concurrent approvals succeeds.
- The other receives a conflict.
- Exactly one set of rescue allocations exists.
- Rejected plan cannot be approved.

##### Phase 6: Frontend operations console

Build a compact functional UI:

1. Dashboard metrics.
2. Truck list and create/edit form.
3. Booking form and booking results.
4. Emergency list and create form.
5. Emergency detail and rescue planner.
6. Rescue plan details with approve/reject.
7. Audit log table.

Frontend implementation:

- Use TanStack Query for server state.
- Use local component state for simple UI state.
- Use React Hook Form + Zod for forms if time allows.
- Keep API types aligned with backend response contracts.
- Invalidate/refetch affected queries after mutations.
- Display conflict errors in plain language.
- Do not fake live updates. Manual refresh or query refetch is acceptable.

Exit criteria:

- User can complete the core demo workflows through the UI.
- UI shows loading, empty, success, and error states.
- All mutations call the real backend.

##### Phase 7: Docker and submission readiness

- Add Dockerfile for frontend and backend.
- Add PostgreSQL service and health check.
- Ensure backend waits for database readiness.
- Run `prisma migrate deploy` during backend startup.
- Seed deterministic demo data without duplicating it.
- Configure frontend-to-backend communication correctly.
- Test from a clean Docker volume.

Required command:

```bash
docker compose up --build
```

Test procedure:

1. Stop and remove previous containers.
2. Remove the test database volume if testing a fresh install.
3. Run the exact README command.
4. Wait for health checks.
5. Open the frontend.
6. Run all demo scenarios.
7. Restart containers and confirm persisted data remains.

Do not rely on host-installed Node.js, PostgreSQL, or Prisma.

#### 5. Suggested Time Budget

| Phase                               |        Time |
| ----------------------------------- | ----------: |
| Repository and setup                |      25 min |
| Prisma schema, migrations, seed     |      40 min |
| Truck and booking engine            |      90 min |
| Emergency and rescue workflow       |      75 min |
| Frontend operations console         |      65 min |
| Docker, tests, README, final checks |      45 min |
| **Total**                           | **6 hours** |

This is a focused prototype estimate. If time is lost, reduce UI polish and optional CRUD rather than removing concurrency tests or atomicity.

#### 6. Testing Plan

##### Unit tests

- Temperature range compatibility.
- Capacity calculation.
- Allocation distribution.
- Rescue candidate eligibility.
- Score normalization and tie-breaking.
- Request canonicalization / hash.
- State transition rules.

##### Integration tests with real PostgreSQL

- Create a booking.
- Split booking across trucks.
- Roll back failed split booking.
- Replay idempotent request.
- Reject key reuse with different payload.
- Run concurrent booking requests for the last slots.
- Create emergency and inspect affected cargo.
- Generate rescue plan.
- Approve rescue plan.
- Run two approvals concurrently.
- Verify no duplicate destination reservation.

Do not use SQLite as a substitute for PostgreSQL concurrency tests. Locking and transaction behavior must be tested against the database engine used by the application.

##### Core concurrency test example

Initial state:

- Truck capacity: 10.
- Active allocations: 8.
- Remaining capacity: 2.

Run two independent requests concurrently, each asking for 2 pallets.

Expected:

- Exactly one booking succeeds.
- The other fails with insufficient capacity / conflict.
- Total active allocations equal 10, never 12.
- No partial allocations remain for the failed booking.

#### 7. Seed Data

Suggested demo fleet:

| Truck     | Capacity | Temperature zone | Status      |
| --------- | -------: | ---------------- | ----------- |
| TRUCK-001 |       10 | -25 to -15°C     | AVAILABLE   |
| TRUCK-002 |        8 | 2 to 8°C         | AVAILABLE   |
| TRUCK-003 |       12 | -25 to -15°C     | AVAILABLE   |
| TRUCK-004 |       10 | 2 to 8°C         | AVAILABLE   |
| TRUCK-005 |        8 | -22 to -18°C     | MAINTENANCE |

Seed data should include:

- At least one frozen shipment.
- At least one chilled shipment.
- A shipment that requires split allocation.
- A truck with nearly full capacity for concurrency demonstration.
- A truck with active cargo for emergency demonstration.
- A temperature-incompatible candidate to prove filtering.

#### 8. Error Handling and Observability

- Use one typed application error class.
- Use one Express error middleware.
- Return stable error codes.
- Log request ID, route, duration, and error code.
- Do not log credentials or full sensitive payloads.
- Log transaction conflict retries.
- Include health/readiness endpoints.
- Avoid swallowing transaction errors.

#### 9. AI Coding Agent Workflow

Use an incremental workflow rather than asking an agent to generate the entire repository in one prompt.

Recommended prompt sequence:

1. Read PRD, database schema, API spec, and implementation plan. Summarize assumptions and identify conflicts before coding.
2. Create repository structure and project setup only.
3. Implement Prisma schema, migrations, and seed data.
4. Implement truck and temperature domain helpers with tests.
5. Implement booking transaction, locking, idempotency, and PostgreSQL integration tests.
6. Implement emergency and local rescue planner with tests.
7. Implement approval transaction and concurrency tests.
8. Implement frontend screens and API integration.
9. Implement Docker Compose and verify clean startup.
10. Review the entire repository against the acceptance criteria. Fix issues without weakening invariants.

Agent instructions:

- Do not invent requirements.
- Do not skip tests for concurrency-critical behavior.
- Do not use in-memory state for idempotency or capacity.
- Do not use mock data as the final backend.
- Do not claim a feature works unless it has been run and verified.
- Preserve original agent logs for `git-log.md`.
- Keep all repository content in English.

#### 10. Submission Checklist

- [ ] Public GitHub repository.
- [ ] TypeScript used in frontend and backend.
- [ ] Express backend.
- [ ] Next.js frontend.
- [ ] Prisma + PostgreSQL.
- [ ] Atomic split booking.
- [ ] Concurrent oversell prevention.
- [ ] Durable idempotency.
- [ ] Emergency creation.
- [ ] Local rescue planner with deterministic hard filters.
- [ ] Concurrent dispatcher approval protection.
- [ ] Audit log.
- [ ] Functional operations console.
- [ ] Real PostgreSQL integration tests.
- [ ] Docker Compose starts full application.
- [ ] README puts `docker compose up --build` at the top.
- [ ] README lists actual AI coding agents used.
- [ ] `git-log.md` contains original unmodified agent logs.
- [ ] No secrets or local `.env` files committed.
- [ ] Clean-clone test completed before submission.

#### 11. Known Prototype Limitations to Disclose

- No authentication or authorization, per assignment scope.
- No real IoT ingestion or ERP integration.
- No live GPS, road routing, or traffic-aware ETA.
- Rescue scoring is a deterministic heuristic, not a trained AI model.
- No real dispatch-provider integration; approval records the prototype dispatch state.
- Single PostgreSQL database and modular monolith deployment.
