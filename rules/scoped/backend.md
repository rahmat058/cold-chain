# Backend rules (`backend/**`)

Source of truth: `skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md`, `backend/README.md`, and `backend/skill-docs/README.md`. Templates live in `backend/skill-docs/templates/` with the done checklist in `backend/skill-docs/templates/checklist.md`. The docs win over this summary; update both in the same change if they conflict.

## Structure

- Express + TypeScript (strict) + Prisma + PostgreSQL. Zod at the HTTP boundary. Vitest + Supertest. tsup build. Docker Compose from repo root.
- Every feature lives in `src/features/<feature>/` and follows the same file pattern (start from `backend/skill-docs/templates/`):
  - `<feature>.router.ts` — route wiring only.
  - `<feature>.controller.ts` — parse/validate input, call service, send `{ data, meta? }`; stay thin.
  - `<feature>.validation.ts` — Zod schemas; reject unknown fields.
  - `<feature>.service.ts` — business rules, transactions, locking, audit writes.
  - `<feature>.model.ts` — Prisma data access boundary; keep reusable queries here, avoid excessive abstraction.
  - `<feature>.types.ts` — module types.
- Cross-cutting primitives live in `src/shared/`: `error.ts` (AppError + error middleware), `http.ts` (success envelope), `async.ts`, `pagination.ts`, `idempotency.ts`, `request.ts`. Bootstrap (env, logger, Prisma client, shutdown) lives in `src/bootstrap/`.
- Mount every new router in `src/app.ts` under `/api` (or root for `/health`). Keep `/health` and `/health/ready` working.
- For any new/changed API feature, follow `.commandcode/skills/backend-feature/SKILL.md`, use backend templates, verify with `backend/skill-docs/templates/checklist.md`, and use `skills/testing-writer/TESTING.md` and `skills/debugging-writer/DEBUGGING.md` for tests/debugging.

## Non-negotiable invariants

- Capacity accounting: sum active `BookingAllocation` rows (and active rescue reservations) inside the same transaction that locks the truck rows. Never trust a stored available-capacity field.
- Booking (`POST /api/bookings`): requires `Idempotency-Key`; same key + same normalized payload replays the stored result; same key + different payload returns `409 IDEMPOTENCY_KEY_REUSED`; concurrent same-key requests never create two bookings; allocation must be all-or-nothing and deterministic; never return a partial booking as success.
- Locks: PostgreSQL transaction + `SELECT ... FOR UPDATE`, always lock truck IDs in sorted order, consistent order across booking and rescue approval. Bounded retries only for safe transient conflicts.
- Rescue planner: two stages — deterministic eligibility filters first (available, not failed truck, temperature range covers shipment range, enough remaining capacity, route policy), then deterministic scoring (weights in one module; distance 40, eta 30, capacity fit 20, route compatibility 10; missing location/ETA uses documented neutral policy and exposes the limitation). Same input produces same ordering/scores. Incomplete rescue must be marked incomplete and cannot be approved as complete.
- Rescue approval: conditional transition where plan is `PENDING_APPROVAL` and `version = expectedVersion`; revalidate candidate trucks inside the transaction; transfer/release source allocation and create destination reservation atomically without double-counting pallets; concurrent approvals must yield one success and one `409 RESCUE_PLAN_ALREADY_PROCESSED`; approval retry must not duplicate dispatch.
- Emergency creation: atomically persist emergency, update truck status policy (`COOLING_FAILURE` -> `OUT_OF_SERVICE`; explicit policy for `TEMPERATURE_BREACH`), find affected active cargo, write audit events. A truck with unresolved cooling failure is never a rescue candidate.
- Audit: write append-only audit events for truck changes, booking create/cancel, allocation changes, emergency changes, rescue plan generate/approve/reject/dispatch and idempotency conflicts. Never store secrets.
- Validation: UUID params, positive integer pallets, finite temperatures with `min <= max`, bounded pagination, supported enums, non-empty length-limited strings. Never expose stack traces, SQL, secrets or raw DB errors.
- No authentication in this prototype.

## Testing and commands

- Unit tests for temperature compatibility, capacity calculation, allocation distribution, planner eligibility/scoring/tie-breaks, canonical hashing and state transitions.
- Integration tests against real PostgreSQL for booking, split allocation, rollback, idempotency replay/reuse, concurrent last-slot booking, emergency creation, rescue planning, concurrent approvals and duplicate-reservation prevention.
- Do not use SQLite as a substitute for PostgreSQL concurrency tests. Do not use in-memory state for idempotency or capacity. Do not use mock data as the final backend.
- Seed data must be deterministic and idempotent (`src/seed/seed.ts`).
- Verify with `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm build` in `backend/` (`pnpm check` covers typecheck + format:check + test, not build). Keep `.env` local/ignored; only `.env.example` with safe placeholders is committed.
- For debugging failures, follow `skills/debugging-writer/DEBUGGING.md` / `.commandcode/skills/debugging-writer/SKILL.md`; do not bypass checks or weaken tests.
