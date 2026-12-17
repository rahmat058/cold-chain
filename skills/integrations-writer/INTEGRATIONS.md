# ColdChain Pro — External Integrations Guide (skills/integrations-writer/INTEGRATIONS.md)

> Source of truth for integrations derived from `skills/prd-writer/PRD.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, `skills/plan-writer/PLAN.md`, and `skills/setup-guide-writer/SETUP.md`.
> The prototype has **no external third-party integrations**. This document records that boundary and explains how to add one safely later.

## 1. Integration List

| Integration                                                | Status                                 | Purpose                                                                                                                       |
| ---------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Authentication / SSO / OAuth                               | Not integrated (out of scope)          | No login/signup/JWT/RBAC per assignment                                                                                       |
| Real ERP / partner webhooks                                | Not integrated (out of scope)          | Partner systems may call `POST /api/bookings` directly as an HTTP client in tests/demo; no ERP connector is built             |
| IoT temperature sensors                                    | Not integrated (out of scope)          | Emergencies are manual operator records                                                                                       |
| Live GPS / route optimization / traffic APIs               | Not integrated (out of scope)          | Planner uses deterministic documented proximity/ETA fallback policy                                                           |
| Paid LLM / external AI APIs                                | Not integrated (out of scope)          | Rescue planner is local heuristic `heuristic-v1`                                                                              |
| Payments / invoicing                                       | Not integrated (out of scope)          | —                                                                                                                             |
| Email / SMS / push notifications                           | Not integrated (out of scope)          | —                                                                                                                             |
| Cloud storage / file upload                                | Not integrated (out of scope)          | —                                                                                                                             |
| Analytics / error tracking (Sentry, etc.)                  | Not integrated                         | Logs only; no analytics SDK                                                                                                   |
| Kafka / Redis / message brokers / microservices            | Not integrated (out of scope)          | Modular monolith + one PostgreSQL                                                                                             |
| PostgreSQL 16 database (Docker image `postgres:16-alpine`) | Local Docker Compose service `db`      | Runtime database connection via Compose-injected `DATABASE_URL` (`db:5432`) or local `localhost:5432`                         |
| Adminer database dashboard (`adminer:latest`)              | Local Docker Compose service `adminer` | Developer convenience UI on `http://localhost:8081` (`ADMINER_PORT`) for inspecting local tables; not an external integration |

All application integrations are local: browser -> HTTP API, API -> PostgreSQL through Prisma, Docker Compose service networking. AI coding agents are development tooling only and interact with repo files/rules; they are not application runtime integrations.

## 2. Internal Runtime Connections

### 2.1 Frontend -> Backend API

- **Purpose:** operations console reads/writes all data through the API.
- **Configuration:** `frontend/src/services/http/http.config.ts` reads `NEXT_PUBLIC_API_URL` (default `http://localhost:4000`); CORS allowlist is backend `CORS_ORIGIN` (`http://localhost:3000`).
- **Usage example:** `GET ${NEXT_PUBLIC_API_URL}/api/trucks`, `POST ${NEXT_PUBLIC_API_URL}/api/bookings` with `Idempotency-Key` header.
- **Error handling:** standard `{ error: { code, message, details } }`; services throw typed errors; pages show plain-language messages/conflicts and never fake success.
- **Security:** no auth by scope; keep CORS allowlist explicit; never embed secrets in Next.js public env (`NEXT_PUBLIC_*` is public build-time config).
- **Docker:** frontend build arg `NEXT_PUBLIC_API_URL=http://localhost:${API_PORT:-4000}` and backend `CORS_ORIGIN` include `http://localhost:${WEB_PORT:-3000}`.
- **API docs:** Swagger UI at `GET /api-docs` and OpenAPI 3.0.3 JSON at `GET /api-docs.json` expose the same contract locally; never include secrets in example payloads.

### 2.2 Backend -> PostgreSQL via Prisma

- **Purpose:** transactional persistence, capacity/idempotency/rescue invariants, audit.
- **Configuration:** `DATABASE_URL` in `backend/.env` or Compose-injected env (`postgresql://...@db:5432/...` inside Compose network). Use the Docker Compose PostgreSQL image (`postgres:16-alpine`) with default local database `coldchain`/`coldchain`/`coldchain`; no external/managed database URL is used. Keep local credentials in ignored `.env` only (never commit).
- **Migrations/seed:** `pnpm prisma:migrate` locally, `pnpm prisma:deploy` in containers, idempotent `pnpm db:seed`.
- **Usage:** services use Prisma client from `bootstrap/database.ts`; capacity derived from active rows; transactions with sorted `SELECT ... FOR UPDATE` locks; durable `IdempotencyRecord` unique key.
- **Error handling:** `GET /health/ready` checks DB and returns `503 DATABASE_UNAVAILABLE`; never expose raw DB/SQL errors; log structured errors.
- **Security:** env-only secrets; parameterized Prisma queries; migrations reviewed; no public database port required in production (Compose exposes locally for dev convenience).

### 2.3 Docker Compose service networking

- **Services:** `db` (Postgres 16 healthcheck), `backend` (waits for DB healthy, startup migrations/seed), `frontend` (Next.js standalone server on port 3000), `adminer` (local DB dashboard, waits for DB healthy, default `http://localhost:8081`).
- **Configuration:** root `.env` supports `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `API_PORT`, `WEB_PORT`, `ADMINER_PORT`.
- **Usage:** `docker compose up --build` from repo root; internal `DATABASE_URL` uses host `db:5432`.
- **Monitoring:** container logs via `docker compose logs`; health checks at `/health` and `/health/ready`; Swagger UI at `/api-docs`; Adminer at `ADMINER_PORT`.

## 3. Credentials and Environment Variables

No third-party API keys or credentials are required. Environment variables (safe examples only):

```env
# Root (Compose)
POSTGRES_DB=coldchain
POSTGRES_USER=coldchain
POSTGRES_PASSWORD=coldchain
POSTGRES_PORT=5432
API_PORT=4000
WEB_PORT=3000
ADMINER_PORT=8081

# backend/.env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public
CORS_ORIGIN=http://localhost:3000
LOG_LEVEL=info

# frontend/.env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_APP_ENV=development
```

Rules:

- Keep `.env.example` updated with safe placeholders only.
- Never commit real `.env`, `.env.test`, connection strings, credentials or local volumes.
- Production secrets (if ever added) live only in environment variables/secret managers, never in code or docs.
- Database credentials should live only in the ignored `backend/.env` or root `.env` Compose overrides; do not place real credentials in README, docs, tests or Dockerfiles.

## 4. Rate Limits, Quotas and Cost

- No paid services, quotas or per-call costs in the prototype.
- No API rate limiting implemented (no auth/infra scope). A future public deployment would add rate limiting and document limits, `429` behavior and budget/quotas here.
- The database runs locally from the Docker PostgreSQL image (`postgres:16-alpine`) with a named volume (`coldchain-postgres`); monitor local disk usage. No paid database service or provider quota exists in this prototype.

## 5. Error Handling, Retries and Fallback

- **Frontend HTTP boundary:** typed errors, loading/error states, retry via user action or query refetch; show conflict/errors in plain language; never fake success.
- **Idempotency:** retries of `POST /api/bookings` are safe through durable `Idempotency-Key`; same key+same payload replays, different payload returns `409 IDEMPOTENCY_KEY_REUSED`.
- **External side effects:** none exist (no real dispatch provider). Any future external dispatch must be idempotent, retried only when safe, and recorded atomically with state in the DB (outbox pattern; not in MVP).
- **Database unavailable:** readiness returns `503 DATABASE_UNAVAILABLE`; request errors map to documented envelope; transactions roll back; bounded retries only for safe transient conflicts.
- **No fallback to in-memory idempotency/capacity** and no fallback to mock data in production UI.

## 6. Security Best Practices

- No authentication in this prototype by explicit assignment scope; do not add auth endpoints.
- Zod validation at the HTTP boundary; reject unknown fields where practical; bounded payload (100kb JSON limit), helmet, explicit CORS allowlist, `x-powered-by` disabled.
- Never trust client-supplied capacity, totals, score, eligibility or allocation; recompute server-side.
- Capacity and idempotency durable in PostgreSQL; transactions with sorted `FOR UPDATE` locks; audit append-only without secrets.
- Never expose stack traces, SQL, secrets or raw DB errors; one error middleware.
- Keep Next.js public env free of secrets (client-visible); backend secrets stay in server env only.
- Do not log credentials or full sensitive payloads.

## 7. Testing Each Integration

- **Database:**
  - `docker compose up -d db` then `cd backend && pnpm prisma:migrate && pnpm db:seed`.
  - `curl http://localhost:4000/health/ready` -> ready/database up.
  - Integration tests run against real PostgreSQL: `pnpm test:integration` (configure test `DATABASE_URL` locally, never commit).
- **Frontend -> backend:**
  - Open console, dashboard fetches real `/api/dashboard/overview`; network tab shows requests to `NEXT_PUBLIC_API_URL`.
  - Run `cd frontend && pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build` and review `frontend/skill-docs/13-review-checklist.md`.
- **Compose networking:**
  - Clean-start test `docker compose down -v` then `docker compose up --build`; verify health/readiness, Swagger at `/api-docs`, Adminer at `http://localhost:8081`, and the console.
- **Adminer:**
  - Local inspection only; login with Compose defaults (`PostgreSQL`, server `db`, `coldchain`/`coldchain`/`coldchain`). Never expose it publicly or treat it as an application dependency.
- **No external integrations to test:** any future integration must add automated tests for success, validation failure, timeout/error and idempotency/credential handling.

## 8. Monitoring and Logging

- Structured Winston logs in backend (`LOG_LEVEL`), request method/URL/status/duration, no secrets.
- Append-only `AuditLog` records business actions; admin query at `GET /api/audit-logs`.
- Health/readiness endpoints for orchestrator/Compose checks.
- No Sentry/LogRocket/external analytics configured. For debugging, use `docker compose logs`, backend logs, browser network tab and database inspection; see `skills/debugging-writer/DEBUGGING.md`.

## 9. How to Add a New Integration Later

Only add integrations if project scope changes and the human approves. Recommended flow:

1. **Update docs first:** record the service purpose, credentials, env vars, rate limits/quotas, failure behavior and security boundary in this file and `skills/api-spec-writer/API.md`/`skills/plan-writer/PLAN.md` as applicable.
2. **Design boundary:** keep third-party calls inside a backend service adapter (not controllers or frontend directly); define timeout, retry policy (only idempotent operations), circuit/fallback behavior and error mapping to documented codes.
3. **Configuration:** add safe placeholder vars to `.env.example`; real values only in local `.env`/secret manager; never commit or log them.
4. **Validation & persistence:** validate outbound configuration; persist idempotency/outbox state in PostgreSQL when side effects matter; never use in-memory state for critical flows.
5. **Security:** least-privilege keys, rotation procedure, no secrets in frontend bundle (`NEXT_PUBLIC_*` is public), sanitize logs, HTTPS endpoints.
6. **Testing:** unit tests for mapping/error handling; integration/contract tests with mocked provider boundary where appropriate; never use fake success in UI; document manual verification commands.
7. **Observability:** log errors without secrets, add health dependency status if critical, document monitoring.
8. **Scope check:** authentication, paid LLM APIs, Kafka, Redis, microservices and real ERP/IoT/GPS remain out of scope unless the assignment requirement is updated.

## 10. Troubleshooting Common Integration Issues

| Problem                                         | Likely cause                                                                                | Solution                                                                                                                                                |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend gets CORS error                        | Origin missing in `CORS_ORIGIN` or `NEXT_PUBLIC_API_URL` wrong                              | Update backend `CORS_ORIGIN`, set frontend `NEXT_PUBLIC_API_URL`, restart/rebuild                                                                       |
| `503 DATABASE_UNAVAILABLE`                      | DB container not running/healthy, wrong `DATABASE_URL`/host/port, or migrations not applied | Run `docker compose up -d db`; for Compose use injected host `db:5432`, for host-run backend use `localhost:5432`; verify credentials; apply migrations |
| Prisma connection works locally but not Compose | Using `localhost` inside container                                                          | Let Compose inject `db` host URL; don't override with localhost in container env                                                                        |
| `501 NOT_IMPLEMENTED`                           | Feature module not implemented yet                                                          | Expected scaffold behavior; implement per `skills/plan-writer/PLAN.md`; no fake UI success                                                              |
| `409 IDEMPOTENCY_KEY_REUSED`                    | Same key sent with changed booking payload                                                  | Use a new key for a new logical request; inspect canonical hash/payload                                                                                 |
| `409 RESCUE_PLAN_ALREADY_PROCESSED`             | Another dispatcher decided first or stale version                                           | Refresh plan status/version; show conflict clearly                                                                                                      |
| Credential accidentally printed/staged          | `.env` not ignored or secret pasted into docs/commit                                        | Remove from commit/history as appropriate, rotate credential, keep secret only in ignored env file                                                      |
