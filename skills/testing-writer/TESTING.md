# ColdChain Pro — Testing and QA Guide (skills/testing-writer/TESTING.md)

> Testing source of truth derived from `skills/plan-writer/PLAN.md`, `skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `backend/README.md`, `rules/scoped/backend.md`, and `frontend/skill-docs/09-testing.md`.

## 1. Testing Strategy

The prototype is judged on correctness of capacity, atomic split booking, durable idempotency, deterministic rescue planning and conflict-safe approvals. Testing is layered:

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
- Request canonicalization/hash: property order-independent, normalized strings; same payload same hash, different payload different hash.
- State transitions: plan `PENDING_APPROVAL` + version condition, rejection only pending, booking cancel release, truck status policy.
- Shared helpers: error envelope shapes/status codes, pagination bounds (default 1/20, max 100), validation edge cases.

Do not duplicate existing unit tests (`backend/tests/unit/health.test.ts`, `idempotency.test.ts`, `pagination.test.ts`); extend them.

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
- `GET /health`, `GET /api/health`, `GET /health/ready` (DB check) must remain green after every backend change.

## 5. Integration and Concurrency Testing (Real PostgreSQL)

All concurrency/transaction behavior must run against real PostgreSQL. Use isolated test data/transactions with deterministic cleanup; do not rely on SQLite or in-memory maps.

Required integration tests:

| Scenario                            | Assertion                                                                                                                                                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Create booking single truck         | booking + allocation rows persisted, total allocated equals pallet count                                                                                                                                                                    |
| Split booking across trucks         | deterministic allocation across >=2 trucks, sum equals requested pallets                                                                                                                                                                    |
| Insufficient eligible capacity      | 409 conflict; zero booking/allocation rows left after rollback                                                                                                                                                                              |
| Idempotency replay                  | same key + same normalized payload returns stored result; exactly one booking                                                                                                                                                               |
| Idempotency key reuse               | same key + different payload -> `409 IDEMPOTENCY_KEY_REUSED`                                                                                                                                                                                |
| Emergency idempotency               | `POST /api/emergencies` missing key -> 400; replay same emergency with one audit/status change; key misuse -> 409 + scoped conflict audit; concurrent same-key creates one emergency; rollback on truck-not-found leaves no idempotency row |
| Concurrent/stress last-slot booking | 12 concurrent 1-pallet bookings on a 5-slot truck -> 5 success/7 conflicts, total active exactly 5; concurrent same-key replay -> one booking; concurrent same-key different payloads -> one winner/rest 409                                |
| Concurrent last-slot booking        | one succeeds, one fails conflict; total active allocations never exceeds truck capacity                                                                                                                                                     |
| Emergency creation                  | emergency + truck status policy + affected active cargo + audit rows atomic                                                                                                                                                                 |
| Rescue planning                     | incompatible/insufficient/failed trucks excluded; deterministic candidate order/scores with local triage assistant; incomplete plan marked                                                                                                  |
| Concurrent rescue approval          | one success, one `409 RESCUE_PLAN_ALREADY_PROCESSED`; exactly one set of rescue allocations; no double-counted pallets; stress 8 concurrent approvals / competing plans with spare capacity also covered                                    |
| Approval retry                      | no duplicate dispatch/allocation                                                                                                                                                                                                            |
| Rejection                           | only pending plan; reason/dispatcher/timestamp/audit recorded; rejected plan cannot be approved                                                                                                                                             |
| API caching/headers                 | `/api` GET responses carry `Cache-Control: no-store`; Redis cache returns `X-Cache: HIT` on repeat, invalidates via version bump on successful mutations, never caches errors, and reports `X-Cache: BYPASS` when Redis is unavailable      |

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

## 7. Database Testing

- Migrations apply cleanly from an empty database (`prisma migrate deploy` in container / `prisma migrate dev` locally); review generated SQL for CHECK constraints and partial unique indexes.
- Seed is deterministic and idempotent: running `pnpm db:seed` twice must not duplicate rows.
- Constraints tested: `totalCapacity > 0`, `palletCount > 0`, `minTemp <= maxTemp`, latitude/longitude bounds, unique `truckNumber`/shipment reference, unique `(scope, key)` on `IdempotencyRecord`, partial unique active booking/plan indexes.
- Capacity ledger query matches seeded/created allocations; cancellation releases active allocations; rescue transfer releases source allocation and reserves destination without double-counting.
- Lock order: all transactions lock truck IDs in sorted order; deadlock/serialization retries bounded (max 3, jittered backoff) and only for known transient PostgreSQL conflicts; business errors never retried.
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

## 9. Performance and Security Testing

- Bounded pagination (max 100) and search length limits; payload limit 100 kb; helmet/CORS allowlist/x-powered-by disabled; `/api` responses send `Cache-Control: no-store`; Redis Stack caches read-only GET responses with TTL + version invalidation, never authoritative capacity/idempotency/rescue state; no message queue/broker. Booking-confirmation and rescue-dispatch emails are the only external side effects: local MailHog only, best-effort with no retries, no resend on idempotent replay or failed/duplicate/losing approval retries.
- Redis cache verification: unit tests for TTL/JSON/version/fallback (`tests/unit/cache.test.ts`), integration tests for `X-Cache` MISS→HIT, mutation invalidation, error non-caching and Redis-unavailable bypass (`tests/integration/cache.test.ts`), and live Docker verification plus RedisInsight at `http://localhost:8001`.
- Booking mail verification: unit tests for formatting and send/fallback (`tests/unit/mail.test.ts`); integration tests against real PostgreSQL with an injected fake `MailClient` for one-send on new booking, no resend on replay/key reuse, rollback no-send, failure isolation with no retry, and one send for concurrent same-key requests (`tests/integration/bookingMail.test.ts`). Live Docker verification inspects `http://localhost:8025` / `GET http://localhost:8025/api/v2/messages`.
- Rescue dispatch mail verification: unit tests for message formatting (`tests/unit/mail.test.ts`); integration tests with an injected fake `MailClient` for one-send on complete approval, no mail on retry/incomplete/failed/rejected requests, failure isolation with no retry, and one send for concurrent approvals (`tests/integration/rescueMail.test.ts`).
- Verify indexes used for truck/capacity, bookings, allocations, emergencies, rescue plans, audit log; watch slow capacity aggregation queries.
- Validate no secret/stack/SQL leakage in errors and logs; no `.env`/`.env.test` committed; `.env.example` placeholders only.
- No authentication endpoints by scope; test endpoints allow intended demo access without trusting client-supplied capacity/totals/scores/eligibility.
- Never log credentials, full sensitive payloads or secrets.

## 10. Test Data

Seed data from `skills/backend-writer/DATABASE.md` — `9. Seed Data` — and `backend/src/seed/seed.ts`: fleet `TRUCK-001`..`TRUCK-005`, shipments `SHIP-SEED-1001`..`1003`, active allocations leaving `TRUCK-001` with 2 free slots for last-slot scenario. Reset test DB by applying migrations then seeding; keep tests deterministic and isolated.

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

Coverage goals: all required unit invariants covered; all A–G demo scenarios automated (at least unit + real-Postgres integration where concurrency/transactions matter); API contract error paths covered; frontend states/accessibility covered. Known limitations: scaffold service routes may return `501 NOT_IMPLEMENTED` until implementation phases land; test authors must not claim unimplemented features pass. Do not use mocks for final backend concurrency behavior.
