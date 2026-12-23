# ColdChain Pro — Testing and QA Guide (skills/testing-writer/TESTING.md)

> Testing source of truth derived from `skills/plan-writer/PLAN.md`, `skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `backend/README.md`, `rules/scoped/backend.md`, and `frontend/skill-docs/09-testing.md`.

## 1. Testing Strategy

The prototype is judged on correctness of capacity, atomic split booking, durable idempotency, deterministic rescue planning, conflict-safe approvals and the additive PRD v1 alignment (truck versioning, derived slots, telemetry breach handling, two-step rescue approve/execute and bounded simulations). Testing is layered:

| Layer                   | Scope                                                                 | Runs against                             |
| ----------------------- | --------------------------------------------------------------------- | ---------------------------------------- |
| Unit                    | pure helpers, validation, allocation, planner, hashing, state rules   | Node/Vitest, no DB                       |
| Route/API               | HTTP contract, envelopes, validation/error statuses                   | Express app + Vitest + Supertest         |
| Integration/concurrency | transactions, row locks, rollback, concurrent last-slot and approvals | **real PostgreSQL** (never SQLite/mocks) |
| Frontend                | components/pages/services states, accessibility, query behavior       | Vitest + Testing Library                 |
| Database                | migrations, constraints, indexes, seed idempotency, capacity ledger   | PostgreSQL                               |
| Security/static         | validation, secrets, error leakage, structure checks                  | code review + commands                   |

No in-memory state for idempotency or capacity; no SQLite substitute for PostgreSQL concurrency tests; no mock backend as final UI.

## 2. Environments and Setup

### Local backend tests

1. Start the Docker PostgreSQL 16, Redis Stack and MailHog services (`postgres:16-alpine`, `redis/redis-stack:latest`, `mailhog/mailhog:latest`): `docker compose up -d db redis mailhog` from repo root.
2. Copy `backend/.env.example` to `backend/.env` and keep `DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public`, `REDIS_URL=redis://localhost:6379`, `SMTP_PORT=1025` (`MAIL_ENABLED=true`) for host-run tests against the Docker services (local secret; never commit `.env` or `.env.test`).
3. For test runs, use a dedicated test database URL via ignored `backend/.env.test` / environment; run migrations on it before integration tests. Test mode keeps `MAIL_ENABLED` false by default, so unit/integration suites use an injected `MailClient` fake and never require real SMTP access.
4. Run:
   ```bash
   cd backend
   pnpm typecheck
   pnpm format:check
   pnpm test
   pnpm test:unit
   pnpm test:integration
   pnpm build
   ```

### Frontend tests

```bash
cd frontend
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm build
```

`pnpm check` runs typecheck + lint + format:check + test in frontend, and typecheck + format:check + test in backend; it does not run `pnpm build`. Review `frontend/skill-docs/13-review-checklist.md` before calling frontend work done.

Frontend config: `frontend/vitest.config.ts` (jsdom, setup `src/test/setup.ts`, `@/` alias, JSX transform); render helper `src/test/render.tsx` wraps TanStack Query.

### Test tooling

| Tool                         | Use                                                                     |
| ---------------------------- | ----------------------------------------------------------------------- |
| Vitest                       | unit + frontend + route/integration runner                              |
| Supertest                    | Express HTTP route/API tests                                            |
| Testing Library / user-event | frontend component/page behavior                                        |
| Prisma                       | schema/migrations/DB access in integration tests                        |
| Docker Compose               | PostgreSQL/Redis Stack/MailHog service lifecycle for clean-start checks |

## 3. Unit Testing Guide

Cover at minimum:

- Temperature containment boundaries: candidate zone fully contains shipment required range (`min <= requiredMin` and `max >= requiredMax`), inclusive boundary behavior documented and consistent.
- Capacity calculation: sum active `BookingAllocation` rows + active rescue reservations; released/transferred allocations excluded; capacity never stored as mutable available value.
- Deterministic allocation distribution: route-compatible preference, remaining capacity descending, stable truck ID tie-break; split quantities sum exactly to pallet count.
- Booking confirmation mail: formatting includes reference/route/pallets/temperature/allocations; `sendMail` returns false with no client, captures messages with a fake client, and logs/swallow failures without throwing.
- Rescue dispatch mail: formatting includes rescue plan ID, status `DISPATCHED`, emergency ID/type, affected truck, dispatcher, total dispatched pallets and allocations; shared `sendMail` fallback behavior applies.
- Planner stage A eligibility filters: available, not failed truck, temperature compatible, enough capacity, route policy, committed-incompatible exclusion.
- Planner stage B scoring: normalization 0–100, weights distance 40 / eta 30 / capacity fit 20 / route compatibility 10 centralized; deterministic ordering/tie-breaks; missing location/ETA neutral policy + limitation exposed; incomplete plan flagged.
- Local triage assistant (`local-heuristic` / `local-triage-v1`): deterministic complete/incomplete/no-cargo recommendations, risk flags for missing data/severity/incomplete coverage, and proof that the assistant does not mutate candidates/allocations or override planner eligibility/weights.
- Bounded retry helper: retries only known transient PostgreSQL conflicts (`P2034`, `40P01`/`40001`) up to the attempt cap with backoff; never retries `AppError` or validation/business errors.
- Redis cache helper (`backend/src/shared/cache.ts`): JSON get/set with TTL, version key default/increment, cache-unavailable bypass, corrupt/missing entry handling, graceful failure when commands reject.
- Request canonicalization/hash: property order-independent, normalized strings; same payload same hash, different payload different hash; `deliveryBy` and `spoilageDeadline` aliases hash identically and supplying both is rejected.
- Idempotency store helpers: 24-hour TTL constant, `isIdempotencyExpired` boundary, `statusCode`/response persistence, expired locked record reset, scope separation (`BOOKING`/`EMERGENCY`/`TELEMETRY`).
- Derived truck slots (`trucksSlots.test.ts`): deterministic ordering by `createdAt` then allocation id/type, `OCCUPIED` booking slots, `RESERVED` rescue slots, `AVAILABLE` fill, slot id format, tie-breaks, never exceeding `totalCapacity`, `availablePallets` floor at 0.
- Telemetry rules (`telemetry.test.ts`): inclusive boundaries are within range, breach outside any active shipment range even inside truck zone, breach outside all zones without cargo, max deviation across shipments/zones, severity thresholds (`>0 LOW`, `>=1 MEDIUM`, `>=3 HIGH`, `>=5 CRITICAL`).
- Simulation validation (`simulationsValidation.test.ts`): defaults (`8` attempts, `1` pallet), bounds `2–20` / `1–20`, optional capacity `1–100` strictly smaller than `attempts * palletCount`, unknown fields rejected.
- v1 mapping/alias adapters (`revisionMappings.test.ts`): `spoilageDeadline` -> `deliveryBy` normalization + hash equivalence + both-fields rejection; legacy emergency/plan summary and generation/detail adapters map `revision` -> `version` and `disruptionId` -> `emergencyId`, dropping v1-only fields.
- State transitions: plan `PENDING_APPROVAL`/`APPROVED` + `revision` condition, rejection only pending, booking cancel release, truck status policy (`COOLING_FAILURE`/`BREAKDOWN` -> `OUT_OF_SERVICE`, `TEMPERATURE_BREACH` -> `MAINTENANCE`, `DELAY` unchanged), telemetry severity/breach helpers.
- Shared helpers: error envelope shapes/status codes (including `TRUCK_VERSION_CONFLICT` 409), pagination bounds (default 1/20, max 100), validation edge cases.

Do not duplicate existing unit tests (`backend/tests/unit/health.test.ts`, `idempotency.test.ts`, `pagination.test.ts`); extend them (`trucksSlots.test.ts`, `telemetry.test.ts`, `simulationsValidation.test.ts`, `revisionMappings.test.ts`, `docs.test.ts`).

## 4. API Testing Guide

Validate every route against `skills/api-spec-writer/API.md`:

- Success envelope `{ data, meta? }`; error envelope `{ error: { code, message, details } }`.
- Statuses: 200 read/action, 201 create/read create plan, 400 validation/missing idempotency key, 404 not found, 409 capacity/idempotency/state conflict, 422 business rule, 500 internal, 503 DB unavailable, 501 only scaffold `NOT_IMPLEMENTED`.
- Documented codes only; unknown fields rejected where practical; UUID params; positive integer pallets; finite temps `min <= max`; bounded pagination.
- Never return stack traces, SQL, secrets or raw database errors.
- Example Supertest shape:
  ```ts
  const res = await request(app).post('/api/bookings').set('Idempotency-Key', 'key-1').send(payload)
  expect([200, 201]).toContain(res.status)
  expect(res.body).toHaveProperty('data')
  ```
- Test missing/duplicate/invalid idempotency keys, insufficient capacity, incompatible trucks, not-found ids, unknown fields, pagination bounds, unsupported enums.
- v1 contract checks (`skills/api-spec-writer/API.md` section 16): `/api/v1` envelopes match; `TRUCK_VERSION_CONFLICT` (409 with `{ expectedVersion, currentVersion }`), `RESCUE_PLAN_ALREADY_PROCESSED`/`RESCUE_CAPACITY_CHANGED` (409), `BOOKING_NOT_EDITABLE` cancel guard (409), `TRUCK_NOT_ELIGIBLE` incomplete plan (422), `IDEMPOTENCY_KEY_REUSED` conflicts for `BOOKING`/`EMERGENCY`/`TELEMETRY`; `GET /api/v1/trucks/:truckId/slots` shape; telemetry request/response shape; simulation bounds (`400 VALIDATION_ERROR`).
- Legacy compatibility checks: `/api/rescue-plans/:id` and legacy emergency detail return `version`/`emergencyId`; legacy one-step approve still works and sends one dispatch email; shared `/api/trucks` and `/api/bookings` expose additive fields (`version`, hubs, `spoilageDeadline`).
- `GET /health`, `GET /api/health`, `GET /health/ready` (DB check) must remain green after every backend change.

## 5. Integration and Concurrency Testing (Real PostgreSQL)

All concurrency/transaction behavior must run against real PostgreSQL. Use isolated test data/transactions with deterministic cleanup; do not rely on SQLite or in-memory maps.

Required integration tests:

| Scenario                            | Assertion                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Create booking single truck         | booking + allocation rows persisted, total allocated equals pallet count                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Split booking across trucks         | deterministic allocation across >=2 trucks, sum equals requested pallets                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Insufficient eligible capacity      | 409 conflict; zero booking/allocation rows left after rollback                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Idempotency replay                  | same key + same normalized payload returns stored result; exactly one booking                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Idempotency key reuse               | same key + different payload -> `409 IDEMPOTENCY_KEY_REUSED`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Emergency idempotency               | `POST /api/emergencies` missing key -> 400; replay same emergency with one audit/status change; key misuse -> 409 + scoped conflict audit; concurrent same-key creates one emergency; rollback on truck-not-found leaves no idempotency row                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Concurrent/stress last-slot booking | 12 concurrent 1-pallet bookings on a 5-slot truck -> 5 success/7 conflicts, total active exactly 5; concurrent same-key replay -> one booking; concurrent same-key different payloads -> one winner/rest 409                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Concurrent last-slot booking        | one succeeds, one fails conflict; total active allocations never exceeds truck capacity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Emergency creation                  | emergency + truck status policy + affected active cargo + audit rows atomic                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Rescue planning                     | incompatible/insufficient/failed trucks excluded; deterministic candidate order/scores with local triage assistant; incomplete plan marked                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Concurrent rescue approval          | one success, one `409 RESCUE_PLAN_ALREADY_PROCESSED`; exactly one set of rescue allocations; no double-counted pallets; stress 8 concurrent approvals / competing plans with spare capacity also covered                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Approval retry                      | no duplicate dispatch/allocation                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Rejection                           | only pending plan; reason/dispatcher/timestamp/audit recorded; rejected plan cannot be approved                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| API caching/headers                 | `/api` and `/api/v1` GET responses carry `Cache-Control: no-store`; Redis cache returns `X-Cache: HIT` on repeat, invalidates via version bump on successful mutations, never caches errors, and reports `X-Cache: BYPASS` when Redis is unavailable                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| v1 truck version + hubs             | `POST /api/v1/trucks` resolves hubs case-insensitively and returns `version: 1`; `PATCH` with `expectedVersion` increments version; stale PATCH -> `409 TRUCK_VERSION_CONFLICT` with details and unchanged row; `DELAY` leaves status/version unchanged; `BREAKDOWN` -> `OUT_OF_SERVICE` version +1                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Derived slots projection            | `GET /api/v1/trucks/:truckId/slots` after booking shows `OCCUPIED` slots; after v1 rescue approve shows `RESERVED` slots on rescue truck and releases affected truck; after cancel all slots `AVAILABLE`; unknown truck 404 / bad UUID 400                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| v1 bookings alias/rollback/cancel   | `spoilageDeadline` accepted, response returns both aliases + resolved hubs, replay with `deliveryBy` alias shares key/hash; both aliases -> 400; rollback writes `BOOKING_ROLLED_BACK` audit outside tx for capacity/temperature failures; cancel releases all active allocations atomically, is idempotent, and rejects when rescue allocations are `RESERVED`/`DISPATCHED`                                                                                                                                                                                                                                                                                                                                                |
| Telemetry ingestion                 | missing key -> 400 and no rows; missing truck -> 404 and no rows; non-breach persists reading + `TRUCK_TELEMETRY_RECORDED` only, truck status/version unchanged; breach sets severity/`MAINTENANCE`, creates or reuses one open `TEMPERATURE_BREACH` disruption, snapshots affected cargo, increments truck version; replay returns identical body; key reuse -> 409 + `IDEMPOTENCY_CONFLICT` scope `TELEMETRY`; expired record resets and processes new payload; concurrent same-key creates one reading/disruption/audit                                                                                                                                                                                                  |
| Disruptions v1 policy/list          | `POST /api/v1/disruptions` applies expanded policy (`BREAKDOWN`/`DELAY`/`TEMPERATURE_BREACH`), list filter by type, detail patch/delete, rescue-plan summaries expose `revision`/`disruptionId` (no `version`/`emergencyId`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| v1 rescue two-step lifecycle        | generate returns `revision: 1` + `disruptionId`; approve -> `APPROVED`/`RESERVED`, revision 2, source allocation transferred, no email; execute -> `DISPATCHED`/`DISPATCHED`, revision 3, one email; stale/duplicate approve/execute -> `409 RESCUE_PLAN_ALREADY_PROCESSED` + `RESCUE_PLAN_CONFLICT` audits and no extra email; concurrent 5 approve / 5 execute -> one winner each, one email total; reject with `expectedRevision` -> `REJECTED` revision 2 + emergency rejected when no pending plans; incomplete approve -> 422; candidate capacity change on approve / availability or temperature change on execute -> `409 RESCUE_CAPACITY_CHANGED`; cancel blocked while rescue allocations `RESERVED`/`DISPATCHED` |
| Legacy `/api` rescue compatibility  | Legacy detail returns `version`/`emergencyId` (no `revision`/`disruptionId`); legacy approve with `expectedVersion` one-step -> `DISPATCHED`, legacy response shape, one dispatch email                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Bounded simulations                 | Flash Surge `attempts 6, palletCount 1, capacity 3` -> 3 succeeded / 3 conflicted / 0 failed, `oversold: false`, no synthetic truck left, no emails, `SIMULATION_FLASH_SURGE_COMPLETED` audit; partial-pallet and default payloads; Retry Storm 8 attempts -> 1 created / 7 replayed / 0 conflicted / 1 distinct booking / `idempotencyHeld: true`, cleanup + audit; out-of-range attempts/pallets/capacity and unknown fields -> 400                                                                                                                                                                                                                                                                                       |

Core last-slot concurrency example:

- Initial: truck capacity 10, active allocations 8, remaining 2.
- Run two independent booking requests concurrently, each requesting 2 pallets.
- Expected: exactly one succeeds; other fails with documented conflict; total active allocations equals 10, never 12; no partial allocations for failed request.

## 6. Demo Scenario Mapping (A–G)

| Scenario                        | Test expectation                                                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| A: Successful split booking     | Two compatible trucks with 4 and 3 free slots; 6-pallet shipment allocates 4 + 2 and confirms                                              |
| B: Atomic rollback              | Failure during multi-step allocation leaves no booking/allocation rows                                                                     |
| C: Concurrent last-slot booking | One truck with 2 free slots; two concurrent 2-pallet requests -> exactly one succeeds, total active <= capacity                            |
| D: Idempotency replay           | Same payload/key twice -> same booking id, one booking row                                                                                 |
| E: Idempotency key misuse       | Different payload same key -> `409 IDEMPOTENCY_KEY_REUSED`                                                                                 |
| F: Cooling failure rescue       | Emergency on loaded truck -> plan only includes compatible sufficient-capacity candidates, rejects incompatible with reasons               |
| G: Conflicting approvals        | Two concurrent approvals on same pending plan/version -> one success, other `409 RESCUE_PLAN_ALREADY_PROCESSED`, one rescue allocation set |

PRD v1 scenario mapping:

| Scenario                       | Test expectation                                                                                                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H: Truck version conflict      | `PATCH` with stale `expectedVersion` -> `409 TRUCK_VERSION_CONFLICT` with `{ expectedVersion, currentVersion }`; consecutive valid PATCH increments version                   |
| I: Telemetry breach and replay | Breach reading creates/reuses disruption, sets `MAINTENANCE`, snapshots cargo and audits; same-key replay identical; different payload -> 409 + conflict audit; expiry resets |
| J: Two-step rescue decision    | Approve -> `APPROVED`/`RESERVED` no email; execute -> `DISPATCHED` one email; duplicate/stale 409; legacy one-step still works                                                |
| K: Bounded simulations         | Flash Surge never oversells and cleans synthetic truck; Retry Storm creates one booking across identical-key retries (`idempotencyHeld: true`)                                |
| L: Disruption types/policy     | `BREAKDOWN` -> `OUT_OF_SERVICE` version +1; `DELAY` -> status/version unchanged; `TEMPERATURE_BREACH` -> `MAINTENANCE`; rescue-plan summaries use `revision`/`disruptionId`   |

## 7. Database Testing

- Migrations apply cleanly from an empty database (`prisma migrate deploy` in container / `prisma migrate dev` locally); review generated SQL for CHECK constraints and partial unique indexes. Verify migration `0004_v1_prd_alignment`: `RescuePlan.version` renamed to `revision` in place (data preserved), `EmergencyType`/`IdempotencyScope` enum values added, `Hub` created with coordinate CHECKs/unique code, `Truck.version`/hub FKs, `Shipment` hub FKs, `TelemetryReading` indexes/FKs, `IdempotencyRecord.statusCode`/`expiresAt` backfill (`COMPLETED` -> 201, `createdAt + 24h`).
- Seed is deterministic and idempotent: running `pnpm db:seed` twice must not duplicate rows; verify 4 hubs, hub links on trucks/shipments, truck `version = 1`, plan `revision = 1`, 1 seeded telemetry reading on TRUCK-002 linked to the breach emergency, 13 audit events and 1 completed idempotency record with `statusCode: 201` and `expiresAt`.
- Constraints tested: `totalCapacity > 0`, `palletCount > 0`, `minTemp <= maxTemp`, latitude/longitude bounds (including `Hub`), unique `truckNumber`/shipment reference/hub code, unique `(scope, key)` on `IdempotencyRecord`, partial unique active booking/plan indexes, `Truck.version > 0`, `RescuePlan.revision > 0`.
- Capacity ledger query matches seeded/created allocations; cancellation releases active allocations; rescue transfer releases source allocation and reserves destination without double-counting; `TruckSlot` projection is never persisted and matches active allocation rows.
- Lock order: all transactions lock truck IDs in sorted order; emergency/disruption rows lock before trucks for rescue decisions and booking rows lock before trucks for bookings; deadlock/serialization retries bounded (max 3, jittered backoff) and only for known transient PostgreSQL conflicts; business errors never retried. Integration helpers truncate `Hub` and `TelemetryReading` alongside existing tables.
- Inspect logs (`backend/logs/*`, Prisma error output) without printing secrets; use `docker compose logs db backend` for container runs.

## 8. Frontend/UI Testing Guide

Follow `frontend/skill-docs/09-testing.md` and `frontend/skill-docs/13-review-checklist.md`:

- Component/page tests use `renderWithProviders`; mock service modules (`X.Services`) or http module, never network.
- Every data view: loading, empty, error + retry, filled, pending mutation, conflict message states.
- Disabled actions while pending; no fake success; data refreshes/invalidate affected queries after successful mutation.
- Accessibility: roles/accessible names, visible focus, labels/errors, `alt`, keyboard dialogs, status label/icon not color-only.
- Visual guardrails: Tailwind token utilities only, no `.module.css` files or arbitrary hex, 4 px spacing, responsive breakpoints, assignment status mapping.
- Route entries under `src/app/` render page folders; no page-to-page imports.
- Emergency create tests assert `Idempotency-Key` header and editable key; RescuePlanDetail tests assert the local triage assistant panel and deterministic guardrail.
- PRD v1 UI coverage:
  - `TruckDetail.Tests.tsx`: renders capacity breakdown, derived slots (OCCUPIED/RESERVED/AVAILABLE + allocation labels + totals), temperature zones and route map; slot loading/empty/error+retry states; telemetry form validation, editable idempotency key submission, non-breach result, breach result with severity/truck status/"View disruption" link, plain-language error retaining inputs, pending disable/reset.
  - `RescuePlanDetail.Tests.tsx`: approve confirmation with `expectedRevision`, execute approved plan with confirmation and toast only after backend success, pending-only reject reason validation, `409` conflict message + refetch, incomplete plan approval block, header highlight.
  - `Simulations.Tests.tsx`: both cards render bounded defaults/accessible headings; client-side validation for attempts/capacity; flash-surge and retry-storm run/result summaries; pending disable; API error preserving inputs.
  - Service tests: `trucks.Tests.ts` (v1 paths, slots, telemetry header, stale-version/telemetry conflict propagation), `bookings.Tests.ts` (`spoilageDeadline` payload/mapping), `emergencies.Tests.ts` (v1 `/disruptions`, new types), `rescue.Tests.ts` (v1 generate/list/get/approve/execute/reject + conflicts), `audit.Tests.ts` (v1 path), `simulations.Tests.ts` (payloads/defaults/typed errors).
  - Hook tests: `useTruckSlots`, `useTruckTelemetry` (toasts + invalidation keys, pending/error), `useSimulations` (independent pending states + invalidation), `useRescuePlanDetail` (approve/execute/reject payloads, conflict refetch).
  - Shell tests: `MainLayout`/`GlobalSearch`/`ErrorView` cover the new `Load Tests` nav item (`simulations` section); `Status.Utils.Tests.ts` covers slot status labels/tones, allocation type labels, `APPROVED` plan, `BREAKDOWN`/`DELAY` type labels.

## 9. Performance and Security Testing

- Bounded pagination (max 100) and search length limits; payload limit 100 kb; helmet/CORS allowlist/x-powered-by disabled; `/api` and `/api/v1` responses send `Cache-Control: no-store`; Redis Stack caches read-only GET responses with TTL + version invalidation, never authoritative capacity/idempotency/rescue state; no message queue/broker. Booking-confirmation and rescue-dispatch emails are the only external side effects: local MailHog only, best-effort with no retries, no resend on idempotent replay or failed/duplicate/losing decision retries, and v1 approve sends no email while v1 execute sends one after commit.
- Telemetry security/correctness: strict body validation (unknown fields rejected), required `Idempotency-Key`, bounded `source` length, no client-supplied breach/severity/status accepted, truck row locked inside the transaction, idempotency conflict audit without payload leakage.
- Simulation security/correctness: strict bounded inputs (`attempts` 2–20, `palletCount` 1–20, `capacity` 1–100 and smaller than demand), synthetic truck name prefix `SIM-*` with a unique temperature range, no confirmation emails, cleanup in `finally`; never trust client-supplied results (`oversold`/`idempotencyHeld` derived from PostgreSQL).
- v1 error/validation checks: `TRUCK_VERSION_CONFLICT` details include `expectedVersion`/`currentVersion`; stale `expectedRevision` conflicts include conflict audit metadata (`reason`, `mode`, `dispatcher`, `expectedRevision`) without secrets; `spoilageDeadline`/`deliveryBy` both supplied -> 400; incomplete plan approve/execute -> 422.
- Redis cache verification: unit tests for TTL/JSON/version/fallback (`tests/unit/cache.test.ts`), integration tests for `X-Cache` MISS→HIT, mutation invalidation, error non-caching and Redis-unavailable bypass (`tests/integration/cache.test.ts`), and live Docker verification plus RedisInsight at `http://localhost:8001`.
- Booking mail verification: unit tests for formatting and send/fallback (`tests/unit/mail.test.ts`); integration tests against real PostgreSQL with an injected fake `MailClient` for one-send on new booking, no resend on replay/key reuse, rollback no-send, failure isolation with no retry, and one send for concurrent same-key requests (`tests/integration/bookingMail.test.ts`). Live Docker verification inspects `http://localhost:8025` / `GET http://localhost:8025/api/v2/messages`.
- Rescue dispatch mail verification: unit tests for message formatting (`tests/unit/mail.test.ts`); integration tests with an injected fake `MailClient` for one-send on complete approval, no mail on retry/incomplete/failed/rejected requests, failure isolation with no retry, and one send for concurrent approvals (`tests/integration/rescueMail.test.ts`).
- Verify indexes used for truck/capacity, bookings, allocations, emergencies, rescue plans, audit log; watch slow capacity aggregation queries.
- Validate no secret/stack/SQL leakage in errors and logs; no `.env`/`.env.test` committed; `.env.example` placeholders only.
- No authentication endpoints by scope; test endpoints allow intended demo access without trusting client-supplied capacity/totals/scores/eligibility.
- Never log credentials, full sensitive payloads or secrets.

## 10. Test Data

Seed data from `skills/backend-writer/DATABASE.md` — `9. Seed Data` — and `backend/src/seed/seed.ts`: hubs `HUB-DAC`/`HUB-CGP`/`HUB-ZYL`/`HUB-KHL`, fleet `TRUCK-001`..`TRUCK-005` (version 1, hub links), shipments `SHIP-SEED-1001`..`1003` (hub links), active allocations leaving `TRUCK-001` with 2 free slots for last-slot scenario, 2 emergencies (one with a pending `revision = 1` rescue plan), 1 telemetry reading on `TRUCK-002`, 13 audit logs and 1 completed idempotency record (`statusCode: 201`, `expiresAt`). Reset test DB by applying migrations then seeding; keep tests deterministic and isolated (`resetDatabase` truncates `Hub` and `TelemetryReading` among all tables).

## 11. Bug Reporting Template

When a test/build fails, record:

| Field                 | Content                                                |
| --------------------- | ------------------------------------------------------ |
| Severity              | Critical / High / Medium / Low                         |
| Area                  | frontend / backend / database / docker / planner       |
| Command & environment | local / compose / test-db; exact command               |
| Expected vs actual    | contract or invariant violated; error code/message     |
| Reproduction steps    | request payload/key, SQL/seed state, logs (no secrets) |
| Evidence              | test name, endpoint, screenshot/response, log line     |
| Suspected cause & fix | include verification after fix                         |

## 12. CI Expectations and Commands

Run before calling work done (and in any future CI):

```bash
# Repo root: sync adapters when rules/skills changed
scripts/sync-agent-rules.sh --check

# Backend (with real Postgres available for integration)
cd backend
pnpm typecheck
pnpm format:check
pnpm test
pnpm build

# Frontend
cd frontend
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
```

Note on docs formatting: backend `pnpm format:check` checks Prettier over the backend package (including its markdown files); repository-level markdown outside `backend/` (skills docs, root/frontend READMEs) is covered by `pnpm format:root-md` from `backend/` (writes `../**/*.md`, excludes `git-log.md`) or a direct Prettier check with the same config.

Coverage goals: all required unit invariants covered; all A–G demo scenarios plus PRD v1 scenarios H–L automated (at least unit + real-Postgres integration where concurrency/transactions matter); API contract error paths covered for both `/api` and `/api/v1`, including legacy compatibility; frontend states/accessibility covered for the new slots/telemetry/execute/simulations surfaces. Known limitations: scaffold service routes may return `501 NOT_IMPLEMENTED` until implementation phases land; test authors must not claim unimplemented features pass. Do not use mocks for final backend concurrency behavior.
