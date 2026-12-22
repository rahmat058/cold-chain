# Backend rules (`backend/**`)

Source of truth: `skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md`, `backend/README.md`, and `backend/skill-docs/README.md`. Templates live in `backend/skill-docs/templates/` with the done checklist in `backend/skill-docs/templates/checklist.md`. The docs win over this summary; update both in the same change if they conflict.

## Structure

- Express + TypeScript (strict) + Prisma + PostgreSQL + Redis cache (`redis` v6). Zod at the HTTP boundary. Vitest + Supertest. tsup build. Docker Compose from repo root (Postgres + Redis + Adminer + Redis Commander).
- Every feature lives in `src/features/<feature>/` and follows the same file pattern (start from `backend/skill-docs/templates/`):
  - `<feature>.router.ts` — route wiring only.
  - `<feature>.controller.ts` — parse/validate input, call service, send `{ data, meta? }`; stay thin.
  - `<feature>.validation.ts` — Zod schemas; reject unknown fields.
  - `<feature>.service.ts` — business rules, transactions, locking, audit writes.
  - `<feature>.model.ts` — Prisma data access boundary; keep reusable queries here, avoid excessive abstraction.
  - `<feature>.types.ts` — module types.
- Cross-cutting primitives live in `src/shared/`: `error.ts` (AppError + error middleware), `http.ts` (success envelope), `async.ts`, `pagination.ts`, `idempotency.ts`, `idempotencyStore.ts` (scoped durable claim/replay/complete), `cache.ts` (Redis cache helper, TTL + version invalidation, ping/fallback), `locks.ts` (sorted row locks), `retry.ts` (bounded transient retries), `request.ts`. Bootstrap (env, Redis client, logger, Prisma client, shutdown) lives in `src/bootstrap/`.
- Mount every new router in `src/app.ts` under `/api` (or root for `/health`). Keep `/health` and `/health/ready` working.
- For any new/changed API feature, follow `.commandcode/skills/backend-feature/SKILL.md`, use backend templates, verify with `backend/skill-docs/templates/checklist.md`, and use `skills/testing-writer/TESTING.md` and `skills/debugging-writer/DEBUGGING.md` for tests/debugging.

## Non-negotiable invariants

- Capacity accounting: sum active `BookingAllocation` rows (and active rescue reservations) inside the same transaction that locks the truck rows. Never trust a stored available-capacity field.
- Booking (`POST /api/bookings`): requires `Idempotency-Key`; same key + same normalized payload replays the stored result; same key + different payload returns `409 IDEMPOTENCY_KEY_REUSED`; concurrent same-key requests never create two bookings; allocation must be all-or-nothing and deterministic; never return a partial booking as success. Durable records are scoped `(scope, key)` (`BOOKING`).
- Emergency/IoT alert creation (`POST /api/emergencies`): requires `Idempotency-Key`; durable scoped record (`scope = EMERGENCY`) replays stored emergency for same key + same payload with no duplicate status change/audit; different payload returns `409 IDEMPOTENCY_KEY_REUSED` with scoped `IDEMPOTENCY_CONFLICT` audit; concurrent same-key retries create one emergency.
- Locks: PostgreSQL transaction + `SELECT ... FOR UPDATE`, always lock truck IDs in sorted order, consistent order across booking and rescue approval. Bounded retries (`src/shared/retry.ts`, max 3 attempts with jitter) only for known transient PostgreSQL conflicts (`P2034`, `40P01`/`40001`); never retry business errors.
- Caching/queueing: Redis caches read-only `/api` GET responses via `src/shared/cache.ts` (default TTL `REDIS_CACHE_TTL_SECONDS=60`; versioned key `coldchain:cache:v<version>:http:<url>`; `X-Cache: HIT/MISS/BYPASS`; successful mutating responses increment `coldchain:cache:version` before responding; errors never cached; Redis outage degrades to PostgreSQL bypass). Never use Redis for authoritative capacity/idempotency/rescue state or add a local/in-memory cache; `/api` responses keep `Cache-Control: no-store`; TanStack Query is the UI cache only. No BullMQ/Kafka/message queue for the synchronous core; Redis Commander is the local web dashboard for cache keys.
- Rescue planner: two stages — deterministic eligibility filters first (available, not failed truck, temperature range covers shipment range, enough remaining capacity, route policy), then deterministic scoring (weights in one module; distance 40, eta 30, capacity fit 20, route compatibility 10; missing location/ETA uses documented neutral policy and exposes the limitation). Same input produces same ordering/scores. Incomplete rescue must be marked incomplete and cannot be approved as complete. The local offline AI-assisted triage assistant (`rescue.triage.ts`, `local-heuristic` / `local-triage-v1`) is advisory only and cannot override eligibility, capacity, weights, ordering, proposed pallets or completeness; no paid AI API/external LLM.
- Rescue approval: conditional transition where plan is `PENDING_APPROVAL` and `version = expectedVersion`; revalidate candidate trucks inside the transaction; transfer/release source allocation and create destination reservation atomically without double-counting pallets; concurrent approvals must yield one success and one `409 RESCUE_PLAN_ALREADY_PROCESSED`; approval retry must not duplicate dispatch.
- Emergency creation: requires scoped durable idempotency (`EMERGENCY`), atomically persists emergency, updates truck status policy (`COOLING_FAILURE` -> `OUT_OF_SERVICE`; explicit policy for `TEMPERATURE_BREACH`), finds affected active cargo, writes audit events and stores response. A truck with unresolved cooling failure is never a rescue candidate.
- Audit: write append-only audit events for truck changes, booking create/cancel, allocation changes, emergency changes, rescue plan generate/approve/reject/dispatch and idempotency conflicts. Never store secrets.
- Validation: UUID params, positive integer pallets, finite temperatures with `min <= max`, bounded pagination, supported enums, non-empty length-limited strings. Never expose stack traces, SQL, secrets or raw DB errors.
- No authentication in this prototype.

## Testing and commands

- Unit tests for temperature compatibility, capacity calculation, allocation distribution, planner eligibility/scoring/tie-breaks, local triage assistant determinism/guardrails, bounded retry helper, Redis cache helper (TTL/version/fallback), canonical hashing and state transitions.
- Integration tests against real PostgreSQL for booking, split allocation, rollback, idempotency replay/reuse, concurrent/stress last-slot booking, emergency creation + scoped idempotency, rescue planning + triage assistant, concurrent/stress approvals, competing plans with spare capacity, duplicate-reservation prevention and cache middleware HIT/MISS + mutation invalidation + bypass.
- Do not use SQLite as a substitute for PostgreSQL concurrency tests. Do not use in-memory state for idempotency or capacity. Do not use mock data as the final backend.
- Seed data must be deterministic and idempotent (`src/seed/seed.ts`).
- Verify with `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm build` in `backend/` (`pnpm check` covers typecheck + format:check + test, not build). Keep `.env` local/ignored; only `.env.example` with safe placeholders is committed.
- For debugging failures, follow `skills/debugging-writer/DEBUGGING.md` / `.commandcode/skills/debugging-writer/SKILL.md`; do not bypass checks or weaken tests.
