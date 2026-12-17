---
name: backend-feature
description: Add or change a backend feature module following the backend feature file pattern, Zod validation, service-owned invariants, Prisma transactions and real PostgreSQL tests. Use for any work under backend/.
---

# Backend feature workflow

## Source documents

| Document | Read for |
| --- | --- |
| `skills/prd-writer/PRD.md` | scope/constraints (core logic only, TypeScript ecosystem, no authentication, single Docker command), submission requirements, FR-01 through FR-07 business rules and acceptance criteria, non-functional requirements, state models, demo scenarios A–G, assumptions and limitations. |
| `skills/api-spec-writer/API.md` | `1. Conventions` (success/error envelopes, status codes, Error code catalogue); `3. Trucks`; `4. Bookings`; `5. Emergencies`; `6. Rescue Planning`; `7. Dispatcher Decisions`; `8. Audit Logs`; `9. Dashboard Overview`; `11. Validation Rules`; `15. Implementation Notes`. |
| `skills/backend-writer/DATABASE.md` | entities/relations; capacity accounting; Prisma schema blueprint; schema corrections/check constraints; capacity query; required indexes; transaction and locking requirements (`12. Core Feature Implementations and Data Flow`). |
| `skills/plan-writer/PLAN.md` | phases 1–5 build order/exit criteria; `6. Cross-Cutting Workstreams` (Testing plan); `9. Seed Data`; `10. Submission Checklist`. |
| `backend/skill-docs/README.md` and `backend/skill-docs/templates/` | file pattern, copy-paste templates (router, controller, validation, service, model, types, test, checklist). |
| `skills/testing-writer/TESTING.md` and `skills/debugging-writer/DEBUGGING.md` | test strategy/commands and troubleshooting playbook. |

Repository sources: `backend/README.md`, `backend/skill-docs/README.md`, `backend/skill-docs/templates/`, `backend/prisma/schema.prisma`, `backend/src/app.ts`, `backend/src/shared/`, `rules/scoped/backend.md`.

1. Read the mapped sections above, `rules/scoped/backend.md`, `backend/prisma/schema.prisma`, and the existing feature folder before editing.
2. Start from `backend/skill-docs/templates/` and create/update the feature module in `backend/src/features/<feature>/` with the standard files: `<feature>.router.ts`, `<feature>.controller.ts`, `<feature>.service.ts`, `<feature>.model.ts`, `<feature>.validation.ts`, `<feature>.types.ts`. No business logic in router/controller/model.
3. Put Zod schemas in `<feature>.validation.ts` (strict objects, UUID params, bounded pagination default 1/20 max 100, positive pallet counts, finite temperatures `min <= max`, non-empty length-limited strings) matching `skills/api-spec-writer/API.md` — `11. Validation Rules`. Reject unknown fields where practical.
4. Keep `<feature>.controller.ts` thin: parse input, call the service, send via `sendSuccess`; throw `AppError`/`appError` using only codes from `skills/api-spec-writer/API.md` — `1. Conventions` (Error code catalogue). Use `asyncHandler`; never expose raw DB/SQL errors or stack traces. `POST /api/bookings` requires `Idempotency-Key` -> `400 IDEMPOTENCY_KEY_REQUIRED` when missing.
5. Implement business invariants in `<feature>.service.ts`. Use Prisma transactions and sorted `SELECT ... FOR UPDATE` locks for capacity, booking and rescue decisions per `skills/backend-writer/DATABASE.md` — `6. Capacity Accounting Policy` and `12. Core Feature Implementations and Data Flow` (Transaction and locking requirements). Recompute capacity, totals, scores and eligibility server-side; never trust client-supplied values. Capacity is derived from active allocations, not stored `availableCapacity`.
6. Put reusable Prisma queries in `<feature>.model.ts` only; keep eligibility/allocation/planner/scoring logic in service/planner. Handle Decimal conversion explicitly; parameterize all queries.
7. Mount routes in `backend/src/app.ts` under `/api` (root `/health` stays working). Follow exact paths, statuses and idempotency/conflict behaviour in `skills/api-spec-writer/API.md` — `3. Trucks` through `9. Dashboard Overview`. Planner: stage A eligibility filters before stage B deterministic scoring (weights distance 40, eta 30, capacity fit 20, route compatibility 10; missing location/ETA neutral policy + limitation; incomplete plan marked). Approval: conditional `PENDING_APPROVAL` + `version = expectedVersion`, revalidate candidates inside transaction, atomic source release/destination reservation without double-counting, one concurrent winner, no duplicate dispatch on retry.
8. Write audit events for mutations per `skills/prd-writer/PRD.md` FR-07 (append-only, no secrets). Never add authentication/authorization; never leak stack traces, SQL or secrets.
9. Add unit tests in `backend/tests/unit/` and real PostgreSQL integration tests in `backend/tests/integration/` using `backend/skill-docs/templates/test.md` for concurrency, rollback, idempotency, rescue planning and concurrent approvals per `skills/plan-writer/PLAN.md` — `6. Cross-Cutting Workstreams` (Testing plan). Do not use SQLite/mocks for concurrency or in-memory idempotency/capacity.
10. Use `backend/skill-docs/templates/checklist.md`; verify `.env` stays local/ignored and only `.env.example` is a safe placeholder; update docs/status when behavior changes; debug failures per `skills/debugging-writer/DEBUGGING.md`; run `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm build` in `backend/` (`pnpm check` covers typecheck + format:check + test, not build) before calling the work done.
