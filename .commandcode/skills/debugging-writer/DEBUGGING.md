# ColdChain Pro — Debugging Playbook (skills/debugging-writer/DEBUGGING.md)

> Practical playbook derived from `skills/plan-writer/PLAN.md` (phases/exit criteria, observability), `skills/api-spec-writer/API.md` (envelopes/error catalogue/conflicts), `skills/backend-writer/DATABASE.md` (transactions/locks/capacity), `skills/prd-writer/PRD.md` (FR-01..FR-08, demo scenarios A–G), `skills/testing-writer/TESTING.md`, `skills/setup-guide-writer/SETUP.md`, `skills/integrations-writer/INTEGRATIONS.md`, `backend/README.md`, and `frontend/skill-docs/`.

## 1. Triage Flow

Follow this order for any failure:

1. **Identify:** reproduce with the exact command/request; capture status/error code, response body, logs and environment (local vs Compose).
2. **Isolate:** narrow to frontend, API route, service/business rule, Prisma/DB, Docker/networking or planner.
3. **Fix root cause:** keep invariants intact; never bypass validation, weaken tests or expose secrets.
4. **Verify:** rerun the focused test, then `pnpm typecheck`, `pnpm test`, `pnpm build` (and `pnpm lint`, `pnpm format:check`, plus `frontend/skill-docs/13-review-checklist.md` for frontend); use real PostgreSQL for concurrency/transaction issues.
5. **Document:** note assumption/fix and update docs/registries if behavior changed; never rewrite `git-log.md`.

Useful commands:

```bash
# repo root
docker compose up --build
docker compose up -d db
docker compose logs db backend frontend adminer

# backend
cd backend && pnpm typecheck && pnpm test && pnpm build
pnpm prisma:generate
pnpm prisma:migrate
pnpm prisma:deploy
pnpm db:seed

# frontend
cd frontend && pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build

# adapters
scripts/sync-agent-rules.sh --check
```

## 2. Common Errors and Fixes

| Symptom                                                                                             | Likely cause                                                                                                    | Fix                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend gets CORS error / network failure                                                          | Backend `CORS_ORIGIN` missing web origin, wrong `NEXT_PUBLIC_API_URL`, or backend not running                   | Check `backend/.env` `CORS_ORIGIN` (`http://localhost:3000`), frontend `NEXT_PUBLIC_API_URL=http://localhost:4000`, Compose ports; rebuild/restart                                                                      |
| `Invalid environment configuration` at backend start                                                | missing/invalid `DATABASE_URL` (must start `postgresql://`/`postgres://`), bad `PORT`/enum                      | Copy `backend/.env.example` to ignored `backend/.env`; set valid `DATABASE_URL`; never commit `.env`                                                                                                                    |
| `GET /health/ready` -> `503 DATABASE_UNAVAILABLE`                                                   | Postgres not running, wrong host (`localhost` vs `db` in Compose), credentials/SSL wrong, migration not applied | Start `docker compose up -d db`; inside Compose use host `db:5432`; verify `DATABASE_URL`; run migrations                                                                                                               |
| Prisma connection works locally but not Compose                                                     | using `localhost` inside container                                                                              | Compose injects `DATABASE_URL` with host `db`; do not override with localhost in container env                                                                                                                          |
| `prisma migrate`/generate errors                                                                    | out-of-date Prisma client/schema, bad migration SQL, DB unavailable                                             | Run `pnpm prisma:generate`; review migration SQL/constraints; run `pnpm prisma:migrate` locally or `prisma:deploy` in container                                                                                         |
| Seed duplicates/fails on rerun                                                                      | seed not idempotent or DB not migrated                                                                          | Fix deterministic upsert/idempotent seed in `src/seed/seed.ts`; apply migrations; rerun `pnpm db:seed` twice                                                                                                            |
| Route returns `501 NOT_IMPLEMENTED`                                                                 | scaffold service not implemented yet (feature phase pending)                                                    | Expected scaffold behavior; implement service per plan/templates; do not fake UI success                                                                                                                                |
| `400 VALIDATION_ERROR`                                                                              | Zod schema rejected body/query/params; unknown field; invalid UUID/temp/pallet bound                            | Read `details` Zod issues; align payload with `skills/api-spec-writer/API.md` — `11. Validation Rules`; use `.strict()` schema; do not bypass validation                                                                |
| `400 IDEMPOTENCY_KEY_REQUIRED`                                                                      | missing `Idempotency-Key` header on `POST /api/bookings`                                                        | Send `Idempotency-Key: <unique request id>`                                                                                                                                                                             |
| `409 IDEMPOTENCY_KEY_REUSED`                                                                        | same key with different normalized payload                                                                      | Use a new key for a new logical booking; inspect canonical hash (`shared/idempotency.ts`); replay only exact same payload                                                                                               |
| `409 CAPACITY_CHANGED_RETRY`                                                                        | transient capacity change while booking                                                                         | Retry the same idempotent request with the same `Idempotency-Key`; if it persists refresh capacity/truck state and inspect transaction conflict logs                                                                    |
| `409 INSUFFICIENT_CAPACITY` / `422 NO_TEMPERATURE_COMPATIBLE_TRUCK` / `409 SHIPMENT_ALREADY_BOOKED` | no complete allocation, temperature range mismatch, active booking exists                                       | Check truck status/temp zones/active allocations in DB; verify deterministic allocation; ensure rollback leaves no partial booking; verify one-active-booking policy                                                    |
| `409 RESCUE_PLAN_ALREADY_PROCESSED`                                                                 | another dispatcher won race or stale `expectedVersion`                                                          | Refresh rescue plan status/version; show conflict plainly; do not retry approval blindly                                                                                                                                |
| `409 RESCUE_CAPACITY_CHANGED`                                                                       | truck status/temperature/capacity changed after planning                                                        | Refresh candidates/plan; revalidate inside transaction; run rescue plan generation again                                                                                                                                |
| Booking/rescue deadlock or serialization conflict                                                   | inconsistent truck lock order or missing sorted locks                                                           | Lock truck IDs in sorted order in both booking and rescue approval inside transaction; keep lock scope small; bounded retries only for safe transient conflicts                                                         |
| Capacity mismatch/oversell                                                                          | stale `availableCapacity`, missing active allocation filter, allocation not in same transaction as lock         | Derive capacity from active `BookingAllocation` + active rescue reservations after row locks; include releases/transfers; verify with real Postgres tests                                                               |
| Duplicate dispatch on approval retry                                                                | non-idempotent approval or missing conditional transition                                                       | Require `status=PENDING_APPROVAL` + `version=expectedVersion`; lock/revalidate; atomic transfer without double-count; test concurrent approvals                                                                         |
| Partial booking rows after failure                                                                  | transaction not wrapping all writes or error swallowed                                                          | Run whole booking in one PostgreSQL transaction; throw/rollback on any step; test atomic rollback scenario                                                                                                              |
| Incomplete rescue approved as complete                                                              | planner/output missing completeness marker                                                                      | Mark incomplete plans explicitly; block approval as complete; expose limitation in explanation                                                                                                                          |
| Frontend `NEXT_PUBLIC_API_URL` undefined/wrong                                                      | `.env` not set or build-time arg missing                                                                        | Copy `frontend/.env.example` to `.env`; set `NEXT_PUBLIC_API_URL`; pass Docker build arg; restart/rebuild                                                                                                               |
| Frontend build/type errors                                                                          | strict TS error, `any`, invalid route entry or wrong import                                                     | Run `pnpm typecheck`; fix types; follow naming/layer docs; no `any`                                                                                                                                                     |
| Frontend structure/token rules fail review                                                          | bad component/page filename, missing barrel/tests/registry row, `.module.css` file, arbitrary hex, `any`        | Follow `frontend/skill-docs/13-review-checklist.md`; use templates; add row to `frontend/skill-docs/04-components.md`; use Tailwind token utilities                                                                     |
| Next.js dev server/static page issue                                                                | wrong `src/app` route file, missing `"use client"` on hook/query page, wrong port                               | Verify `src/app/layout.tsx`, `providers.tsx`, `page.tsx`; mark client components; run `next dev -p 3000`; check Docker `PORT=3000`                                                                                      |
| Docker compose startup failure                                                                      | missing env/defaults, DB unhealthy, port conflicts, build/package issue                                         | Check `docker compose logs`; verify `.env.example` values; wait for DB healthy; check ports 3000/4000/5432/8081 (`WEB_PORT`, `API_PORT`, `POSTGRES_PORT`, `ADMINER_PORT`); clean-volume test carefully only if intended |
| `sync-agent-rules.sh --check` fails                                                                 | rule/skill source changed without regenerating adapters                                                         | Run `scripts/sync-agent-rules.sh` (do not hand-edit `AGENTS.md`/`.commandcode`)                                                                                                                                         |
| Secret appears in logs/response                                                                     | raw DB/error logging or client env leak                                                                         | Mask logs; never return stack traces/SQL/secrets; secrets only in ignored `.env`; use `.env.example` placeholders; rotate exposed credential                                                                            |

## 3. Reading Logs

- **Backend HTTP logs:** Winston structured logs with `LOG_LEVEL`; request method, URL, status, duration; look for correlated request/operation ids. Never log credentials, full sensitive payloads or secrets.
- **Database logs/Prisma errors:** `docker compose logs db`; inspect constraint/index/migration errors; translate known validation/conflict errors to documented `AppError` codes; unexpected server errors -> `500 INTERNAL_ERROR` without exposing details.
- **Container logs:** `docker compose logs -f backend db frontend adminer`; verify startup migration/seed (`docker-entrypoint.sh`) and DB healthcheck ordering. Use Adminer (`http://localhost:8081`) to inspect rows directly; use Swagger UI (`http://localhost:4000/api-docs`) to reproduce API errors without frontend noise.
- **Browser/network:** DevTools network tab shows `NEXT_PUBLIC_API_URL` requests; inspect status, `{data, meta?}`/`{error:{code,message,details}}`; console for React/TanStack Query errors.
- **Tests:** Vitest output, Supertest response body/status, stack trace in test process only; use real PostgreSQL error details when debugging locks/constraints.

## 4. Environment-Specific Debugging

### Local (without Docker)

- Postgres: `docker compose up -d db` or local PG16.
- Backend: `cd backend && pnpm prisma:generate && pnpm prisma:migrate && pnpm db:seed && pnpm dev` (port 4000).
- Frontend: `cd frontend && cp .env.example .env && pnpm dev` (port 3000).
- Verify health: `curl http://localhost:4000/health` and `/health/ready`.

### Docker Compose

- `docker compose up --build` from repo root; check db healthcheck, backend waits for DB, runs `prisma migrate deploy` + idempotent seed, serves API 4000; frontend Next standalone serves 3000.
- Clean-volume verification: `docker compose down -v` then `docker compose up --build` (destructive local DB reset — only when intended); verify health/readiness and console.
- Do not rely on host-installed Node/Postgres/Prisma for evaluator path.

### Test environment

- Integration tests use dedicated test DB URL (ignored `.env.test` or env override), never the production/demo DB.
- Run migrations before integration tests; isolate/clean test data; rerun focused test then full checks.

## 5. Database Debugging

### Connection and migrations

- Verify `DATABASE_URL` format/credentials/host (`localhost` local vs `db` Compose); check `prisma migrate deploy`/`migrate dev` outputs; verify `_prisma_migrations` table; check missing `prisma generate`.

### Capacity and allocations

- Inspect trucks, temperature zones, active booking allocations, rescue allocations:
  ```sql
  SELECT t.id, t.total_capacity,
         COALESCE(SUM(ba.pallet_count), 0) AS allocated
  FROM "Truck" t
  LEFT JOIN "BookingAllocation" ba ON ba.truck_id = t.id AND ba.status = 'ACTIVE'
  GROUP BY t.id;
  ```
  Verify active rescue reservations are included in the same capacity calculation and source/destination transfers do not double-count. Capacity mismatch often = missing active-status filter, stale field usage, or missing transaction/lock.

### Locks, deadlocks and rollback

- Inspect lock order; all booking/rescue transactions lock truck IDs sorted; keep transactions bounded; known serialization/deadlock errors retry only safe transient operations.
- For rollback bugs, confirm transaction wraps booking + allocations + idempotency record + audit; an error after partial writes indicates a transaction boundary bug.

### Constraint violations

- DB check constraints enforce positive capacity/pallets, `minTemp <= maxTemp`, latitude/longitude bounds; map violations to proper 400/422/409, not 500 raw messages. Ensure seed/migrations use valid values.

## 6. Edge Cases to Watch

| Edge case                        | Expected behavior                                                                              |
| -------------------------------- | ---------------------------------------------------------------------------------------------- |
| Conflicting dispatcher approvals | One wins, other `409 RESCUE_PLAN_ALREADY_PROCESSED`; one dispatch/allocation set; safe refresh |
| Idempotency replay               | Same key + same normalized payload replays stored result, no second booking                    |
| Idempotency key reuse            | Different payload + same key -> `409 IDEMPOTENCY_KEY_REUSED`                                   |
| Atomic rollback                  | Failed multi-truck booking leaves zero booking/allocation rows                                 |
| Incomplete rescue                | Clearly marked incomplete; cannot be approved as complete                                      |
| Missing location/ETA             | Planner uses documented neutral policy and exposes limitation; no invented real ETA            |
| Temperature boundaries           | Candidate zone fully contains required range, inclusive boundary consistent                    |
| Shipment already booked          | `409 SHIPMENT_ALREADY_BOOKED`; no duplicate active booking                                     |
| Cooling failure                  | Truck becomes `OUT_OF_SERVICE`; never a rescue candidate; affected active cargo listed         |
| Partial result                   | Never return partial booking or complete rescue as success                                     |

## 7. Debugging Checklist by Feature

| Feature           | Verify                                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-01 Trucks      | validation (unique truckNumber, positive capacity, temp min<=max), capacity derived active allocations, status changes preserve allocations, audit rows |
| FR-02 Booking     | deterministic eligibility/allocation, sorted locks, transaction all-or-nothing, sum=palletCount, caches/UI refresh                                      |
| FR-03 Idempotency | header required, canonical hash, unique key race, replay, key reuse `409`, stored response same transaction                                             |
| FR-04 Emergencies | atomic emergency + truck status policy + affected active cargo + audit; breach policy explicit                                                          |
| FR-05 Planning    | stage A filters then stage B scores 40/30/20/10, tie-breaks deterministic, reasons/breakdown/version, incomplete marker, no real ETA claim              |
| FR-06 Approval    | `PENDING_APPROVAL` + version conditional, sorted locks/revalidation, transfer/release atomic no double-count, one winner, rejection rules/audit         |
| FR-08 Console     | loading/empty/error/filled/pending/conflict states, disable pending, plain-language conflicts, real backend mutations, refresh queries                  |
| Health/readiness  | `/health`, `/api/health`, `/health/ready`; DB failure -> 503 `DATABASE_UNAVAILABLE`                                                                     |

## 8. Best Practices and Known Limitations

- Read existing files/docs/skills before editing; no invented requirements/fields/states/screens.
- Use `.env.example` placeholders only; never commit/push `.env` or `.env.test`; database link stays in local ignored `backend/.env`.
- Never bypass validation/checks or weaken tests to make something pass; fix root cause.
- Do not use SQLite/mocks for PostgreSQL concurrency tests; no in-memory idempotency/capacity; no fake UI success.
- Keep `git-log.md` original/unmodified; preserve docs/registries with behavior changes.
- Known limitations: no auth/RBAC; no real IoT/ERP/GPS/traffic; deterministic heuristic planner (not trained model); no real dispatch provider; single Postgres/modular monolith; unmatched policies (breach status, route policy, one-active-booking) must be flagged and documented.
