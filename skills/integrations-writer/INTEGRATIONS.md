# ColdChain Pro — External Integrations Guide (skills/integrations-writer/INTEGRATIONS.md)

> Source of truth for integrations derived from `skills/prd-writer/PRD.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, `skills/plan-writer/PLAN.md`, and `skills/setup-guide-writer/SETUP.md`.
> The prototype has **no external third-party integrations**. This document records that boundary and explains how to add one safely later.

## 1. Integration List

| Integration                                                                       | Status                                  | Purpose                                                                                                                                                                                                                                      |
| --------------------------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication / SSO / OAuth                                                      | Not integrated (out of scope)           | No login/signup/JWT/RBAC per assignment                                                                                                                                                                                                      |
| Real ERP / partner webhooks                                                       | Not integrated (out of scope)           | Partner systems may call `POST /api/v1/bookings` directly as an HTTP client in tests/demo; no ERP connector is built                                                                                                                         |
| IoT temperature sensors                                                           | Not integrated (out of scope)           | Emergencies are manual operator records                                                                                                                                                                                                      |
| Live GPS / route optimization / traffic APIs                                      | Not integrated (out of scope)           | Planner uses deterministic documented proximity/ETA fallback policy                                                                                                                                                                          |
| Paid LLM / external AI APIs                                                       | Not integrated (out of scope)           | Rescue planner is deterministic `heuristic-v1` plus an offline rule-based AI-assisted triage boundary (`local-heuristic` / `local-triage-v1`); no paid API key or external model                                                             |
| Local AI-assisted triage provider                                                 | Integrated locally (`rescue.triage.ts`) | Advisory summary/recommendation/risk flags from deterministic planner draft; cannot override eligibility/capacity/scoring/completeness                                                                                                       |
| Redis response cache (`redis/redis-stack:latest`)                                 | Integrated (local Docker Compose)       | Cache-aside for read-only `/api/v1` GET responses (TTL 60s, versioned keys invalidated on successful mutations, `X-Cache: HIT/MISS/BYPASS`); Redis outage degrades to PostgreSQL bypass                                                      |
| RedisInsight web dashboard (embedded in `redis/redis-stack`)                      | Integrated (local Docker Compose)       | Redis web UI on `http://localhost:8001` (`REDIS_UI_PORT`) for browsing Redis keys, TTLs and commands; not an external integration                                                                                                            |
| Queues / message brokers (BullMQ, Kafka, AMQP)                                    | Not integrated (deliberate)             | Core workflows are synchronous and transactional; the only external side effects are the local MailHog booking-confirmation and rescue-dispatch emails; durable idempotency + PostgreSQL locks handle contention/retries                     |
| Payments / invoicing                                                              | Not integrated (out of scope)           | —                                                                                                                                                                                                                                            |
| External email / SMS / push providers                                             | Not integrated (out of scope)           | No real external notification provider; local MailHog booking-confirmation and rescue-dispatch emails are the only in-scope notifications                                                                                                    |
| MailHog local booking-confirmation and rescue-dispatch emails (`mailhog/mailhog`) | Integrated (local Docker Compose)       | Best-effort plain-text emails after a newly created `CONFIRMED` booking commits and after a complete rescue plan transitions to `DISPATCHED`; SMTP `1025`, UI `http://localhost:8025`; no retries, no resend on idempotent replay or retries |
| Cloud storage / file upload                                                       | Not integrated (out of scope)           | —                                                                                                                                                                                                                                            |
| Analytics / error tracking (Sentry, etc.)                                         | Not integrated                          | Logs only; no analytics SDK                                                                                                                                                                                                                  |
| Kafka / message brokers / microservices                                           | Not integrated (out of scope)           | Modular monolith + one PostgreSQL + Redis Stack read cache                                                                                                                                                                                   |
| PostgreSQL 16 database (Docker image `postgres:16-alpine`)                        | Local Docker Compose service `db`       | Runtime database connection via Compose-injected `DATABASE_URL` (`db:5432`) or local `localhost:5432`                                                                                                                                        |
| pgAdmin database dashboard (`dpage/pgadmin4:latest`)                              | Local Docker Compose service `pgadmin`  | Developer convenience UI on `http://localhost:5050` (`PGADMIN_PORT`) for inspecting local tables; login from `PGADMIN_EMAIL`/`PGADMIN_PASSWORD`; not an external integration                                                                 |

All application integrations are local: browser -> HTTP API, API -> PostgreSQL through Prisma, API -> Redis Stack read-response cache, API -> MailHog SMTP for booking confirmation and rescue dispatch emails, RedisInsight/pgAdmin/MailHog dashboards, Docker Compose service networking. AI coding agents are development tooling only and interact with repo files/rules; they are not application runtime integrations.

## 2. Internal Runtime Connections

### 2.1 Frontend -> Backend API

- **Purpose:** operations console reads/writes all data through the API.
- **Configuration:** `frontend/src/services/http/http.config.ts` reads `NEXT_PUBLIC_API_URL` (default `http://localhost:4000`); CORS allowlist is backend `CORS_ORIGIN` (`http://localhost:3000`).
- **Usage example:** `GET ${NEXT_PUBLIC_API_URL}/api/v1/trucks`, `POST ${NEXT_PUBLIC_API_URL}/api/v1/bookings` with `Idempotency-Key` header.
- **Error handling:** standard `{ error: { code, message, details } }`; services throw typed errors; pages show plain-language messages/conflicts and never fake success.
- **Security:** no auth by scope; keep CORS allowlist explicit; never embed secrets in Next.js public env (`NEXT_PUBLIC_*` is public build-time config).
- **Docker:** frontend build arg `NEXT_PUBLIC_API_URL=http://localhost:${API_PORT:-4000}` and backend `CORS_ORIGIN` include `http://localhost:${WEB_PORT:-3000}`.
- **API docs:** Swagger UI at `GET /api-docs` and OpenAPI 3.0.3 JSON at `GET /api-docs.json` expose the same contract locally; never include secrets in example payloads.

### 2.2 Backend -> PostgreSQL via Prisma

- **Purpose:** transactional persistence, capacity/idempotency/rescue invariants, audit.
- **Configuration:** `DATABASE_URL` in `backend/.env` or Compose-injected env (`postgresql://...@db:5432/...` inside Compose network). Use the Docker Compose PostgreSQL image (`postgres:16-alpine`) with default local database `coldchain`/`coldchain`/`coldchain`; no external/managed database URL is used. Keep local credentials in ignored `.env` only (never commit).
- **Migrations/seed:** `pnpm prisma:migrate` locally, `pnpm prisma:deploy` in containers, idempotent `pnpm db:seed`.
- **Usage:** services use Prisma client from `bootstrap/database.ts`; capacity derived from active rows; transactions with sorted `SELECT ... FOR UPDATE` locks; durable scoped `IdempotencyRecord` (`(scope, key)`) for bookings and emergency/IoT alerts; bounded transient retry helper (`src/shared/retry.ts`, max 3 attempts, jittered) for known PostgreSQL conflicts only.
- **Error handling:** `GET /health/ready` checks DB and returns `503 DATABASE_UNAVAILABLE`; never expose raw DB/SQL errors; log structured errors.
- **Security:** env-only secrets; parameterized Prisma queries; migrations reviewed; no public database port required in production (Compose exposes locally for dev convenience).

### 2.3 Backend -> Redis Stack read cache

- **Purpose:** non-authoritative server-side cache-aside for read-only `/api/v1` GET responses (dashboard, trucks, bookings, disruptions, rescue plans, search, audit logs); never used for authoritative capacity/idempotency/rescue decisions.
- **Configuration:** `REDIS_URL` (Compose: `redis://redis:6379`; host local: `redis://localhost:6379`) and `REDIS_CACHE_TTL_SECONDS` (default 60). Redis runs via `redis/redis-stack:latest` with `REDIS_ARGS="--appendonly yes"`, volume `coldchain-redis` at `/data`, and RedisInsight mapped to `REDIS_UI_PORT` (default `8001`).
- **Implementation:** `backend/src/bootstrap/redis.ts` creates the `redis` v6 client and registers a cache provider; `backend/src/shared/cache.ts` handles JSON get/set with TTL, versioned keys (`coldchain:cache:v<version>:http:<originalUrl>`) and version invalidation (`coldchain:cache:version`); `backend/src/app.ts` middleware implements cache HIT/MISS/BYPASS and mutation invalidation.
- **Failure behavior:** if Redis is unreachable or commands time out, operations degrade to cache bypass and PostgreSQL reads; `/health/ready` reports `redis: "up" | "down"` without returning 503 for Redis alone.
- **Dashboard:** RedisInsight (`http://localhost:8001`) is a local developer dashboard for browsing keys/TTLs. It is not an external integration; never expose it publicly.

### 2.4 Backend -> MailHog local booking-confirmation and rescue-dispatch emails

- **Purpose:** send one plain-text confirmation email when `POST /api/v1/bookings` commits a newly created `CONFIRMED` booking, and one plain-text dispatch email when `POST /api/v1/rescue-plans/:rescuePlanId/approve` commits a complete plan as `DISPATCHED`; local development notifications only.
- **Configuration:** `MAIL_ENABLED` (default `false`; Compose sets `true`), `SMTP_HOST` (`localhost` for host-run, `mailhog` in Compose), `SMTP_PORT` (`1025`), `MAIL_FROM` (`no-reply@coldchain.local`), `BOOKING_CONFIRMATION_TO` (`ops@coldchain.local`), `RESCUE_DISPATCH_TO` (`ops@coldchain.local`). The `mailhog` service maps SMTP `1025` (`MAILHOG_SMTP_PORT`) and UI `8025` (`MAILHOG_UI_PORT`) and persists messages in `coldchain-mailhog` (maildir).
- **Implementation:** `backend/src/bootstrap/mail.ts` builds the nodemailer SMTP transport and registers a `MailClient`; `backend/src/shared/mail.ts` wraps delivery and logs/absorbs failures; `backend/src/features/bookings/bookings.mail.ts` formats the booking email; `backend/src/features/rescue/rescue.mail.ts` formats the rescue dispatch email; `createBooking` calls its mailer only when the transaction reports `created: true`; `approvePlan` calls its mailer only after the dispatch transaction commits.
- **Failure behavior:** delivery is best-effort after commit. SMTP errors log a warning and never fail or retry the operation; idempotent replays (`BOOKING` scope completed), rollbacks, `PATCH`, cancel and seed paths send no booking email; rejected, incomplete, failed, concurrent-losing and duplicate approval requests send no rescue dispatch email.
- **Inspection:** open `http://localhost:8025` (MailHog UI) or `GET http://localhost:8025/api/v2/messages`; `tests/unit/mail.test.ts`, `tests/integration/bookingMail.test.ts` and `tests/integration/rescueMail.test.ts` verify formatting, fallback and replay/retry dedup.

### 2.5 Docker Compose service networking

- **Services:** `db` (Postgres 16 healthcheck), `redis` (Redis Stack healthcheck + append-only persistence + RedisInsight), `mailhog` (SMTP 1025/UI 8025 + maildir volume), `backend` (waits for DB + Redis healthy and MailHog started, runs generate/migrate/seed + dev API, exposes `/health/ready` healthcheck), `frontend` (dev target on port 3000, waits for backend healthcheck), `pgadmin` (local PostgreSQL dashboard, default `http://localhost:5050`).
- **Configuration:** root `.env` supports `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `API_PORT`, `WEB_PORT`, `PGADMIN_EMAIL`, `PGADMIN_PASSWORD`, `PGADMIN_PORT`, `REDIS_PORT`, `REDIS_UI_PORT`, `MAILHOG_SMTP_PORT`, `MAILHOG_UI_PORT`; Compose loads `backend/.env` and `frontend/.env` via optional `env_file`.
- **Usage:** `docker compose up --build` from repo root; internal `DATABASE_URL` uses host `db:5432`, `REDIS_URL` uses `redis:6379`, and `SMTP_HOST=mailhog` / `SMTP_PORT=1025`.
- **Monitoring:** container logs via `docker compose logs`; health checks at `/health` and `/health/ready`; Swagger UI at `/api-docs`; pgAdmin at `PGADMIN_PORT` (default 5050); RedisInsight at `REDIS_UI_PORT` (default 8001); MailHog at `MAILHOG_UI_PORT` (default 8025); `X-Cache` headers show cache behavior.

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
PGADMIN_EMAIL=admin@example.com
PGADMIN_PASSWORD=admin
PGADMIN_PORT=5050
REDIS_PORT=6379
REDIS_UI_PORT=8001
MAILHOG_SMTP_PORT=1025
MAILHOG_UI_PORT=8025

# backend/.env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public
CORS_ORIGIN=http://localhost:3000
LOG_LEVEL=info
REDIS_URL=redis://localhost:6379
REDIS_CACHE_TTL_SECONDS=60
MAIL_ENABLED=true
SMTP_HOST=localhost
SMTP_PORT=1025
MAIL_FROM=no-reply@coldchain.local
BOOKING_CONFIRMATION_TO=ops@coldchain.local
RESCUE_DISPATCH_TO=ops@coldchain.local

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
- The database runs locally from the Docker PostgreSQL image (`postgres:16-alpine`) with a named volume (`coldchain-postgres`), Redis runs locally from `redis/redis-stack:latest` with volume `coldchain-redis`, and MailHog runs locally with a `coldchain-mailhog` maildir volume; monitor local disk usage. No paid database service or provider quota exists in this prototype.

## 5. Error Handling, Retries and Fallback

- **Frontend HTTP boundary:** typed errors, loading/error states, retry via user action or query refetch; show conflict/errors in plain language; never fake success.
- **Idempotency:** retries of `POST /api/v1/bookings` and `POST /api/v1/disruptions` are safe through durable `IdempotencyKey` records scoped by operation (`BOOKING` / `EMERGENCY`); same key+same payload replays, different payload returns `409 IDEMPOTENCY_KEY_REUSED`. Concurrent same-key requests serialize on the unique `(scope, key)` row.
- **Caching / queueing boundary:** Redis Stack caches read-only `/api/v1` GET responses (default TTL 60s, versioned cache keys invalidated by incrementing `coldchain:cache:version` on successful mutations, `X-Cache: HIT/MISS/BYPASS`). Redis outage degrades to cache bypass/PostgreSQL. `/api/v1` responses keep `Cache-Control: no-store` so browsers do not hold local copies; TanStack Query is the UI cache. Authoritative capacity/idempotency/rescue state is never cached; no message queue/broker (BullMQ/Kafka) is used.
- **Booking-confirmation email boundary:** `POST /api/v1/bookings` sends one plain-text email through local MailHog only after a newly created `CONFIRMED` booking commits. Delivery is best-effort: SMTP failures are logged as warnings and never fail or retry the booking request; idempotent replays, rollbacks, `PATCH`, cancel and seed paths send no email. No real external email provider is integrated.
- **Rescue-dispatch email boundary:** `POST /api/v1/rescue-plans/:rescuePlanId/execute` sends one plain-text dispatch email through local MailHog only after a complete approved plan transitions to `DISPATCHED` and commits. Delivery is best-effort: SMTP failures are logged as warnings and never fail or retry the execute request; rejected, incomplete, failed, duplicate and concurrent-losing requests send no email.
- **AI integration boundary:** `rescue.triage.ts` exposes a local `TriageAssistant` contract and offline rule-based implementation (`local-heuristic` / `local-triage-v1`). It requires no paid API key, cannot override deterministic eligibility/capacity/scoring/completeness, and can be swapped for another local provider behind the same boundary later.
- **External side effects:** the only external side effects are the best-effort local MailHog booking-confirmation and rescue-dispatch emails. No real external dispatch provider exists; any future external dispatch or third-party email must be idempotent, retried only when safe, and recorded atomically with state in the DB (outbox pattern; not in MVP).
- **Database unavailable:** readiness returns `503 DATABASE_UNAVAILABLE`; request errors map to documented envelope; transactions roll back; bounded retries only for safe transient conflicts.
- **No fallback to in-memory idempotency/capacity** and no fallback to mock data in production UI.

## 6. Security Best Practices

- No authentication in this prototype by explicit assignment scope; do not add auth endpoints.
- Zod validation at the HTTP boundary; reject unknown fields where practical; bounded payload (100kb JSON limit), helmet, explicit CORS allowlist, `x-powered-by` disabled.
- Never trust client-supplied capacity, totals, score, eligibility or allocation; recompute server-side.
- Capacity and idempotency durable in PostgreSQL; scoped `(scope, key)` idempotency; transactions with sorted `FOR UPDATE` locks; bounded transient retries only for safe conflicts; audit append-only without secrets; Redis holds only TTL-based read cache entries invalidated on successful mutations; `/api/v1` responses send `Cache-Control: no-store`.
- Never expose stack traces, SQL, secrets or raw DB errors; one error middleware.
- Keep Next.js public env free of secrets (client-visible); backend secrets stay in server env only.
- Do not log credentials or full sensitive payloads.

## 7. Testing Each Integration

- **Database + Redis + MailHog:**
  - `docker compose up -d db redis mailhog` then `cd backend && pnpm prisma:migrate && pnpm db:seed`.
  - `curl http://localhost:4000/health/ready` -> ready/database up and `redis: "up"` (when Redis is stopped, API still responds with `redis: "down"` and `X-Cache: BYPASS`).
  - Integration tests run against real PostgreSQL: `pnpm test:integration` (configure test `DATABASE_URL` locally, never commit). Cache tests verify `X-Cache` HIT/MISS, mutation version invalidation, error non-caching and Redis-unavailable bypass; booking mail tests use an injected fake mail client for success, failure isolation, replay dedup and concurrency.
  - Check Redis keys with `docker compose exec redis redis-cli KEYS 'coldchain:cache:*'` or RedisInsight at `http://localhost:8001`.
  - Verify booking email by creating a new booking through `POST /api/v1/bookings` and inspecting `http://localhost:8025` (or `GET http://localhost:8025/api/v2/messages`); replaying the same `Idempotency-Key` must not add a message.
- **Frontend -> backend:**
  - Open console, dashboard fetches real `/api/v1/dashboard/overview`; network tab shows requests to `NEXT_PUBLIC_API_URL`; `/api/v1` responses carry `Cache-Control: no-store` and `X-Cache: MISS` then `HIT` on repeat without mutations.
  - Verify booking and emergency create forms send `Idempotency-Key` and rescue plan detail shows the local triage assistant panel; mutate data and confirm the next GET returns `X-Cache: MISS` with fresh data.
  - Run `cd frontend && pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build` and review `frontend/skill-docs/13-review-checklist.md`.
- **Compose networking:**
  - Clean-start test `docker compose down -v` then `docker compose up --build`; verify health/readiness, Swagger at `/api-docs`, pgAdmin at `http://localhost:5050`, RedisInsight at `http://localhost:8001`, MailHog at `http://localhost:8025`, and the console.
- **pgAdmin / RedisInsight / MailHog:**
  - Local inspection only; pgAdmin login uses `PGADMIN_EMAIL`/`PGADMIN_PASSWORD` Compose defaults (`admin@example.com`/`admin`) and server connection `db`, `coldchain`/`coldchain`/`coldchain`; RedisInsight connects to `redis:6379`; MailHog UI/API reads messages from `http://localhost:8025`. Never expose them publicly or treat them as application dependencies.
- **No external integrations to test:** any future integration must add automated tests for success, validation failure, timeout/error and idempotency/credential handling.

## 8. Monitoring and Logging

- Structured Winston logs in backend (`LOG_LEVEL`), request method/URL/status/duration, no secrets.
- Append-only `AuditLog` records business actions; admin query at `GET /api/v1/audit-logs`.
- Health/readiness endpoints for orchestrator/Compose checks; readiness reports PostgreSQL and Redis status.
- RedisInsight at `http://localhost:8001`, pgAdmin at `http://localhost:5050` and MailHog at `http://localhost:8025` support local debugging.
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
8. **Scope check:** authentication, paid LLM APIs, Kafka/message brokers, microservices and real ERP/IoT/GPS remain out of scope unless the assignment requirement is updated. The local MailHog booking-confirmation email is already in scope and must keep its best-effort/no-retry/no-replay-resend semantics; any real external email provider requires approval and documentation updates. Redis is already integrated for read-response caching only; never add authoritative capacity/rescue/idempotency caches. For any future offline AI provider, implement the existing `TriageAssistant` boundary in `rescue.triage.ts` without letting it override deterministic eligibility, capacity, scoring or completeness.

## 10. Troubleshooting Common Integration Issues

| Problem                                                            | Likely cause                                                                                | Solution                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend gets CORS error                                           | Origin missing in `CORS_ORIGIN` or `NEXT_PUBLIC_API_URL` wrong                              | Update backend `CORS_ORIGIN`, set frontend `NEXT_PUBLIC_API_URL`, restart/rebuild                                                                                                                                                                                                                                                              |
| `503 DATABASE_UNAVAILABLE`                                         | DB container not running/healthy, wrong `DATABASE_URL`/host/port, or migrations not applied | Run `docker compose up -d db redis mailhog`; for Compose use injected host `db:5432`, for host-run backend use `localhost:5432`; verify credentials; apply migrations                                                                                                                                                                          |
| Prisma connection works locally but not Compose                    | Using `localhost` inside container                                                          | Let Compose inject `db` host URL; don't override with localhost in container env                                                                                                                                                                                                                                                               |
| `501 NOT_IMPLEMENTED`                                              | Feature module not implemented yet                                                          | All features are implemented; verify route mounting/rebuild; no fake UI success                                                                                                                                                                                                                                                                |
| Redis unavailable / `X-Cache: BYPASS`                              | Redis container stopped or `REDIS_URL` wrong                                                | Run `docker compose up -d redis`; verify `REDIS_URL` (`redis://redis:6379` Compose, `redis://localhost:6379` local); API continues with PostgreSQL reads                                                                                                                                                                                       |
| Stale API GET after mutation                                       | Mutation failed (no invalidation) or cache version not incremented                          | Verify mutation returned 2xx/3xx; inspect `coldchain:cache:version` in RedisInsight (`8001`); errors are never cached and never invalidate                                                                                                                                                                                                     |
| Booking confirmation or rescue dispatch email missing from MailHog | Mail disabled, MailHog/smtp host wrong, or best-effort delivery failed (warning logged)     | Check backend logs for `Mail delivery failed`; ensure `MAIL_ENABLED=true`, Compose `SMTP_HOST=mailhog`/`SMTP_PORT=1025` (host `localhost`), `BOOKING_CONFIRMATION_TO`/`RESCUE_DISPATCH_TO`, and `docker compose up -d mailhog`; replays, rejected/incomplete/failed/duplicate approvals and capacity conflicts intentionally send no new email |
| `409 IDEMPOTENCY_KEY_REUSED`                                       | Same key sent with changed booking payload                                                  | Use a new key for a new logical request; inspect canonical hash/payload                                                                                                                                                                                                                                                                        |
| `409 RESCUE_PLAN_ALREADY_PROCESSED`                                | Another dispatcher decided first or stale version                                           | Refresh plan status/version; show conflict clearly                                                                                                                                                                                                                                                                                             |
| Credential accidentally printed/staged                             | `.env` not ignored or secret pasted into docs/commit                                        | Remove from commit/history as appropriate, rotate credential, keep secret only in ignored env file                                                                                                                                                                                                                                             |
