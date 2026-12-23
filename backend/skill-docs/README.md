# Backend docs and templates

Guardrails and copy-paste templates for ColdChain Pro backend work. This folder mirrors `frontend/skill-docs/templates/` so API modules are built from the same rules every time.

## Source of truth (read before editing)

| Document                                             | Use                                                          |
| ---------------------------------------------------- | ------------------------------------------------------------ |
| `../../skills/prd-writer/PRD.md`                     | FR-01 to FR-08 business rules, roles, demo scenarios A–G     |
| `../../skills/api-spec-writer/API.md`                | endpoints, envelopes, statuses, error codes, validation      |
| `../../skills/backend-writer/DATABASE.md`            | schema, constraints, capacity accounting, locks/transactions |
| `../../skills/plan-writer/PLAN.md`                   | phases, testing plan, seed, checklist                        |
| `../README.md`                                       | backend structure, scripts, env, mounted API                 |
| `../../rules/scoped/backend.md`                      | non-negotiable invariants and commands                       |
| `../../.commandcode/skills/backend-feature/SKILL.md` | end-to-end feature workflow                                  |

## Feature module files

Every feature lives in `backend/src/features/<feature>/`:

```
<feature>.router.ts       route wiring only
<feature>.controller.ts   parse Zod input, call service, send { data, meta? }
<feature>.validation.ts   Zod schemas; reject unknown fields
<feature>.service.ts      business rules, transactions, locks, audit writes
<feature>.model.ts        Prisma data access boundary
<feature>.types.ts        module types
```

Cross-cutting helpers live in `backend/src/shared/` (`error.ts`, `http.ts`, `async.ts`, `capacity.ts`, `locks.ts`, `temperature.ts`, `routing.ts`, `pagination.ts`, `idempotency.ts`, `request.ts`, `numbers.ts`). Mount routers in `backend/src/app.ts` under `/api/v1` (root for `/health` and `/health/ready`).

## Templates

| Template                                             | Creates                                     |
| ---------------------------------------------------- | ------------------------------------------- |
| [templates/router.md](./templates/router.md)         | `<feature>.router.ts`                       |
| [templates/controller.md](./templates/controller.md) | `<feature>.controller.ts`                   |
| [templates/validation.md](./templates/validation.md) | `<feature>.validation.ts`                   |
| [templates/service.md](./templates/service.md)       | `<feature>.service.ts`                      |
| [templates/model.md](./templates/model.md)           | `<feature>.model.ts`                        |
| [templates/types.md](./templates/types.md)           | `<feature>.types.ts`                        |
| [templates/test.md](./templates/test.md)             | unit + real PostgreSQL integration tests    |
| [templates/checklist.md](./templates/checklist.md)   | review/done checklist for every API feature |

## Non-negotiable invariants

- Capacity is derived from active `BookingAllocation` rows plus active rescue reservations inside the same transaction that locks truck rows; never a stored `availableCapacity` field.
- Booking is all-or-nothing; `Idempotency-Key` is durable in PostgreSQL (unique key + canonical request hash); same key + same payload replays; same key + different payload returns `409 IDEMPOTENCY_KEY_REUSED`. A best-effort local MailHog confirmation email is sent only after a newly created `CONFIRMED` booking commits; failures are logged, never retried, and replays never resend.
- Transactions use `SELECT ... FOR UPDATE` with truck IDs locked in stable sorted order in booking and rescue approval.
- Rescue planner filters deterministically before scoring; incomplete plans are marked incomplete and cannot be approved as complete; a cooling-failed truck is never a rescue candidate.
- Rescue approval conditionally transitions `PENDING_APPROVAL` with `version = expectedVersion`; concurrent approvals yield one success + one `409 RESCUE_PLAN_ALREADY_PROCESSED`; no duplicate dispatch.
- Audit entries append-only; no secrets; no authentication (out of scope); never expose stack traces, SQL, secrets or raw DB errors.

## Environment and database

- `backend/.env` is local only and ignored by git; never commit or push it. For host-run development, use the Docker Compose PostgreSQL image (`postgres:16-alpine`) URL: `DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public`, Redis Stack `REDIS_URL=redis://localhost:6379`, and MailHog `SMTP_HOST=localhost` / `SMTP_PORT=1025` (`MAIL_ENABLED=true`).
- Only `backend/.env.example` is committed, with safe placeholder `DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public` and non-secret defaults (including `MAIL_FROM` / `BOOKING_CONFIRMATION_TO`).
- Start Postgres, Redis Stack and MailHog with `docker compose up -d db redis mailhog` (repo root), then `pnpm prisma:generate`, `pnpm prisma:migrate`, `pnpm db:seed`, `pnpm dev` in `backend/`.
- Migrations and seed must work from an empty database; seed is deterministic/idempotent.

## Commands

| Command                                 | Purpose                                                                     |
| --------------------------------------- | --------------------------------------------------------------------------- |
| `pnpm typecheck`                        | strict TypeScript check                                                     |
| `pnpm test`                             | Vitest unit/route tests (integration against real Postgres when configured) |
| `pnpm build`                            | tsup bundle `server` and `seed`                                             |
| `pnpm check`                            | typecheck + format:check + test (does not run build)                        |
| `pnpm prisma:migrate` / `prisma:deploy` | local migration / deploy migration                                          |
| `pnpm db:seed`                          | idempotent seed                                                             |
