---
name: backend-feature
description: Add or change a backend feature module following the backend feature file pattern, Zod validation, service-owned invariants, Prisma transactions and real PostgreSQL tests. Use for any work under backend/.
---

# Backend feature workflow

## Source documents

| Document | Read for |
| --- | --- |
| `skills/prd-writer/PRD.md` | §04 scope and constraints (core logic only, TypeScript ecosystem, no authentication, single Docker command), §05 submission requirements. |
| `skills/prd-writer/PRD.md` | §4 FR-01 through FR-07 business rules and acceptance criteria; §5 non-functional requirements; §6 state models; §7 demo scenarios A–G; §9 assumptions and limitations. |
| `skills/api-spec-writer/API.md` | §1 success/error envelopes and status codes; §3 trucks; §4 bookings; §5 emergencies; §6 rescue planning; §7 dispatcher decisions; §8 audit logs; §9 dashboard; §10 validation rules; §11 error code catalogue; §12 implementation notes. |
| `skills/backend-writer/DATABASE.md` | §2 entities and relations; §3 relationship rules; §4 capacity accounting; §5 Prisma schema blueprint; §6 schema corrections and check constraints; §7 capacity query; §8 required indexes; §9 transaction and locking requirements. |
| `skills/plan-writer/PLAN.md` | Phases 1–5 build order and exit criteria; §6 testing plan; §7 seed data; §8 error handling and observability; §10 submission checklist. |

Repository sources: `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, `skills/prd-writer/PRD.md`, `rules/scoped/backend.md`, `backend/README.md`, `backend/prisma/schema.prisma`.

1. Read the mapped sections above, the Prisma model in `backend/prisma/schema.prisma`, and the existing feature folder before editing.
2. Create or update the feature module in `backend/src/features/<feature>/` with the standard files: `<feature>.router.ts`, `<feature>.controller.ts`, `<feature>.service.ts`, `<feature>.model.ts`, `<feature>.validation.ts`, `<feature>.types.ts`.
3. Put Zod schemas in `<feature>.validation.ts` (strict objects, bounded pagination, UUID params, business-shape checks where practical) matching `skills/api-spec-writer/API.md` §10.
4. Keep `<feature>.controller.ts` thin: parse input, call the service, send via `sendSuccess`; throw `AppError`/`appError` for errors using only codes from `skills/api-spec-writer/API.md` §11.
5. Implement business invariants in `<feature>.service.ts`. Use Prisma transactions and sorted `SELECT ... FOR UPDATE` locks for capacity, booking and rescue decisions per `skills/backend-writer/DATABASE.md` §4 and §9. Recompute values server-side.
6. Put reusable Prisma queries in `<feature>.model.ts`. Do not add an extra abstraction layer unless a query is reused.
7. Mount routes in `backend/src/app.ts` under `/api`. Follow the exact paths, statuses and idempotency behaviour in `skills/api-spec-writer/API.md` §3–§9.
8. Write audit events for mutations per `skills/prd-writer/PRD.md` FR-07. Never leak stack traces, SQL or secrets.
9. Add unit tests in `backend/tests/unit/` and real PostgreSQL integration tests in `backend/tests/integration/` for concurrency, rollback and idempotency behaviour per `skills/plan-writer/PLAN.md` §6.
10. Run `pnpm typecheck`, `pnpm test`, `pnpm build` in `backend/` (or `pnpm check`) before calling the work done.
