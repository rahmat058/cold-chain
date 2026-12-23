# ColdChain Pro — ব্যাকএন্ড ওয়ার্কফ্লো (বাংলা)

> এই ডকুমেন্টে ব্যাখ্যা করা হয়েছে ColdChain Pro-এর backend কীভাবে কাজ করে — `docker compose` startup থেকে শুরু করে HTTP অনুরোধ, Zod validation, business service, PostgreSQL transaction ও lock, durable idempotency, rescue planner, Redis read cache, MailHog email, audit log এবং API endpoint পর্যন্ত পুরো পথ। Frontend-এর screen, hook ও UI আচরণ জানতে দেখুন [ফ্রন্টএন্ড ওয়ার্কফ্লো](./workflow-frontend-bn.md)।
>
> **ভাষার নিয়ম:** সব ব্যাখ্যা বাংলায় লেখা হয়েছে। ফ্রেমওয়ার্কের নাম, কোড-ফাইল, endpoint, HTTP header, enum মান, field name, কমান্ড ও SQL-এর আসল ইংরেজি রূপ অপরিবর্তিত রাখা হয়েছে; প্রথম ব্যবহারে বাংলা অর্থ দেওয়া হয়েছে।
>
> **ডায়াগ্রামের নিয়ম:** প্রতিটি ডায়াগ্রাম Mermaid কোড ব্লকে দেওয়া, আর প্রতিটির নিচে বাংলা “ধাপে ধাপে” ব্যাখ্যা আছে।
>
> **একটি গুরুত্বপূর্ণ পার্থক্য:** `pallet` হলো কার্গোর একক বা ট্রাকের স্লট; `palette` নয়। Backend-এর capacity, allocation ও planner—সব জায়গায় `pallet` ব্যবহৃত হয়। UI-র colour palette বা command palette backend-এর ডেটা নয়।

এই ডকুমেন্টের চলমান উদাহরণ হলো seed ডেটার সরলীকৃত রূপ: `TRUCK-001` (ক্যাপাসিটি ১০, তাপমাত্রা জোন `-25..-15°C`, Dhaka → Chattogram) এ `SHIP-SEED-1001`-এর ৮টি প্যালেট বরাদ্দ আছে, ফলে ২টি স্লট খালি। ট্রাকটির `COOLING_FAILURE` হলে সেটি `OUT_OF_SERVICE` হয় এবং `TRUCK-003` (ক্যাপাসিটি ১২, `-25..-15°C`, একই রুট, `AVAILABLE`)-এর জন্য ৮ প্যালেটের রেসকিউ প্রস্তাব তৈরি হয়। Seed-এ এই cooling emergency ও rescue plan আগেই তৈরি অবস্থায় থাকে; live API-তে নতুন emergency তৈরি করলে একই নীতিমালা ও planner চলে।

---

## ১. এক নজরে ব্যাকএন্ডের ভূমিকা

ColdChain Pro-এর backend একটি **Express 5 + TypeScript modular monolith**। এর কাজ হলো business correctness রক্ষা করা:

- Truck, shipment, booking, emergency ও rescue plan-এর সব data PostgreSQL-এ সংরক্ষণ করা।
- Capacity, temperature compatibility, atomic split booking, concurrency lock, durable idempotency, deterministic rescue planning ও একক বিজয়ী approval নিশ্চিত করা।
- প্রতিটি critical মান—`allocatedPallets`, `availablePallets`, candidate eligibility, score, proposed pallets, completeness—server-এ পুনরায় হিসাব করা; client-এর পাঠানো capacity, total, score বা allocation কখনো বিশ্বাস না করা।
- Read-only `/api` GET response-গুলো Redis-এ সাময়িকভাবে cache করা, যাতে দ্রুত পড়া যায়; কিন্তু capacity, idempotency ও rescue decision-এর authoritative state সবসময় PostgreSQL transaction ও lock-এর ভেতরে থাকে।
- নতুন `CONFIRMED` booking ও সফলভাবে `DISPATCHED` হওয়া complete rescue plan-এর জন্য best-effort local MailHog email পাঠানো।
- সব গুরুত্বপূর্ণ কাজের append-only audit entry লেখা এবং client-কে কখনো stack trace, SQL, secret বা raw database error না দেখানো।

এই প্রজেক্টে **authentication, signup, login, JWT, RBAC, microservice, message queue (Kafka/BullMQ), paid LLM API, live GPS/traffic বা real ERP/IoT** নেই। এগুলো assignment-এর স্পষ্ট scope-এর বাইরে। Core logic একটি synchronous, deterministic transactional system; বাইরের একমাত্র side effect হলো local MailHog email।

```mermaid
flowchart LR
  WEB["Frontend — Next.js operations console"] -->|"HTTP JSON — /api"| API["Express 5 API — src/app.ts"]
  API --> MW["Middleware — logging, Swagger, helmet, CORS, JSON 100kb, no-store, cache, mutation invalidation"]
  MW --> RT["Feature router — trucks, bookings, emergencies, rescue, audit, dashboard, search, health"]
  RT --> CT["Controller — ইনপুট নেয় ও Zod validation করে"]
  CT --> SV["Service — business rule, transaction, lock, idempotency, audit"]
  SV --> MD["Model — Prisma data access"]
  MD --> PG[("PostgreSQL 16 — authoritative state")]
  SV --> RC[("Redis Stack — read-only GET response cache")]
  SV --> MH[("MailHog — SMTP 1025 / UI 8025")]
```

**ধাপে ধাপে:**

1. Frontend `/api` path-এ HTTP JSON অনুরোধ পাঠায়।
2. `src/app.ts`-এর middleware অনুরোধটি লগ করে, security/CORS/JSON সীমা ঠিক করে, `/api` response-তে `Cache-Control: no-store` বসায়, GET হলে Redis cache দেখে এবং mutation সফল হলে cache version বাড়ায়।
3. Feature router অনুরোধটি সঠিক controller-এ পাঠায়। Controller পাতলা; শুধু ইনপুট নেয়, Zod validation করে ও service ডাকে।
4. Service-ই আসল মালিক: business invariant যাচাই, PostgreSQL transaction, `SELECT ... FOR UPDATE` lock, capacity হিসাব, idempotency, planner, audit ও commit-পরবর্তী email।
5. Model শুধু Prisma query করে; PostgreSQL database-ই সব authoritative সত্যের জায়গা।
6. Redis শুধু read-only GET response সাময়িকভাবে রাখে; MailHog-এ শুধু নির্দিষ্ট সফল অবস্থার পর plain-text email যায়। response standard envelope-এ ফেরত আসে।

---

## ২. টেক স্ট্যাক ও প্রতিটি অংশের ভূমিকা

| প্রযুক্তি / টার্ম                  | বাংলা ব্যাখ্যা                                                                                                    | এই প্রজেক্টে কোথায়                                                                   |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Node.js ≥ 20**               | ব্রাউজারের বাইরে TypeScript/JavaScript চালানোর runtime; Docker-এ `node:22-alpine` ব্যবহৃত।                         | `backend/Dockerfile`, `package.json` engines                                       |
| **Express 5**                  | Node.js-এর HTTP web framework; route, middleware ও error handling দেয়।                                          | `src/app.ts`, `features/*/*.router.ts`                                             |
| **TypeScript (strict)**        | static type দিয়ে ভুল আটকায়; `any` নিষিদ্ধ, `unknown` সীমান্তে narrow করা হয়।                                       | সব `.ts` ফাইল ও test                                                               |
| **ESM (`"type": "module"`)**   | আধুনিক JavaScript module format; import-এ `.js` suffix সহ ব্যবহৃত।                                                 | `package.json`, `tsconfig.json`, source                                            |
| **Zod**                        | Runtime schema validation; HTTP boundary-তে ইনপুট যাচাই করে ও unknown field বাতিল করে।                           | `*.validation.ts`, `bootstrap/env.ts`                                              |
| **Prisma 6**                   | Type-safe ORM; schema থেকে client তৈরি করে, query ও transaction চালায়।                                          | `prisma/schema.prisma`, `*.model.ts`                                               |
| **PostgreSQL 16**              | Relational database; row-level lock, constraint, partial unique index ও true ACID transaction দেয়।              | `db` container; সব authoritative data                                              |
| **Redis Stack (`redis` v6)**   | মেমোরি-ভিত্তিক key-value store; এখানে শুধু read-only GET response cache হিসেবে ব্যবহৃত। RedisInsight cache দেখার UI। | `redis` container; `src/shared/cache.ts`, `bootstrap/redis.ts`                     |
| **Nodemailer + MailHog SMTP**  | Nodemailer SMTP client; MailHog local mail server যেখানে email আটকে রেখে UI-তে দেখা যায়।                        | `src/bootstrap/mail.ts`, `bookings.mail.ts`, `rescue.mail.ts`, `mailhog` container |
| **Winston**                    | Structured logging library; console ও ফাইলে log লেখে।                                                           | `src/bootstrap/logger.ts`                                                          |
| **tsup**                       | TypeScript server ও seed-কে দ্রুত bundle করে `dist/` বানায়।                                                       | `pnpm build`, production `dist/server.js`                                          |
| **Vitest + Supertest**         | Unit/integration test runner ও HTTP-level API test করার tool।                                                   | `tests/unit`, `tests/integration`                                                  |
| **Swagger UI + OpenAPI 3.0.3** | Interactive API documentation ও মেশিন-পঠনযোগ্য contract।                                                         | `src/docs/`, `/api-docs`, `/api-docs.json`                                         |
| **Helmet + CORS + dotenv**     | Security header, browser origin allowlist ও `.env` লোড করার middleware/utility।                                 | `src/app.ts`, `bootstrap/env.ts`                                                   |
| **Docker Compose + pnpm**      | Multi-container startup ও dependency/script management।                                                         | root `docker-compose.yml`, `backend/Dockerfile`                                    |

---

## ৩. স্টার্টআপ, ডিপ্লয়মেন্ট ও কনফিগারেশন

### ৩.১ একক কমান্ডে পুরো সিস্টেম

Repository root থেকে একমাত্র কমান্ড:

```bash
docker compose up --build
```

`docker-compose.yml` ছয়টি service চালায়:

| Service    | Image / build              | Port (host ডিফল্ট)                                                      | কাজ ও স্বাস্থ্য                                                        | নির্ভরতা / volume                                                                      |
| ---------- | -------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `db`       | `postgres:16-alpine`       | `POSTGRES_PORT` → 5432 (`5432`)                                        | PostgreSQL 16; `pg_isready` healthcheck                             | named volume `coldchain-postgres`                                                     |
| `redis`    | `redis/redis-stack:latest` | `REDIS_PORT` → 6379 (`6379`), `REDIS_UI_PORT` → 8001 (`8001`)          | Read cache + RedisInsight UI; AOF চালু; `redis-cli ping` healthcheck | named volume `coldchain-redis`                                                        |
| `mailhog`  | `mailhog/mailhog:latest`   | `MAILHOG_SMTP_PORT` → 1025 (`1025`), `MAILHOG_UI_PORT` → 8025 (`8025`) | Local SMTP server ও web UI; maildir volume                          | named volume `coldchain-mailhog`                                                      |
| `backend`  | `./backend`, target `dev`  | `API_PORT` → 4000 (`4000`)                                             | Express API; `/health/ready` ফেচ করে নিজের healthcheck              | `depends_on`: db healthy, redis healthy, mailhog started; bind mount `./backend:/app` |
| `frontend` | `./frontend`, target `dev` | `WEB_PORT` → 3000 (`3000`)                                             | Next.js console; `NEXT_PUBLIC_API_URL` build arg                    | `depends_on`: backend healthy; bind mount `./frontend:/app`                           |
| `pgadmin`  | `dpage/pgadmin4:latest`    | `PGADMIN_PORT` → 80 (`5050`)                                           | PostgreSQL দেখার web UI                                             | `depends_on`: db healthy; named volume `coldchain-pgadmin`                            |

Backend Compose-এ network-এর ভেতরের ঠিকানা ব্যবহার করে: `DATABASE_URL` → `db:5432`, `REDIS_URL` → `redis:6379`, `SMTP_HOST` → `mailhog`, `SMTP_PORT` → `1025`, `MAIL_ENABLED` → `true`, `CORS_ORIGIN` → `http://localhost:${WEB_PORT:-3000}`। Host-এর ব্রাউজার API পায় `http://localhost:4000/api`-তে।

**Backend container-এর dev startup:** `backend/Dockerfile`-এর `dev` stage-এর command হলো:

```sh
pnpm prisma:generate && pnpm prisma:deploy && pnpm db:seed && pnpm dev
```

অর্থাৎ Prisma client তৈরি → migration apply → idempotent seed → `tsx watch src/server.ts`। **Production stage**-এ `docker-entrypoint.sh` চালায় `npx prisma migrate deploy` → `node dist/seed.js` → `exec node dist/server.js`; frontend production stage Next.js standalone `server.js` চালায়।

### ৩.২ Backend bootstrap ও shutdown

`src/server.ts`-এর ক্রম:

1. `bootstrap()` কল হয়। টপ-লেভেলে `env.ts` import হওয়ার সময়ই env Zod দিয়ে যাচাই হয়; ভুল হলে process exit করে (fail fast)। `NODE_ENV === "test"` হলে `.env.test`, নাহলে `.env` লোড হয়।
2. `registerProcessHandlers()` `uncaughtException` ও `unhandledRejection` ধরে log করে এবং process exit করে।
3. `connectDatabase()` Prisma `$connect()` করে; PostgreSQL-এ সংযোগ না হলে startup ব্যর্থ হয়।
4. `connectRedis()` Redis client তৈরি করে, সর্বোচ্চ ২ সেকেন্ড ready হওয়ার অপেক্ষা করে; না হলে warning লগ করে **startup চালু রাখে** এবং cache bypass সক্রিয় থাকে। Redis `ready` হলে cache version বাড়িয়ে পুরোনো cache অবৈধ করে।
5. `configureMailer()` `MAIL_ENABLED` true হলে Nodemailer SMTP transport তৈরি করে (connection/greeting/socket timeout ২–৩ সেকেন্ড); false হলে mail client `null` থাকে ও email skip হয়।
6. `buildApp()` Express app বানায়; তারপর `app.listen(env.port, '0.0.0.0')` চলে।
7. `SIGINT`/`SIGTERM` এলে server বন্ধ করে, Prisma ও Redis disconnect করার চেষ্টা করে, তারপর exit করে।

```mermaid
flowchart TD
  CMD["docker compose up --build"] --> D0["db — PostgreSQL 16 + pg_isready"]
  CMD --> R0["redis — Redis Stack + redis-cli ping"]
  CMD --> M0["mailhog — SMTP 1025 / UI 8025"]
  D0 -->|"healthy"| B0["backend container start — dev"]
  R0 -->|"healthy"| B0
  M0 -->|"started"| B0
  B0 --> GEN["pnpm prisma:generate"]
  GEN --> MIG["pnpm prisma:deploy — SQL migration apply"]
  MIG --> SEED["pnpm db:seed — deterministic idempotent seed"]
  SEED --> DEV["pnpm dev — tsx watch src/server.ts"]
  DEV --> BOOT["bootstrap — env Zod → DB connect → Redis optional → mailer"]
  BOOT --> APP["buildApp — middleware, cache, routers, error handling"]
  APP --> READY["/health/ready সফল"]
  READY -->|"service_healthy"| FE["frontend container start"]
  FE --> WEB["http://localhost:3000"]
```

**ধাপে ধাপে:**

1. Compose প্রথমে `db`, `redis`, `mailhog` চালু করে। `db` ও `redis`-এর healthcheck পাস করার পর এবং `mailhog` চালু হওয়ার পর backend container শুরু হয়।
2. Backend dev command Prisma client তৈরি করে, migration apply করে, seed ডেটা বসায় ও development server চালু করে।
3. `server.ts` bootstrap-এ env যাচাই, PostgreSQL সংযোগ, Redis-এর ঐচ্ছিক সংযোগ ও mailer configuration হয়।
4. `buildApp` middleware ও route বসায়। `/health/ready` PostgreSQL ও Redis অবস্থা জানায়; Compose এই endpoint দিয়ে backend স্বাস্থ্যকর কি না দেখে।
5. Frontend `depends_on: backend: service_healthy` অনুযায়ী শেষে চালু হয়; evaluator `http://localhost:3000`-এ console খোলে।

### ৩.৩ Environment variable

`backend/src/bootstrap/env.ts`-এ Zod schema দিয়ে যাচাই হওয়া env এবং Compose/`.env.example`-এর ডিফল্ট:

| Variable                  | বাংলা ব্যাখ্যা                                                                | ডিফল্ট / Compose                                                           |
| ------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `NODE_ENV`                | runtime mode: `development`, `production` বা `test`।                        | `development`                                                             |
| `PORT`                    | API listen করার port।                                                       | `4000`                                                                    |
| `DATABASE_URL`            | PostgreSQL connection URL; host-run ডিফল্ট localhost, Compose-এ `db:5432`।   | `postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public` |
| `CORS_ORIGIN`             | কমা দিয়ে আলাদা করা অনুমোদিত browser origin; `helmet`-এর সঙ্গে CORS allowlist। | `http://localhost:3000`                                                   |
| `LOG_LEVEL`               | Winston log স্তর: `error`, `warn`, `info`, `http` বা `debug`।                | `info`                                                                    |
| `REDIS_URL`               | Redis Stack URL; host `localhost:6379`, Compose `redis://redis:6379`।       | `redis://localhost:6379`                                                  |
| `REDIS_CACHE_TTL_SECONDS` | Read cache entry কত সেকেন্ড বেঁচে থাকবে (1–3600)।                             | `60`                                                                      |
| `MAIL_ENABLED`            | email পাঠানোর switch; false হলে mail client থাকে না।                        | কোড ডিফল্ট `false`; `.env.example` ও Compose `true`                        |
| `SMTP_HOST`               | MailHog/Nodemailer host; host-run `localhost`, Compose `mailhog`।           | `localhost`                                                               |
| `SMTP_PORT`               | SMTP port।                                                                  | `1025`                                                                    |
| `MAIL_FROM`               | email sender address।                                                       | `no-reply@coldchain.local`                                                |
| `BOOKING_CONFIRMATION_TO` | নতুন confirmed booking-এর confirmation email recipient।                      | `ops@coldchain.local`                                                     |
| `RESCUE_DISPATCH_TO`      | dispatched rescue plan-এর dispatch email recipient।                         | `ops@coldchain.local`                                                     |

আসল `.env` কখনো commit করা হয় না; শুধু নিরাপদ placeholder সহ `.env.example` থাকে। Root Compose `.env` পোর্ট, database credential ও pgAdmin credential override করতে পারে। Backend `env.ts` যাচাইয়ে ব্যর্থ হলে fail fast করে, তাই ভুল connection string বা ভুল email নিয়ে অ্যাপ অর্ধেক চালু হয় না।

---

## ৪. মডিউল গঠন, অনুরোধের পথ ও API নিয়ম

### ৪.১ ফোল্ডার ও মডিউলের দায়িত্ব

```text
backend/
├── prisma/
│   ├── schema.prisma           Truck, TruckTemperatureZone, Shipment, Booking,
│   │                           BookingAllocation, Emergency, RescuePlan, RescueAllocation,
│   │                           IdempotencyRecord, AuditLog ও সব enum
│   └── migrations/             0001_init, 0002_emergency_affected_shipments, 0003_idempotency_scope
├── src/
│   ├── server.ts               bootstrap → listen → graceful shutdown
│   ├── app.ts                  Express app, middleware, Swagger, router mount, error handler
│   ├── bootstrap/              env, logger, database, redis, mail, shutdown, index
│   ├── docs/                   OpenAPI contract ও Swagger UI/JSON mount
│   ├── shared/                 cross-cutting helper (নিচের তালিকা)
│   ├── features/               feature-by-feature business module
│   ├── seed/seed.ts            deterministic, idempotent demo data
├── tests/unit/                 DB ছাড়া unit test
├── tests/integration/          real PostgreSQL ও Redis integration/stress test
├── skill-docs/                 backend conventions, templates ও checklist
├── Dockerfile, docker-entrypoint.sh
```

`src/shared/`-এর প্রধান helper:

| ফাইল                                        | কাজ                                                                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `error.ts`                                  | `AppError`, `appError`, status-code map, একক `errorHandler`, `notFoundHandler`                                      |
| `http.ts`                                   | success envelope `{ data, meta? }` পাঠানোর `sendSuccess`                                                            |
| `async.ts`                                  | async Express handler-এর error পরের middleware-এ পাঠানোর `asyncHandler`                                             |
| `cache.ts`                                  | Redis cache helper: version, key, JSON get/set, invalidation, ping, timeout fallback                                |
| `mail.ts`                                   | best-effort mail seam; failure log করে, throw/retry করে না                                                          |
| `locks.ts`                                  | sorted ID order-এ `SELECT ... FOR UPDATE` row lock helper (`lockTruckRows`, `lockEmergencyRows`, `lockBookingRows`) |
| `capacity.ts`                               | active booking allocation ও active rescue allocation যোগ করে `allocatedPallets` হিসাব                               |
| `idempotency.ts`                            | object key sort ও normalize করে canonical JSON এবং SHA-256 `requestHash`                                            |
| `idempotencyStore.ts`                       | scoped `(scope, key)` durable `claimIdempotencyRecord` + `completeIdempotencyRecord`                                |
| `retry.ts`                                  | শুধু known transient PostgreSQL conflict-এ bounded `withTransactionRetry`                                             |
| `temperature.ts`                            | `zonesCoverRange` — এক বা একাধিক temperature zone পুরো required range ঢাকে কি না                                     |
| `routing.ts`                                | route fit score ও deterministic pallet allocation helper                                                            |
| `pagination.ts`, `request.ts`, `numbers.ts` | bounded page/limit, header/query নেওয়া ও Decimal→number রূপান্তর                                                      |

### ৪.২ Feature module-এর একই ফাইল ধরন

প্রতিটি feature `src/features/<feature>/`-এ থাকে এবং সাধারণত একই ধরন অনুসরণ করে:

| ফাইল                                           | দায়িত্ব                                                        | নিয়ম                                        |
| ---------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------- |
| `<feature>.router.ts`                          | কোন method ও path কোন controller-এ যাবে                       | শুধু route wiring                             |
| `<feature>.controller.ts`                      | HTTP ইনপুট নেওয়া, Zod call, service call, envelope পাঠানো      | পাতলা থাকবে; business logic নয়              |
| `<feature>.validation.ts`                      | Zod schema; unknown field বাতিল                               | HTTP boundary-র যাচাই                       |
| `<feature>.service.ts`                         | business rule, transaction, lock, idempotency, planner, audit | সব invariant-এর মালিক                       |
| `<feature>.model.ts`                           | Prisma query ও data access                                    | পুনঃব্যবহারযোগ্য query; অতিরিক্ত abstraction নয় |
| `<feature>.types.ts`                           | module-এর TypeScript type                                     | service/controller/model দ্বারা শেয়ার        |
| `<feature>.mail.ts`                            | plain-text email Body বানানো ও পাঠানো                         | শুধু booking ও rescue-তে                      |
| `<feature>.planner.ts` / `<feature>.triage.ts` | deterministic rescue planning ও স্থানীয় advisory assistant     | শুধু rescue feature                           |

বর্তমান feature module: `health`, `trucks`, `bookings`, `emergencies`, `rescue`, `audit`, `dashboard`, `search`। `rescue`-এর ভেতরে planner, triage ও mail আছে; `bookings`-এরও `bookings.mail.ts` আছে।

### ৪.৩ Express middleware ও অনুরোধের পথ

`src/app.ts`-এ middleware-এর বাস্তব ক্রম গুরুত্বপূর্ণ:

1. `x-powered-by` disable; প্রতিটি request-এ duration মাপা ও `finish` হলে `METHOD originalUrl statusCode durationms` হিসেবে `logger.http` লেখা।
2. Swagger UI/JSON **Helmet-এর আগে** mount করা হয়, যাতে docs-এর inline style/asset default CSP-তে আটক না যায়।
3. `helmet()` security headers, `cors({ origin: env.corsOrigins, exposedHeaders: ['X-Cache'] })`, `express.json({ limit: '100kb' })`।
4. `/api` বা `/api/...` path-এ `Cache-Control: no-store` header।
5. **Mutation invalidation wrapper:** `/api/` path-এ `GET/HEAD/OPTIONS` নয় এমন অনুরোধের `res.json` মুড়ে দেওয়া হয়। Response status ২xx/৩xx হলে cache version বাড়ানো (`invalidateCache()`) শেষ হওয়ার পরেই আসল JSON পাঠানো হয়; error status হলে cache invalidate হয় না। ফলে সফল mutation-এর পর পুরোনো version-এর সব GET cache key অপ্রাসঙ্গিক হয়ে যায়।
6. **GET cache middleware:** `/api/` path-এ GET (কিন্তু `/api/health` নয়) হলে Redis থেকে বর্তমান version পড়ে; Redis না থাকলে `X-Cache: BYPASS` দিয়ে PostgreSQL-এ যেতে দেয়। version থাকলে key `coldchain:cache:v<version>:http:<originalUrl>` বানায়; পাওয়া গেলে `X-Cache: HIT` ও `200` response দেয়; না পেলে `X-Cache: MISS` দেয় এবং response ২০০ হলে JSON body cache করে (TTL সহ)। Error response কখনো cache হয় না।
7. Router mount: `/health`, `/api/health` (health router), এবং `/api`-এর নিচে `/trucks`, `/bookings`, `/emergencies`, `/audit-logs`, `/dashboard`, `/search`, root-এ rescue router।
8. শেষে `notFoundHandler` (404) ও `errorHandler`।

```mermaid
flowchart TD
  C["Client — HTTP request"] --> LOG["Request-duration logging"]
  LOG --> SW["/api-docs Swagger mount — Helmet-এর আগে"]
  SW --> SEC["helmet + CORS (X-Cache exposed) + JSON limit 100kb"]
  SEC --> NS["/api path → Cache-Control: no-store"]
  NS --> M{"GET/HEAD/OPTIONS নয় এবং /api?"}
  M -->|"হ্যাঁ"| INV["সফল 2xx/3xx response-তে cache version increment-এর wrapper"]
  M -->|"না"| G{"GET /api এবং /api/health নয়?"}
  INV --> ROUTE["Feature router"]
  G -->|"না"| ROUTE
  G -->|"হ্যাঁ"| CM["Redis cache middleware — version ও key"]
  CM -->|"Redis নেই"| BY["X-Cache: BYPASS"]
  CM -->|"key আছে"| HIT["X-Cache: HIT → 200 JSON"]
  CM -->|"key নেই"| MISS["X-Cache: MISS → 200 হলে cache সংরক্ষণ"]
  BY --> ROUTE
  MISS --> ROUTE
  ROUTE --> CT["Controller — Zod validation"]
  CT --> SV["Service — rule, transaction, lock, audit"]
  SV --> MD["Model → Prisma → PostgreSQL"]
  SV --> OK["Success envelope { data, meta? }"]
  MD --> OK
  OK --> C
  CT --> ER["AppError / Zod / unexpected → error middleware"]
  SV --> ER
  ER --> C
```

**ধাপে ধাপে:**

1. অনুরোধ প্রথমে লগিং ও security সীমা পার করে। Body ১০০ কিলোবাইটের বেশি হলে বা malformed JSON হলে error middleware `400 VALIDATION_ERROR` দেয়; raw stack leak হয় না।
2. Read (`GET /api/...` health ছাড়া) হলে cache middleware version দিয়ে key বানায়। Redis প্রস্তুত না থাকলে বা timeout/error হলে `BYPASS`; key পাওয়া গেলে `HIT`; না পেলে `MISS`; PostgreSQL থেকে response তৈরি হয় এবং status ২০০ হলে cache-এ লেখা হয়।
3. Write (`POST/PATCH/DELETE` ইত্যাদি) হলে সফল response-এর আগেই cache version বাড়ে। ফলে সব পুরোনো version-এর GET cache আর ব্যবহার হয় না; TTL শেষে সেগুলো এমনিতেই মুছে যায়। Errors cache হয় না এবং cache invalidate করে না।
4. Feature router → controller → service → model পথে অনুরোধ এগোয়। Controller নিজে কোনো capacity/eligibility হিসাব করে না; সব service-এ।
5. সফল হলে `{ data }` বা `{ data, meta }`; `AppError`/`ZodError` হলে `{ error: { code, message, details } }`; অপ্রত্যাশিত error হলে log করে `500 INTERNAL_ERROR` দেয়, কখনো SQL/stack/secret নয়।
6. `X-Cache` response header ব্রাউজার দেখতে পারে কারণ CORS-এ `exposedHeaders: ['X-Cache']`; তবে business logic কখনো `X-Cache`-এর ওপর নির্ভর করে না।

### ৪.৪ API convention, validation ও error

**Base ও format:**

- Base path `/api`; health root `/health`-এও পাওয়া যায়।
- Content-Type `application/json`; তারিখ ISO 8601 UTC; তাপমাত্রা Celsius; ID UUID; pallet সংখ্যা positive integer।
- Authentication নেই; UI-কে security boundary ধরা হয় না।
- API contract ও Swagger UI: `GET /api-docs`, `GET /api-docs.json`।

**Success envelope:** `{ "data": ... }`; paginated response-এ অতিরিক্ত `"meta": { "page": ..., "limit": ..., "total": ... }`।

**Error envelope:** `{ "error": { "code": "...", "message": "...", "details": ... } }`।

| Error code                        | HTTP | বাংলা অর্থ / কখন হয়                                                                      |
| --------------------------------- | ---: | --------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`                |  400 | অনুরোধের গঠন/মান ভুল, invalid JSON, unknown field বা ভুল UUID                              |
| `IDEMPOTENCY_KEY_REQUIRED`        |  400 | বাধ্যতামূলক `Idempotency-Key` header নেই                                                  |
| `NOT_FOUND`                       |  404 | Resource বা route নেই                                                                   |
| `IDEMPOTENCY_KEY_REUSED`          |  409 | একই key আগে ভিন্ন payload-এ ব্যবহৃত হয়েছে                                                  |
| `INSUFFICIENT_CAPACITY`           |  409 | সম্পূর্ণ প্যালেট বরাদ্দের মতো compatible capacity নেই                                        |
| `CAPACITY_CHANGED_RETRY`          |  409 | আগের একই-key অনুরোধ অসম্পূর্ণ ছিল; retry করা নিরাপদ                                         |
| `SHIPMENT_ALREADY_BOOKED`         |  409 | Shipment-এর already active booking আছে বা reference সংঘর্ষ                               |
| `BOOKING_NOT_EDITABLE`            |  409 | শুধু `CONFIRMED`/`DISRUPTED` booking edit করা যায়                                         |
| `RESCUE_PLAN_ALREADY_PROCESSED`   |  409 | Plan pending নেই/version মেলে না বা emergency status plan generation নিষেধ করে          |
| `RESCUE_CAPACITY_CHANGED`         |  409 | Planning-এর পর candidate-এর status/temperature/capacity বা source allocation বদলে গেছে  |
| `TRUCK_NOT_ELIGIBLE`              |  422 | Truck business rule ভেঙেছে (যেমন capacity allocated-এর নিচে) বা incomplete plan approve |
| `NO_TEMPERATURE_COMPATIBLE_TRUCK` |  422 | Shipment-এর required temperature range ঢাকার মতো truck নেই                              |
| `INTERNAL_ERROR`                  |  500 | অপ্রত্যাশিত server error                                                                  |
| `DATABASE_UNAVAILABLE`            |  503 | PostgreSQL readiness ব্যর্থ                                                               |
| `NOT_IMPLEMENTED`                 |  501 | Scaffold-only placeholder; বর্তমান implemented API-তে ব্যবহার হয় না                       |

**ইনপুট যাচাই ও পাহারা:**

- প্রতিটি HTTP ইনপুট Zod দিয়ে যাচাই; যেখানে সম্ভব unknown field বাতিল; UUID param, positive integer pallet, finite temperature ও `min <= max`, supported enum, non-empty ও length-limited string (যেমন `Idempotency-Key` সর্বোচ্চ ২০০ অক্ষর)।
- Pagination bounded: `page` ≥ 1, ডিফল্ট limit 20, সর্বোচ্চ 100।
- Capacity, totals, score, eligibility, allocation, idempotency response—কোনো client-supplied মান বিশ্বাস করা হয় না; সব server-এ পুনরায় হিসাব হয়।
- একটি `errorHandler` সব error ধরে; `AppError`, `ZodError`, malformed JSON আলাদা করে map হয়; অপ্রত্যাশিত error log হয় কিন্তু client শুধু সাধারণ `INTERNAL_ERROR` পায়।
- Swagger-এর বাইরে OpenAPI contract `backend/src/docs/`-এ রক্ষিত; নতুন route/contract বদলালে docs ও API test আপডেট করার নিয়ম।

---

## ৫. তথ্য মডেল ও ডাটাবেস

Database PostgreSQL 16; ORM Prisma 6। সব ID UUID, timestamp `timestamptz(6)`, তাপমাত্রা `Decimal(5,2)` Celsius-এ, latitude/longitude `Decimal(9,6)`, capacity/pallet সংখ্যা `Int`। JSON snapshot/explanation/metadata PostgreSQL `JSONB`-তে থাকে। Prisma `Decimal` service সীমান্তে validated number-এ রূপান্তর করা হয়, যাতে temperature/Eligibility তুলনা নিরাপদ হয়।

### ৫.১ ER ডায়াগ্রাম

```mermaid
erDiagram
  TRUCK ||--o{ TRUCK_TEMPERATURE_ZONE : "তাপমাত্রা জোন"
  TRUCK ||--o{ BOOKING_ALLOCATION : "বুকিং স্লট"
  TRUCK ||--o{ RESCUE_ALLOCATION : "রেসকিউ স্লট"
  TRUCK ||--o{ EMERGENCY : "ঘটনার ট্রাক"
  SHIPMENT ||--o{ BOOKING : "বুকিং"
  SHIPMENT ||--o{ RESCUE_ALLOCATION : "কার্গো"
  BOOKING ||--|{ BOOKING_ALLOCATION : "বণ্টন"
  EMERGENCY ||--o{ RESCUE_PLAN : "প্রস্তাব"
  RESCUE_PLAN ||--o{ RESCUE_ALLOCATION : "প্রস্তাবিত স্লট"
  BOOKING_ALLOCATION |o--o{ RESCUE_ALLOCATION : "sourceAllocationId — ঐচ্ছিক"

  TRUCK {
    uuid id PK
    string truckNumber UK
    string status
    int totalCapacity
    string origin
    string destination
    decimal latitude
    decimal longitude
  }

  TRUCK_TEMPERATURE_ZONE {
    uuid id PK
    uuid truckId FK
    decimal minTemp
    decimal maxTemp
  }

  SHIPMENT {
    uuid id PK
    string reference UK
    int palletCount
    decimal requiredMinTemp
    decimal requiredMaxTemp
    string origin
    string destination
    string urgency
    string status
  }

  BOOKING {
    uuid id PK
    uuid shipmentId FK
    string status
  }

  BOOKING_ALLOCATION {
    uuid id PK
    uuid bookingId FK
    uuid truckId FK
    int palletCount
    string status
  }

  EMERGENCY {
    uuid id PK
    uuid truckId FK
    string type
    string severity
    string status
    json affectedShipments
  }

  RESCUE_PLAN {
    uuid id PK
    uuid emergencyId FK
    string status
    int version
    string plannerVersion
    json explanation
  }

  RESCUE_ALLOCATION {
    uuid id PK
    uuid rescuePlanId FK
    uuid truckId FK
    uuid shipmentId FK
    uuid sourceAllocationId FK
    int palletCount
    string status
  }

  IDEMPOTENCY_RECORD {
    uuid id PK
    string scope
    string key
    string requestHash
    string status
    json response
  }

  AUDIT_LOG {
    uuid id PK
    string actor
    string action
    string entityType
    string entityId
    json metadata
  }
```

**ধাপে ধাপে:**

1. `TRUCK` একাধিক `TRUCK_TEMPERATURE_ZONE`, একাধিক `BOOKING_ALLOCATION`, `RESCUE_ALLOCATION` ও `EMERGENCY` রাখে।
2. `SHIPMENT`-এর জীবদ্দশায় একাধিক `BOOKING` থাকতে পারে, তবে prototype-এ একই shipment-এর জন্য একটির বেশি active (`CONFIRMED`/`DISRUPTED`) booking অনুমোদিত হয় না — partial unique index দিয়ে রক্ষিত।
3. একটি `BOOKING` এক বা একাধিক `BOOKING_ALLOCATION`-এ ভাগ হতে পারে, প্রতিটি নির্দিষ্ট ট্রাকে কত প্যালেট ধরে।
4. `EMERGENCY` এক ট্রাককে নির্দেশ করে এবং তার এক বা একাধিক `RESCUE_PLAN` থাকতে পারে; প্রতিটি plan-এ এক বা একাধিক `RESCUE_ALLOCATION` প্রস্তাব থাকে।
5. `RESCUE_ALLOCATION.sourceAllocationId` ঐচ্ছিকভাবে নির্দিষ্ট `BOOKING_ALLOCATION`-কে দেখায় যার pallet উৎস হিসেবে সরানো হচ্ছে; approval-র সময় এই link ছাড়া অনুমোদন করা যায় না।
6. `IDEMPOTENCY_RECORD` ও `AUDIT_LOG` অন্য কোনো টেবিলের relational FK নয়; এগুলো আলাদা durable/logical রেকর্ড। `AuditLog`-এর `entityType` + `entityId` polymorphic reference, আর `IdempotencyRecord`-এর পরিচয় `(scope, key)` unique।

### ৫.২ টেবিল ও সম্পর্কের সংক্ষিপ্ত পরিচয়

| Model                  | কী রাখে                                                                                                         | মূল সম্পর্ক ও নিয়ম                                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `Truck`                | `truckNumber`, `status`, `totalCapacity`, route/location, timestamps                                            | একাধিক temperature zone/allocation/emergency-এর parent রেকর্ড; `truckNumber` unique; capacity > 0; latitude/longitude সীমা CHECK-এ |
| `TruckTemperatureZone` | `minTemp`, `maxTemp`                                                                                            | Truck-এর একাধিক zone; `min <= max`; Truck delete হলে cascade                                                                      |
| `Shipment`             | unique `reference`, `palletCount`, required temp, origin/destination, urgency, status, deliveryBy               | booking ও rescue allocation-এর কার্গো; palletCount > 0; temp range CHECK                                                           |
| `Booking`              | `shipmentId`, status                                                                                            | Shipment-এর booking; active booking-এর partial unique index                                                                       |
| `BookingAllocation`    | `bookingId`, `truckId`, palletCount, status, createdAt, releasedAt                                              | Booking-এর এক বা একাধিক বণ্টন; `ACTIVE` allocation capacity খায়; cancel-এ `RELEASED`; rescue-এ `TRANSFERRED` বা আংশিক decrement    |
| `Emergency`            | `truckId`, type, severity, status, description, observedTemp, `affectedShipments` JSON snapshot                 | এক ট্রাকের ঘটনা; rescue plan-এর parent রেকর্ড; snapshot list/detail-এ পুনরায় ব্যবহৃত                                                   |
| `RescuePlan`           | `emergencyId`, status, `version`, `plannerVersion`, `score`, `explanation` JSON, `approvedBy`, `decisionReason` | এক emergency-র একাধিক প্রস্তাব সম্ভব; একটির বেশি `APPROVED`/`DISPATCHED` plan না থাকার partial unique index                          |
| `RescueAllocation`     | `rescuePlanId`, `truckId`, `shipmentId`, palletCount, status, `sourceAllocationId`                              | Plan-এর প্রস্তাবিত/পাঠানো pallet; উৎস booking allocation-এর সঙ্গে যুক্ত; plan delete হলে cascade                                       |
| `IdempotencyRecord`    | `scope`, `key`, `requestHash`, `status`, `response` JSON                                                        | `scope` `BOOKING`/`EMERGENCY`, `(scope,key)` unique; একই লজিক্যাল অনুরোধের ফল                                                       |
| `AuditLog`             | `actor`, `action`, `entityType`, `entityId`, `metadata` JSON, createdAt                                         | Append-only; কোনো delete cascade-এ মুছে যায় না; secret/অপ্রয়োজনীয় personal data নয়                                                  |

### ৫.৩ Enum ও বর্তমান কোডে তাদের ব্যবহার

| Enum                     | মান                                                                                                                  | বাংলা অর্থ ও বাস্তব ব্যবহার                                                                                                                                                                                                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TruckStatus`            | `AVAILABLE`, `IN_TRANSIT`, `OUT_OF_SERVICE`, `MAINTENANCE`                                                           | নতুন বুকিং ও rescue candidate-এর জন্য শুধু `AVAILABLE` যোগ্য। Cooling failure -> `OUT_OF_SERVICE`; temperature breach -> `MAINTENANCE`। `PATCH /api/trucks/:truckId`-এ সমর্থিত status বদলানো যায় ও audit হয়।                                                                                                                        |
| `ShipmentStatus`         | `DRAFT`, `BOOKED`, `DISRUPTED`, `COMPLETED`, `CANCELLED`                                                             | Seed-এ অবুকড shipment `DRAFT`; সফল booking-এ `BOOKED`; booking cancel-এ `CANCELLED`। `DISRUPTED`/`COMPLETED` enum-এ আছে এবং active booking/booking edit নীতিতে ব্যবহৃত, তবে বর্তমান service-এর সব transition আলাদা endpoint নেই।                                                                                                 |
| `BookingStatus`          | `CONFIRMED`, `CANCELLED`, `DISRUPTED`, `COMPLETED`                                                                   | নতুন booking `CONFIRMED`; cancel-এ `CANCELLED`; edit শুধু `CONFIRMED`/`DISRUPTED`-এ; capacity হিসাবে `CONFIRMED`/`DISRUPTED` active ধরা হয়। `COMPLETED` enum-এ সংরক্ষিত।                                                                                                                                                         |
| `AllocationStatus`       | `ACTIVE`, `RELEASED`, `TRANSFERRED`                                                                                  | `ACTIVE` capacity খায়; cancel-এ `RELEASED`; rescue approval-তে সম্পূর্ণ উৎস সরালে `TRANSFERRED`, আংশিক হলে palletCount কমে ও `ACTIVE` থাকে।                                                                                                                                                                                     |
| `EmergencyType`          | `COOLING_FAILURE`, `TEMPERATURE_BREACH`                                                                              | Cooling failure -> truck `OUT_OF_SERVICE`; temperature breach -> truck `MAINTENANCE`।                                                                                                                                                                                                                                        |
| `Severity`               | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`                                                                                  | Emergency severity ও shipment urgency-তে; planner/triage-তে HIGH/CRITICAL আলাদা risk flag দেয়।                                                                                                                                                                                                                               |
| `EmergencyStatus`        | `DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `APPROVED`, `DISPATCHED`, `COMPLETED`, `REJECTED`, `CANCELLED`, `FAILED` | তৈরি `DETECTED`; plan তৈরি হলে `PENDING_APPROVAL`; plan generation allowed status: `DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `REJECTED`; approve-এ সরাসরি `DISPATCHED`; সব pending plan reject হলে `REJECTED`। `APPROVED`/`COMPLETED`/`CANCELLED`/`FAILED` enum-এ আছে, বর্তমান service আলাদা করে সেগুলোতে transition করে না। |
| `RescuePlanStatus`       | `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `DISPATCHED`, `FAILED`, `CANCELLED`                                      | Generation `PENDING_APPROVAL`, version 1; approve `DISPATCHED`, version +1; reject `REJECTED`, version +1; rejected/dispatched আর বদলায় না। `APPROVED`/`FAILED`/`CANCELLED` enum-এ reserved, বর্তমান flow সরাসরি `PENDING_APPROVAL → DISPATCHED` করে।                                                                         |
| `RescueAllocationStatus` | `PROPOSED`, `RESERVED`, `DISPATCHED`, `CANCELLED`                                                                    | Generation-এ `PROPOSED`; approval-এ `PROPOSED → DISPATCHED`; capacity হিসাবে `RESERVED`/`DISPATCHED` ধরা হয়। বর্তমান service `RESERVED` বা `CANCELLED` সেট করে না; plan delete-এ allocation মুছে যায়।                                                                                                                          |
| `IdempotencyStatus`      | `PROCESSING`, `COMPLETED`, `FAILED`                                                                                  | Create transaction-এ `PROCESSING` claim, সফলে response সহ `COMPLETED`; একই key+hash-এ completed response replay হয়। `FAILED` enum-এ আছে, তবে বর্তমান transaction rollback-এ row মুছে যায়—আলাদা `FAILED` update কোড নেই।                                                                                                        |
| `IdempotencyScope`       | `BOOKING`, `EMERGENCY`                                                                                               | একই key দুই operation-এ সংঘর্ষ না করার scope; unique index `(scope, key)`।                                                                                                                                                                                                                                                     |

### ৫.৪ Capacity হিসাবের নীতিমালা (সবচেয়ে গুরুত্বপূর্ণ)

PostgreSQL-এ কোনো mutable `availableCapacity` column নেই। প্রতিবার Allocation row থেকে capacity হিসাব হয়:

- **Booking allocation capacity খায়** যখন `BookingAllocation.status = 'ACTIVE'` এবং তার parent booking `CONFIRMED` বা `DISRUPTED`।
- **Rescue allocation capacity খায়** যখন `RescueAllocation.status` `RESERVED` বা `DISPATCHED` (বর্তমান approval `PROPOSED → DISPATCHED` করে)।
- `allocatedPallets = active booking allocations-এর pallet যোগ + active rescue allocations-এর pallet যোগ`।
- `availablePallets = max(0, truck.totalCapacity - allocatedPallets)`।
- এই হিসাব capacity-affecting transaction-এর ভেতরে, সংশ্লিষ্ট Truck row lock করে, একই transaction-এ করা হয়।
- Rescue plan তৈরির সময় allocations `PROPOSED`; সেটি capacity reserve করে না। Approval-র সময় উৎস allocation থেকে pallet কমিয়ে/`TRANSFERRED` করে এবং destination-এ `DISPATCHED` rescue allocation বানায় — একই commit-এ। তাই একই pallet উৎস ও গন্তব্য দুই truck-এ একসাথে double-count হয় না।
- Truck `PATCH`-এ `totalCapacity` বর্তমান allocated-এর নিচে নামানো যায় না (`422 TRUCK_NOT_ELIGIBLE`)।
- UI/API `allocatedPallets` ও `availablePallets` derivation করে depicts; client-এর পাঠানো মান গ্রহণ করা হয় না।

### ৫.৫ Emergency snapshot, audit ও cascade

- **Affected-cargo snapshot:** Emergency তৈরির একই transaction-এ ট্রাকের active allocation (booking `CONFIRMED`/`DISRUPTED`, allocation `ACTIVE`) থেকে affected shipment ও pallet সংখ্যা বের করে `Emergency.affectedShipments` JSON-এ সংরক্ষণ হয়। List/detail এই snapshot পড়ে; পরে booking cancel, allocation transfer বা plan তৈরি হলেও snapshot বদলায় না।
- **Audit log:** Truck create/update/status-change/delete, booking create/update/cancel, allocation create/release/transfer, emergency create/update/delete/status, rescue plan generate/approve/reject/dispatch/delete, এবং idempotency conflict—এসব ঘটনায় append-only entry লেখা হয়। প্রতিটি entry-তে `actor`, `action`, `entityType`, `entityId`, `metadata`, `createdAt`; metadata-তে secret বা অতিরিক্ত ব্যক্তিগত তথ্য নয়।
- **Delete cascade:** সব delete এক transaction-এ sorted lock নিয়ে চলে, FK-safe ক্রমে নির্ভরশীল row মুছে, `*_DELETED` audit লেখে; `AuditLog` কখনো cascade-এ মুছে যায় না।

| Delete target                                           | সঙ্গে যা মুছে/বদলায়                                                                                                                                                                              | যা সংরক্ষিত                                  |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `Truck`                                                 | Temperature zones; ওই truck-এর booking allocations; সংশ্লিষ্ট booking ও তাদের orphan shipment; ওই truck/source allocation/shipment-এর rescue plan ও allocation; ওই truck-এর emergency ও তার plan | `AuditLog`; `IdempotencyRecord` (অপরিবর্তিত) |
| `Emergency` (`DELETE /api/emergencies/:emergencyId`)    | ওই emergency-র rescue plan ও তাদের rescue allocation (FK cascade)                                                                                                                              | `AuditLog`; emergency-related অন্য ডেটা      |
| `RescuePlan` (`DELETE /api/rescue-plans/:rescuePlanId`) | ওই plan-এর rescue allocations                                                                                                                                                                  | `AuditLog`                                  |
| `Booking`                                               | আলাদা `DELETE` API নেই; `POST /api/bookings/:bookingId/cancel` allocations `RELEASED` করে booking ও shipment `CANCELLED` করে                                                                   | Booking/শিপমেন্ট রেকর্ড ও `AuditLog`          |

### ৫.৬ Constraint, index, migration ও seed

**Database-level constraint ও index:**

- Unique: `Truck.truckNumber`, `Shipment.reference`, `IdempotencyRecord(scope, key)`।
- Partial unique: `Booking_one_active_per_shipment_idx` — একটি shipment-এ একাধিক active (`CONFIRMED`/`DISRUPTED`) booking নিষিদ্ধ; `RescuePlan_one_active_per_emergency_idx` — এক emergency-তে একাধিক active (`APPROVED`/`DISPATCHED`) plan নিষিদ্ধ।
- CHECK: capacity/pallet positive, `minTemp <= maxTemp`, required temp range, latitude −90..90, longitude −180..180, plan version > 0 ইত্যাদি।
- Index: truck status; temperature zone truckId; shipment status ও origin/destination; booking shipment/status; booking allocation truck/status ও bookingId; emergency truck/status ও status/severity; rescue plan emergency/status; rescue allocation truck/status, plan, shipment/status; audit entity/সময় ও createdAt; idempotency createdAt।
- Foreign key সাধারণত Truck/Emergency/Plan-এর মতো parent delete হলে child-কে রক্ষা বা cascade করে; `RescueAllocation.sourceAllocationId` optional এবং উৎস মুছে গেলে `SET NULL`।

**Migration:** `backend/prisma/migrations/`-এ তিনটি ধাপ:

1. `0001_init` — সব table, enum, unique/index, FK ও domain CHECK constraint, active-booking ও active-plan partial unique index।
2. `0002_emergency_affected_shipments` — `Emergency.affectedShipments` JSONB column যোগ ও পুরোনো emergency backfill।
3. `0003_idempotency_scope` — `IdempotencyScope` enum ও `scope` column যোগ, পুরোনো unique key index বদলে `(scope, key)` unique।

Local development-এ `prisma migrate dev` (`pnpm prisma:migrate`), deploy/container-এ `prisma migrate deploy` (`pnpm prisma:deploy`) চলে; schema বদলালে migration SQL পর্যালোচনা ও প্রয়োজনে custom index/CHECK যোগ করার নিয়ম।

**Seed (`backend/src/seed/seed.ts`):** deterministic ও idempotent (`upsert`/fixed ID); বারবার চালালেও একই demo ফ্লিট, shipment, allocation, emergency, plan, audit ও idempotency record তৈরি/রিসেট করে। সংক্ষিপ্ত seed চিত্র:

| Seed item           | মান / সম্পর্ক                                                                                                                                                                                                                                                                                                                               |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fleet               | `TRUCK-001` ক্যাপ ১০, `-25..-15°C`, `OUT_OF_SERVICE`, Dhaka → Chattogram; `TRUCK-002` ক্যাপ ৮, `2..8°C`, `MAINTENANCE`, Dhaka → Chattogram; `TRUCK-003` ক্যাপ ১২, `-25..-15°C`, `AVAILABLE`, Dhaka → Chattogram; `TRUCK-004` ক্যাপ ১০, `2..8°C`, `AVAILABLE`, Dhaka → Sylhet; `TRUCK-005` ক্যাপ ৮, `-22..-18°C`, `MAINTENANCE`, Dhaka → Khulna |
| Shipments           | `SHIP-SEED-1001` ৮ প্যালেট, `-22..-18°C`, `BOOKED`, `TRUCK-001`-এ ৮ active allocation (২ স্লট খালি); `SHIP-SEED-1002` ৪ প্যালেট, `2..8°C`, `BOOKED`, `TRUCK-002`-এ ৪ allocation; `SHIP-SEED-1003` ৬ প্যালেট, `-22..-18°C`, `DRAFT`, Dhaka → Khulna                                                                                            |
| Emergency           | `TRUCK-001`-এর উপর `COOLING_FAILURE`, `CRITICAL`, `PENDING_APPROVAL`, observedTemp `-8.5°C`, affected snapshot ৮ প্যালেট; `TRUCK-002`-এর উপর `TEMPERATURE_BREACH`, `HIGH`, `DETECTED`, observedTemp `10.4°C`                                                                                                                               |
| Rescue plan         | `TRUCK-001` emergency-র একটি deterministic `PENDING_APPROVAL` plan (version 1, `heuristic-v1`, complete, `TRUCK-003`-এ ৮ প্যালেটের একটি `PROPOSED` allocation, source booking allocation-এর সঙ্গে যুক্ত)                                                                                                                                      |
| Audit ও idempotency | নির্দিষ্ট ১৩টি audit event (truck created, booking/allocation created, emergency created, truck status changed, plan generated) এবং `seed-booking-SHIP-SEED-1001` key-এর একটি `COMPLETED` `BOOKING` idempotency record                                                                                                                      |

`TRUCK-001`-এর `OUT_OF_SERVICE` ও `TRUCK-002`-এর `MAINTENANCE` অবস্থাও seed-এ সরাসরি আছে; live `POST /api/emergencies` করলে service একই নীতিমালা প্রয়োগ করে। Seed-এর `TRUCK-001`-এ ৮টি allocation থাকায় ২টি স্লট খালি — concurrent last-slot demo-র জন্য উপযোগী।

---

## ৬. মূল এন্ড-টু-এন্ড ফ্লো

### ৬.১ Read path ও Redis response cache

Read-only `/api` GET response Redis-এ cache-aside পদ্ধতিতে রাখা হয়। Cache করা মান কখনো capacity, idempotency বা rescue decision-এর authority নয়; শুধু একই GET path ও query-এর PostgreSQL response পুনরায় ব্যবহারের সুবিধা।

```mermaid
sequenceDiagram
  autonumber
  actor C as Client / Frontend
  participant API as Express app
  participant R as Redis Stack
  participant DB as PostgreSQL

  C->>API: GET /api/bookings?page=1
  API->>API: logging, security, /api no-store
  API->>R: GET coldchain:cache:version
  alt Redis প্রস্তুত ও version পাওয়া গেছে
    R-->>API: version = n
    API->>R: GET coldchain:cache:v<n>:http:/api/bookings?page=1
    alt key cache-এ আছে
      R-->>API: cached JSON
      API-->>C: 200 + X-Cache: HIT
    else key নেই
      R-->>API: nil
      API->>DB: Prisma GET query
      DB-->>API: rows
      API->>R: SET key JSON EX REDIS_CACHE_TTL_SECONDS
      API-->>C: 200 + X-Cache: MISS
    end
  else Redis অনুপলব্ধ বা version পড়া ব্যর্থ
    R-->>API: nil / error
    API->>DB: Prisma GET query
    DB-->>API: rows
    API-->>C: 200 + X-Cache: BYPASS
  end

  Note over C,DB: সফল mutation — POST/PATCH/DELETE /api/...
  C->>API: POST /api/bookings ইত্যাদি
  API->>DB: transaction → commit
  API->>R: INCR coldchain:cache:version
  API-->>C: 201/200 response — নতুন version-এর কারণে আগের সব cache key অপ্রাসঙ্গিক
```

**ধাপে ধাপে:**

1. `/api` GET অনুরোধ এলে cache middleware প্রথমে `coldchain:cache:version` পড়ে। Redis `isReady` না হলে বা ১ সেকেন্ডের মধ্যে উত্তর না এলে middleware `X-Cache: BYPASS` দিয়ে সরাসরি PostgreSQL-এ যেতে দেয় (request ব্যর্থ হয় না)।
2. Redis প্রস্তুত হলে key বানায়: `coldchain:cache:v<version>:http:<originalUrl>`। `originalUrl`-এ query string থাকে, তাই ভিন্ন filter/pagination আলাদা cache key পায়।
3. Key পাওয়া গেলে `X-Cache: HIT` এবং HTTP 200-এ আগের JSON response দেওয়া হয়। না পেলে `X-Cache: MISS`; পরের handler PostgreSQL থেকে response বানালে **শুধু status 200 হলে** JSON body TTL (`REDIS_CACHE_TTL_SECONDS`, ডিফল্ট 60) সহ cache করা হয়। 4xx/5xx error কখনো cache হয় না।
4. Read cache থেকে `GET /api/health` ও `/health` বাদ; `/api/health` general GET middleware-এ cache হয় না। GET ছাড়া `HEAD`/`OPTIONS`-ও cache middleware-এর বাইরে।
5. Read cache করা response-এও `/api`-র `Cache-Control: no-store` থাকে; ব্রাউজার/local storage বা TanStack Query-র UI cache এর সঙ্গে Redis server cache মিশে যায় না। RedisInsight (`http://localhost:8001`) শুধু দেখার জন্য; `X-Cache` CORS-এ exposed।
6. সফল mutation-এর `res.json` wrapper response পাঠানোর আগেই `invalidateCache()` → `INCR coldchain:cache:version` চালায়। Version বদলালে সব পুরোনো `v<n>` key আর কেউ খোঁজে না; TTL শেষে সেগুলো মুছে যায়। Redis unavailable থাকলে invalidation skip (warning log) এবং request সফলই থাকে।
7. Redis client-এর `disableOfflineQueue: true`; প্রতিটি cache অপারেশনের ১ সেকেন্ড timeout। Redis reconnect হলে `ready` event-এ আবার version increment হয়, যাতে পুরোনো key ভুল করে ব্যবহৃত না হয়।
8. Capacity, idempotency record, plan status, version বা eligibility কখনো এই GET cache থেকে পড়া হয় না। সেগুলো সবসময় PostgreSQL transaction ও row lock-এর ভেতর থেকে আসে।

> **সতর্কতা:** TTL ও version invalidation শুধু read performance-এর জন্য। Appointment বা allocation checkের সময় cache দেখে সিদ্ধান্ত নেওয়া কঠোরভাবে নিষিদ্ধ। DB-ই একমাত্র authoritative source।

### ৬.২ Booking — atomic split allocation ও durable idempotency

`POST /api/bookings`-এর পুরো পথ: header যাচাই → Zod → canonical hash → scoped idempotency claim → transaction → candidate truck lock → capacity পুনঃহিসাব → deterministic split allocation → সব লিখে commit → best-effort confirmation mail।

```mermaid
sequenceDiagram
  autonumber
  actor C as Client / Frontend
  participant API as Bookings controller
  participant TX as PostgreSQL transaction
  participant IR as IdempotencyRecord
  participant TR as Truck rows
  participant DB as Shipment / Booking / Allocation
  participant MH as MailHog

  C->>API: POST /api/bookings + Idempotency-Key + shipment JSON
  API->>API: key required (1–200) + Zod validation
  API->>API: canonical request hash (SHA-256)
  API->>TX: BEGIN — withTransactionRetry
  TX->>IR: INSERT (scope BOOKING, key) ON CONFLICT DO NOTHING + SELECT FOR UPDATE

  alt নতুন key — row PROCESSING
    IR-->>TX: claim সফল
  else একই hash + status COMPLETED
    IR-->>TX: stored response
    TX-->>C: stored result replay — created = false — নতুন booking নয়
  else একই key + ভিন্ন hash
    IR-->>TX: requestHash mismatch
    TX-->>API: throw 409 IDEMPOTENCY_KEY_REUSED → rollback
    API->>DB: tx-এর বাইরে scope BOOKING সহ IDEMPOTENCY_CONFLICT audit
    API-->>C: 409 error envelope
  end

  Note over TX: নতুন claim-এর জন্য shipment/availability যাচাই
  TX->>DB: existing shipment-এ active booking আছে কি?
  alt active booking আছে
    TX-->>C: 409 SHIPMENT_ALREADY_BOOKED + rollback
  else নেই
    TX->>TR: temperature-compatible AVAILABLE truck খুঁজে sorted ID-তে SELECT FOR UPDATE
    TR-->>TX: lock নিশ্চিত
    TX->>TX: lock-এর পর status/zones পুনরায় পড়া — allocated = active booking + active rescue — available = total − allocated
    alt সম্পূর্ণ pallet কভার হয়
      TX->>DB: Shipment + Booking + BookingAllocation তৈরি, audit BOOKING_CREATED ও ALLOCATION_CREATED
      TX->>IR: response save + status COMPLETED
      TX-->>C: COMMIT → 201 createdAt, status CONFIRMED, allocations, totalAllocated
      TX->>MH: commit-এর পরে best-effort confirmation email
    else capacity অপর্যাপ্ত বা কোনো candidate আর যোগ্য নয়
      TX-->>C: 409 INSUFFICIENT_CAPACITY / 422 NO_TEMPERATURE_COMPATIBLE_TRUCK + rollback
    end
  end
```

**ধাপে ধাপে:**

1. **Header ও validation:** `Idempotency-Key` header বাধ্যতামূলক; ফাঁকা/শুধু space হলে বা ২০০ অক্ষরের বেশি হলে `400` (`IDEMPOTENCY_KEY_REQUIRED` বা `VALIDATION_ERROR`)। Body Zod দিয়ে যাচাই—`shipment.reference`, positive `palletCount`, finite `requiredMinTemp`/`requiredMaxTemp` যেখানে `min <= max`, `origin`, `destination`, supported `urgency`, optional ISO deadline; unknown field বাতিল।
2. **Canonical hash:** validated `input`-এর object key গুলো recursive sort করে, `undefined` বাদ দিয়ে canonical JSON বানানো হয়, তার SHA-256 `requestHash`। JSON property-এর মূল ক্রম ভিন্ন হলেও একই লজিক্যাল payload একই hash পায়।
3. **Transaction ও claim:** `withTransactionRetry` একটি Prisma interactive transaction চালায় (timeout 15s, maxWait 5s)। `claimIdempotencyRecord(tx, 'BOOKING', key, hash)` প্রথমে `INSERT ... ON CONFLICT ("scope", "key") DO NOTHING`, তারপর ওই row `SELECT ... FOR UPDATE` করে। ফলে একই key-এর concurrent অনুরোধ DB-তে একটি row-এর জন্য ক্রমিক হয়।
4. **Idempotency-র তিন ফল:** (ক) existing row-এর `requestHash` নতুন hash-এর সঙ্গে না মিললে `409 IDEMPOTENCY_KEY_REUSED`; transaction rollback, তারপর আলাদা `IDEMPOTENCY_CONFLICT` audit (`scope: "BOOKING"`) লেখা হয়। (খ) row `COMPLETED` এবং stored response থাকলে সেটি যেমন আছে তেমনই replay হয়—নতুন booking/allocation/audit/email হয় না। (গ) row `PROCESSING` হলে নতুন কাজ শুরু হয়; completed নয় এমন অবস্থা (যেমন `FAILED`) এলে `409 CAPACITY_CHANGED_RETRY` দিয়ে retry নির্দেশ করে।
5. **Shipment সংঘর্ষ:** একই `reference`-এর active booking থাকলে `409 SHIPMENT_ALREADY_BOOKED`; DB-র partial unique index একে backup হিসেবে রক্ষা করে। Service duplicate unique violation পেলেও এই conflict-এ map করে।
6. **Candidate ও lock:** `AVAILABLE` truck-গুলোর মধ্যে যেগুলো temperature zone দিয়ে পুরো required range ঢাকে সেগুলো বেছে নেয়। কোনোটি না থাকলে `422 NO_TEMPERATURE_COMPATIBLE_TRUCK`। তারপর সেই truck IDs unique ও sorted করে `lockTruckRows` → প্রতিটি `SELECT id FROM "Truck" WHERE id = $1::uuid FOR UPDATE`। Lock নেওয়ার **পরে** প্রতিটি truck আবার পড়া হয়—status এখনো `AVAILABLE` কি না, zone এখনো মেলে কি না—এবং একই transaction-এ active allocation থেকে capacity হিসাব হয়:
   - `active booking allocation`: allocation `ACTIVE` + parent booking `CONFIRMED`/`DISRUPTED`;
   - `active rescue allocation`: rescue status `RESERVED`/`DISPATCHED`;
   - `availablePallets = max(0, totalCapacity - allocatedPallets)`।
     এই পুনঃপাঠই concurrent last-slot overselling আটকায়।
7. **Deterministic split allocation:** প্রতিটি candidate-এর `routeFit`: truck ও shipment-এর origin ও destination (trim + lowercase) দুটোই মিললে 2, একটো মিললে 1, কোনোটো না মিললে 0। Candidate sort: `routeFit` DESC → `availablePallets` DESC → `truckId` ASC (stable)। এরপর প্রথম থেকে যতটা সম্ভব নেওয়া হয়: `take = min(available, remaining)`। যদি সব প্যালেট কভার না হয় (`uncoveredPallets > 0`) তবে `409 INSUFFICIENT_CAPACITY` এবং পুরো transaction rollback—কোনো আংশিক booking, allocation বা idempotency row থাকে না। উদাহরণ: ৪ ও ৩ খালি স্লটের দুই truck এবং ৬ প্যালেটের shipment → ৪ + ২; কখনো ৪ + ০ সফল হিসেবে নয়।
8. **লেখা ও commit:** সফল হলে shipment তৈরি (অথবা active booking নেই এমন বিদ্যমান reference আপডেট), booking ও সব allocation একসঙ্গে তৈরি, `BOOKING_CREATED` ও প্রতিটি allocation-এর জন্য `ALLOCATION_CREATED` audit, এবং ওই একই transaction-এ `IdempotencyRecord` response+`COMPLETED` সংরক্ষণ করে commit। Response-এ `bookingId`, `shipmentId`, `status: "CONFIRMED"`, `allocations`, `totalAllocated` থাকে।
9. **Post-commit email:** শুধু `created === true` হলে অর্থাৎ নতুন `CONFIRMED` booking commit হলে `sendBookingConfirmationEmail` চলে (`bookings.mail.ts` → `sendMail` → Nodemailer/MailHog)। এটি best-effort: SMTP ব্যর্থ হলে warning log, booking tetap `201` সফল; কোনো retry নেই। Idempotent replay, rollback, `PATCH`, cancel, delete বা seed path-এ email যায় না।
10. **Concurrent last-slot:** ধরা যাক একটি truck-এ ২টি খালি স্লট, দুইটি ২-প্যালেট অনুরোধ একসঙ্গে আসে। প্রথম transaction truck row lock নিয়ে capacity হিসাব করে ২ বরাদ্দ করে commit করে। দ্বিতীয় transaction `FOR UPDATE`-এ অপেক্ষা করে; lock পাওয়ার পর প্রথমের নতুন allocation সহ capacity আবার হিসাব করে, available 0 দেখে `INSUFFICIENT_CAPACITY` দিয়ে rollback করে। ফলে ঠিক একটি সফল এবং active allocated কখনো capacity ছাড়ায় না।
11. **Same-key concurrent:** একই key-এর দুই অনুরোধ একই `(BOOKING, key)` row-এর `FOR UPDATE`-তে ক্রমিক হয়; প্রথমটি commit করে `COMPLETED` ও response রাখলে দ্বিতীয়টি সেই response replay করে—দুটি booking কখনো তৈরি হয় না।

**Booking edit ও cancel (সংক্ষেপে):**

- `PATCH /api/bookings/:bookingId` (body `{ shipment: ... }`): booking row lock → শুধু `CONFIRMED`/`DISRUPTED` editable, নাহলে `409 BOOKING_NOT_EDITABLE` → reference সংঘর্ষ পরীক্ষা → সব truck sorted ID-তে lock → একই transaction-এ পুরোনো allocation মুছে capacity পুনরায় হিসাব → একই deterministic নিয়মে নতুন allocation → shipment field ও fresh `ACTIVE` allocation লেখা + `BOOKING_UPDATED` audit। Capacity না হলে পুরো rollback; পুরোনো booking/allocation অপরিবর্তিত থাকে।
- `POST /api/bookings/:bookingId/cancel`: booking row lock → already `CANCELLED` হলে সেটিই ফেরত (অতিরিক্ত কাজ নয়) → active allocations-এর truck গুলো lock → active allocations `RELEASED`, booking ও shipment `CANCELLED` + `BOOKING_CANCELLED` ও `ALLOCATION_RELEASED` audit। Cancel-এ email যায় না; release হওয়া প্যালেট পরের অনুরোধে আবার বরাদ্দযোগ্য হয়।

### ৬.৩ Emergency — scoped idempotency, truck policy ও affected cargo snapshot

`POST /api/emergencies`-এ `Idempotency-Key` বাধ্যতামূলক, কিন্তু scope `EMERGENCY`—অর্থাৎ booking-এ ব্যবহৃত একই key এখানে আলাদা রেকর্ড পাবে এবং দুটি একে অন্যকে সংঘর্ষ করবে না।

1. Controller header ও body যাচাই করে: `truckId` UUID, `type` (`COOLING_FAILURE`/`TEMPERATURE_BREACH`), `severity`, length-limited non-empty `description`, optional finite `observedTemp`; unknown fields বাতিল।
2. Service `hashRequest(input)` করে transaction-এর ভেতরে `claimIdempotencyRecord(tx, 'EMERGENCY', key, hash)` চালায়। আগের `COMPLETED` row-এর same hash হলে stored `EmergencyDto` replay; ভিন্ন hash হলে `409 IDEMPOTENCY_KEY_REUSED` এবং transaction-এর পরে `IDEMPOTENCY_CONFLICT` audit (`scope: "EMERGENCY"`); অসম্পূর্ণ পুরোনো row হলে `CAPACITY_CHANGED_RETRY`।
3. নতুন claim-এ truck row `lockTruckRows(tx, [truckId])` দিয়ে lock করে truck খোঁজা হয়; না থাকলে `404 NOT_FOUND`।
4. **Truck status policy:** `COOLING_FAILURE` → `OUT_OF_SERVICE`; `TEMPERATURE_BREACH` → `MAINTENANCE`। বর্তমান status ইতিমধ্যে target হলে অপ্রয়োজনীয় update/audit হয় না; বদলালে `TRUCK_STATUS_CHANGED` audit লেখা হয়।
5. ওই truck-এর active allocation খোঁজা হয়—allocation `ACTIVE` এবং parent booking `CONFIRMED`/`DISRUPTED`। প্রতিটি shipment-এর মোট affected pallet, required temp range ও reference নিয়ে `affectedShipments` snapshot বানানো হয়।
6. Emergency `DETECTED` অবস্থায় snapshot সহ তৈরি হয়; `EMERGENCY_CREATED` audit লেখা হয়; response-এ emergency ও snapshot থাকে; একই transaction-এ idempotency row `COMPLETED` ও response সংরক্ষিত হয় এবং commit হয়।
7. একই key-এর concurrent অনুরোধ `(EMERGENCY, key)` row-এ serialize হয়; একটি emergency, একটি status change ও এক সেট audit তৈরি হয়। এরপর `GET /api/emergencies` ও `GET /api/emergencies/:emergencyId` সবসময় সংরক্ষিত snapshot পড়ে—পরে booking cancel বা allocation transfer হলেও সেই snapshot বদলায় না।
8. **Report edit:** `PATCH /api/emergencies/:emergencyId` emergency row lock নিয়ে শুধু `severity`, `description`, `observedTemp` বদলায়; `observedTemp: null` পাঠালে সেই reading মুছে যায়। Truck/type/status পরিবর্তন করা যায় না; পরিবর্তন হলে `EMERGENCY_UPDATED` audit-এ `changedFields`/`from`/`to` রাখে এবং refreshed detail ফেরত দেয়। কিছুই বদলাতে না হলে অপ্রয়োজনীয় audit লেখে না।
9. **Delete:** `DELETE /api/emergencies/:emergencyId` emergency row lock নিয়ে ওই emergency-র rescue plan/allocation cascade মুছে দেয় এবং `EMERGENCY_DELETED` audit রেখে দেয়; audit log কখনো মুছে যায় না।

### ৬.৪ Rescue plan generation — deterministic দুই ধাপের planner

`POST /api/emergencies/:emergencyId/plan` body-তে optional `{ "strategy": "BALANCED" }`; অন্য কোনো arbitrary weight গ্রহণ করা হয় না। পুরো কাজ একটি transaction-এ (timeout 15s) হয়।

```mermaid
flowchart TD
  A["POST /api/emergencies/:emergencyId/plan"] --> B["Transaction start; emergency row lock"]
  B --> C{"Emergency status allowed?"}
  C -->|"না"| D["409 RESCUE_PLAN_ALREADY_PROCESSED — কোনো plan লেখা হয় না"]
  C -->|"হ্যাঁ — DETECTED, PLANNING, PENDING_APPROVAL বা REJECTED"| E["সব truck sorted ID-তে lock; status, zone ও derived capacity সহ fresh data"]
  E --> F["Affected truck-এর active booking allocations থেকে affected units ও total pallets"]
  F --> G["Stage A — hard eligibility filter"]
  G --> H{"Eligible candidate আছে?"}
  H -->|"না"| I["Rejected candidates + reasons; complete = false যদি affected cargo থাকে"]
  H -->|"হ্যাঁ"| J["Stage B — normalize করে weighted score হিসাব"]
  J --> K["Score DESC → available pallets DESC → truck id ASC; affected unit ধরে ধরে pallet বণ্টন"]
  I --> L["localTriageAssistant — advisory summary, recommendation, riskFlags, candidate notes"]
  K --> L
  L --> M["RescuePlan তৈরি — PENDING_APPROVAL, version 1; rescued allocations PROPOSED; explanation JSON"]
  M --> N["প্রয়োজনে emergency → PENDING_APPROVAL; RESCUE_PLAN_GENERATED audit"]
  N --> O["COMMIT → 201 rescuePlanId, complete, candidates, rejectedCandidates, limitations, assistant"]
```

**ধাপে ধাপে:**

1. Transaction শুরু করে emergency row `SELECT ... FOR UPDATE` করে; emergency না থাকলে `404 NOT_FOUND`। Emergency status `DETECTED`, `PLANNING`, `PENDING_APPROVAL` বা `REJECTED` না হলে (`APPROVED`, `DISPATCHED`, `COMPLETED`, `CANCELLED`, `FAILED`) কোনো truck lock বা plan লেখার আগেই `409 RESCUE_PLAN_ALREADY_PROCESSED`।
2. সব truck লোড করে sorted ID order-এ lock করে; lock-এর পর প্রতিটি truck আবার পড়ে status, temperature zones ও active allocation থেকে derived availability বের করে। Affected truck-এর active booking allocation (allocation `ACTIVE`, booking `CONFIRMED`/`DISRUPTED`) থেকে `affectedUnits` (shipment, pallet, required temp, sourceAllocationId) বানানো হয়। **Affected shipment snapshot আলাদা historical রেকর্ড; planner বর্তমান active allocation থেকে unit নেয়।**
3. **Stage A — hard filter (আগে):** প্রতিটি candidate truck-এর ক্ষেত্রে:
   - candidate কি affected truck? হলে reject;
   - candidate status `AVAILABLE` নয়? হলে reject;
   - candidate-এর কোনো temperature zone কি affected shipment-এর required range পুরোপুরি ঢাকে? না হলে reject;
   - `availablePallets <= 0`? হলে reject;
   - **route policy:** affected ও candidate—দুই truck-এরই origin ও destination (trim/lowercase) থাকলে দুটোই হুবহু মিলতে হবে; না মিললে reject। যেকোনো একটির route data অনুপস্থিত থাকলে hard reject নয়, neutral route ধরা হয়।
     Hard filter-এ বাদ পড়া truck `rejectedCandidates`-এ কারণসহ যায়; তাদের scoring হয় না।
4. **Stage B — scoring (শুধু eligible candidate):** চারটি factor ০–১০০ স্কেলে normalize করা হয়, তারপর ওজন অনুযায়ী যোগফল:

   | Factor                  | ওজন | কীভাবে ০–১০০ স্কোর হয়                                                                                 | তথ্য না থাকলে                                                         |
   | ----------------------- | --: | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
   | **Distance**            |  40 | দুই truck-এর lat/lng থাকলে Haversine straight-line distance কিমি; `clamp(100 − distanceKm/500 × 100)` | যেকোনো একটির coordinate না থাকলে score **50** (neutral) ও limitation |
   | **ETA**                 |  30 | distance থেকে ৬০ কিমি/ঘণ্টা ধরে minutes = `(km / 60) × 60`; `clamp(100 − minutes/300 × 100)`          | distance/ETA score **50**; কোনো live traffic বা road routing নয়      |
   | **Capacity fit**        |  20 | `clamp(availablePallets / totalAffectedPallets × 100)`                                               | total affected ০ হলে 100                                             |
   | **Route compatibility** |  10 | route data থাকলে ও হুবহু মিললে **100**                                                                 | route data অনুপস্থিত হলে **50** (neutral) ও limitation                 |

   চূড়ান্ত score: `(distance × 40 + eta × 30 + capacityFit × 20 + routeCompatibility × 10) / 100`, দুই দশমিক পর্যন্ত round। Score sort: **score DESC → availablePallets DESC → truckId ASC** (deterministic)।

5. **Pallet বণ্টন:** `affectedUnits` ও `candidate`-এর ক্রম deterministic (shipment reference → source allocation id; candidate উপরের sort)। প্রতিটি affected unit-এর জন্য যোগ্য ও অবশিষ্ট capacity থাকা truck-এর তালিকা ধরে `take = min(remainingCapacity, remainingForUnit)` নিয়ে rescue allocation প্রস্তাব তৈরি হয়; প্রতিটি প্রস্তাবে `sourceAllocationId` থাকে। কোনো প্যালেট কভার না হলে `uncoveredPallets` হিসাব হয়। `complete = (uncoveredPallets === 0)`; `coveredPallets = totalAffected − uncovered`।
6. **তথ্য না থাকা ও সীমাবদ্ধতা:** Live traffic/road routing নেই—তাই সবসময় ETA limitation বার্তা যোগ হয়। কোনো candidate-এর coordinate/route data না থাকলে আলাদা limitation লেখা হয়। No active cargo থাকলে ফলাফল complete true, 0 প্যালেট, empty candidate/rejected ও limitation “No active cargo is affected…”। Partial/uncovered হলে incomplete limitation যোগ হয়।
7. **Local AI-assisted triage:** `localTriageAssistant` (`provider: local-heuristic`, `version: local-triage-v1`) শুধু planner-এর draft থেকে নিচের ফল বানায় এবং `explanation.assistant`-এ সংরক্ষণ করে:
   - `summary`: কত affected pallet, কত eligible truck, top candidate ও score; complete/incomplete/zero-cargo অনুযায়ী ভিন্ন বার্তা;
   - `recommendation`: `NO_AFFECTED_CARGO` (০ প্যালেট), `INCOMPLETE_RESCUE` (complete false), `READY_FOR_REVIEW` (complete true);
   - `riskFlags`: HIGH/CRITICAL severity, zero cargo, কোনো eligible candidate নেই, incomplete coverage, missing location/route, straight-line ETA সীমাবদ্ধতা;
   - `candidateNotes`: প্রথম ৩টি eligible candidate-এর proposed pallet ও চার factor breakdown।
     এই assistant কোনো eligibility, weight, ordering, proposed pallet বা completeness বদলাতে পারে না; এতে paid API বা external model নেই।
8. **সংরক্ষণ ও response:** `RescuePlan` তৈরি হয় `status: "PENDING_APPROVAL"`, `version: 1`, `plannerVersion: "heuristic-v1"`, top candidate-এর score ও `explanation` JSON সহ; draft allocation গুলো `RescueAllocation` হিসেবে `status: "PROPOSED"` হয়ে যায়। Emergency যদি `PENDING_APPROVAL` না থাকে, conditional update দিয়ে `PENDING_APPROVAL` করা হয় ও `EMERGENCY_STATUS_CHANGED` audit হয়; সবসময় `RESCUE_PLAN_GENERATED` audit হয়। Plan generation **কোনো capacity reserve বা dispatch করে না**; `PROPOSED` allocation capacity খায় না।
9. **Return:** `201` response-এ `rescuePlanId`, `version`, `status`, `plannerVersion`, `createdAt`, `complete`, `candidates`, `rejectedCandidates`, `limitations` ও `assistant`। Incomplete plan persist হয় ও UI-তে amber warning আকারে দেখানো হয়, কিন্তু approve করা যায় না।

### ৬.৫ Rescue approve ও reject — একক বিজয়ী, double-dispatch নিষিদ্ধ

**Approve-এর পথ (`POST /api/rescue-plans/:rescuePlanId/approve`)** নিরাপদ ও transactional; body `{ expectedVersion, dispatcher }`.

```mermaid
sequenceDiagram
  autonumber
  actor D as Dispatcher / Client
  participant API as Rescue controller
  participant TX as PostgreSQL transaction
  participant ER as Emergency row
  participant PL as RescuePlan row
  participant TR as Truck rows
  participant SA as Source BookingAllocation
  participant AU as AuditLog
  participant MH as MailHog

  D->>API: POST /api/rescue-plans/:rescuePlanId/approve { expectedVersion, dispatcher }
  API->>API: Zod validation
  API->>TX: BEGIN — withTransactionRetry
  TX->>PL: plan খুঁজে বের করা (na থাকলে 404)
  TX->>ER: emergency row FOR UPDATE — একই emergency-র decisions serialize
  TX->>PL: UPDATE ... WHERE id, status=PENDING_APPROVAL, version=expectedVersion → status DISPATCHED, version+1, approvedBy
  alt কেউ আগে decision নিয়েছে বা version পুরোনো
    PL-->>TX: update count = 0
    TX-->>D: 409 RESCUE_PLAN_ALREADY_PROCESSED + rollback
  else count = 1
    PL-->>TX: transition সফল (এখনো uncommitted)
    TX->>TX: explanation.complete যাচাই — false হলে 422 TRUCK_NOT_ELIGIBLE + rollback
    TX->>TR: candidate truck + affected truck গুলি sorted ID-তে FOR UPDATE
    TX->>TR: lock-এর পর status, temperature zone ও derived available capacity পুনরায় যাচাই — ব্যর্থে 409 RESCUE_CAPACITY_CHANGED
    TX->>SA: sourceAllocationId link, ACTIVE allocation, parent CONFIRMED/DISRUPTED, shipment match ও transfer amount ≤ source pallet যাচাই
    TX->>PL: allocations PROPOSED → DISPATCHED
    TX->>SA: সম্পূর্ণ সরালে TRANSFERRED + releasedAt — আংশিক হলে palletCount decrement
    TX->>AU: ALLOCATION_TRANSFERRED, RESCUE_ALLOCATION_DISPATCHED, EMERGENCY_STATUS_CHANGED, RESCUE_PLAN_APPROVED, RESCUE_PLAN_DISPATCHED
    TX-->>D: COMMIT → 200 { status DISPATCHED, approvedBy, allocations }
    TX->>MH: commit-এর পরে একবার best-effort rescue dispatch mail
  end
```

**ধাপে ধাপে:**

1. Controller body Zod দিয়ে যাচাই করে (`expectedVersion` positive integer, `dispatcher` non-empty); service transaction শুরু করে plan খুঁজে বের করে (`404 NOT_FOUND` হলে) এবং **emergency row প্রথমে lock** করে। একই emergency-র যেকোনো decision এই lock-এ ক্রমিক হয়।
2. **Conditional transition:** একটিমাত্র `updateMany` চালানো হয় যার শর্ত `id = rescuePlanId`, `status = PENDING_APPROVAL`, `version = expectedVersion`; সফল হলে `status = DISPATCHED`, `version + 1`, `approvedBy = dispatcher`, `updatedAt` সেট হয়। Rows affected != 1 হলে `409 RESCUE_PLAN_ALREADY_PROCESSED` এবং transaction rollback। এই শর্তই optimistic concurrency: stale version বা already processed plan কখনো দ্বিতীয়বার dispatch হয় না।
3. **Completeness:** Plan-এর stored `explanation.complete` true না হলে `422 TRUCK_NOT_ELIGIBLE`; transaction সম্পূর্ণ rollback হওয়ায় আগের conditional transition-ও বাতিল হয়ে plan `PENDING_APPROVAL`-ই থাকে।
4. **Truck lock ও revalidation:** candidate allocation-এর সব truck plus affected truck-কে unique ও sorted ID order-এ `FOR UPDATE` করা হয়; plan আবার পড়া হয়। এরপর প্রতিটি candidate truck-এর জন্য যাচাই:
   - candidate affected truck নয়;
   - এখনো `AVAILABLE`;
   - প্রতিটি জড়িত shipment-এর required temperature range তার zone দিয়ে ঢাকা;
   - derived capacity (`total − active booking allocations − active rescue allocations`) demanded pallets-এর সমান বা বেশি।
     কোনোটি ব্যর্থ হলে `409 RESCUE_CAPACITY_CHANGED` (planning-এর পর বাস্তব অবস্থা বদলেছে)।
5. **Source allocation যাচাই:** প্রতিটি `RescueAllocation`-এর `sourceAllocationId` থাকতে হবে; source allocation-টি অবশ্যই affected truck-এর হতে হবে, `ACTIVE` হতে হবে, parent booking `CONFIRMED` বা `DISRUPTED`, এবং shipmentId মিলতে হবে। একই source allocation থেকে মোট transfer তার `palletCount`-এর বেশি হতে পারবে না; না হলে `409 RESCUE_CAPACITY_CHANGED`।
6. **Double-count প্রতিরোধ:** উৎস ও গন্তব্য একই transaction-এ বদলানো হয়:
   - plan allocations `PROPOSED → DISPATCHED` (destination truck-এ capacity খায়);
   - source allocation সম্পূর্ণ সরালে `status = TRANSFERRED` ও `releasedAt` বসে (আর capacity খায় না); আংশিক সরালে `palletCount` transfer পরিমাণ কমে যায়, row `ACTIVE` থাকে।
     Commit-এ উৎস ট্রাক capacity ছাড়ে ও গন্তব্য ট্রাক capacity নেয়; একই pallet দুই জায়গায় একসঙ্গে গণনা হয় না।
7. **Audit ও status:** `ALLOCATION_TRANSFERRED` (প্রতি source), `RESCUE_ALLOCATION_DISPATCHED` (প্রতি rescue allocation), `RESCUE_PLAN_APPROVED`, `RESCUE_PLAN_DISPATCHED` লেখা হয়; emergency `DISPATCHED` না থাকলে `EMERGENCY_STATUS_CHANGED` সহ `DISPATCHED` করা হয়। সব একই transaction-এ commit হয়।
8. **Post-commit mail:** Commit সফল হলে response ফেরানোর আগে/পরে (service-এ commit-এর পরে await) `sendRescueDispatchEmail` একবার চলে; plain-text email-এ planId, emergency, affected truck, dispatcher, total pallet ও প্রতি truck/shipment allotment থাকে। SMTP ব্যর্থ হলে শুধু warning log; `200` response ব্যাহত হয় না। Reject, incomplete, failed, duplicate retry ও concurrent losing request-এ email যায় না।
9. **Retry/duplicate:** একবার সফল হওয়ার পর একই plan+expectedVersion আবার approve করলে conditional update-এ row count 0 → `409 RESCUE_PLAN_ALREADY_PROCESSED`; নতুন allocation/email/dispatch হয় না। দুইটি concurrent approve-এর ক্ষেত্রে emergency row lock-এর কারণে একজন সফল হয়, অন্যজন উপরের conflict পায়। একই emergency-র জন্য দুইটি plan একসঙ্গে approve করার চেষ্টা করলে unique index violation-Lও `409 RESCUE_PLAN_ALREADY_PROCESSED`-এ map হয়। Session/retry-তে bounded transient retry কেবল PostgreSQL deadlock/serialization error-এ চলে, business conflict-এ নয়।

**Reject-এর পথ (`POST /api/rescue-plans/:rescuePlanId/reject`)** body `{ expectedVersion, dispatcher, reason }`:

1. Plan খুঁজে emergency row lock করা হয়; conditional `PENDING_APPROVAL` + `version = expectedVersion` update plan-কে `REJECTED`, `version + 1`, `approvedBy`, `decisionReason = reason` করে। Count != 1 হলে `409 RESCUE_PLAN_ALREADY_PROCESSED`।
2. এই emergency-তে অন্য কোনো `PENDING_APPROVAL` plan না থাকলে এবং emergency status `DETECTED`, `PLANNING`, `PENDING_APPROVAL` বা `APPROVED` হলে emergency-কে `REJECTED` করা হয় ও `EMERGENCY_STATUS_CHANGED` audit হয়। Target সবসময় `RESCUE_PLAN_REJECTED` audit হয় (dispatcher ও reason সহ)।
3. Rejected plan আর কখনো approve করা যায় না; এই path-এ কোনো capacity/allocation বদলায় না বলেই dispatch email যায় না।

**Plan delete (`DELETE /api/rescue-plans/:rescuePlanId`):** emergency row lock নিয়ে plan ও তার rescue allocation (FK cascade) মুছে ফেলে, `RESCUE_PLAN_DELETED` audit রেখে দেয়; capacity-সংক্রান্ত কোনো pending reservation নেই, তাই বাড়তি releaseের কাজ নেই। Audit history কখনো মুছে যায় না।

> **বাস্তবায়নের স্পষ্টতা:** বর্তমান approve service plan status সরাসরি `PENDING_APPROVAL → DISPATCHED` করে; মাঝখানে আলাদা `APPROVED` transition লেখা হয় না। একইভাবে rescue allocation সরাসরি `PROPOSED → DISPATCHED` হয়; `RESERVED` enum-টি capacity policy-তে গণনাযোগ্য হলেও বর্তমান flow সেটি তৈরি করে না। এই দুটি বিষয় পড়ার সময় যেন বিভ্রান্তি না হয়, তাই এখানে আলাদা করে বলা হলো—কোডের প্রকৃত আচরণই ডকুমেন্টের ভিত্তি।

### ৬.৬ Audit, Dashboard, Search, Health ও অন্যান্য API

**Audit log (`GET /api/audit-logs`)**

- Query filter: `entityType`, `entityId`, `action`, `from`, `to`, `page`, `limit`; response paginated `{ data, meta }`।
- `recordAudit` প্রতিটি entry `AuditLog`-এ যোগ করে—কোনো update বা delete function নেই। Actor হতে পারে `system` বা dispatcher-এর দেওয়া label; metadata-তে শুধু প্রয়োজনীয় প্রসঙ্গ, secret বা অতিরিক্ত ব্যক্তিগত তথ্য নয়।
- প্রধান action: `TRUCK_CREATED`, `TRUCK_UPDATED`, `TRUCK_STATUS_CHANGED`, `TRUCK_DELETED`, `BOOKING_CREATED`, `BOOKING_UPDATED`, `BOOKING_CANCELLED`, `ALLOCATION_CREATED`, `ALLOCATION_RELEASED`, `ALLOCATION_TRANSFERRED`, `RESCUE_ALLOCATION_DISPATCHED`, `EMERGENCY_CREATED`, `EMERGENCY_UPDATED`, `EMERGENCY_DELETED`, `EMERGENCY_STATUS_CHANGED`, `RESCUE_PLAN_GENERATED`, `RESCUE_PLAN_APPROVED`, `RESCUE_PLAN_DISPATCHED`, `RESCUE_PLAN_REJECTED`, `RESCUE_PLAN_DELETED`, `IDEMPOTENCY_CONFLICT`।
- Idempotency conflict-এ `entityType: "IDEMPOTENCY_RECORD"`, `entityId` হিসেবে ব্যবহৃত key, metadata-তে `reason: "IDEMPOTENCY_KEY_REUSED"` ও `scope` লেখা হয়। Delete/cascade-এর পরও পুরোনো audit সংরক্ষিত থাকে।

**Dashboard (`GET /api/dashboard/overview`)**

সব মান PostgreSQL থেকে এসেছে, hardcode নয়:

| Field                 | হিসাবের নিয়ম                                                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `totalTrucks`         | সব Truck-এর সংখ্যা                                                                                                                                     |
| `availableTrucks`     | `status = AVAILABLE` Truck-এর সংখ্যা                                                                                                                   |
| `activeBookings`      | `CONFIRMED` বা `DISRUPTED` booking-এর সংখ্যা                                                                                                           |
| `activeEmergencies`   | status `DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `APPROVED` বা `DISPATCHED` emergency-র সংখ্যা                                                       |
| `pendingRescuePlans`  | `status = PENDING_APPROVAL` rescue plan-এর সংখ্যা                                                                                                      |
| `totalPalletCapacity` | সব Truck-এর `totalCapacity`-এর যোগ                                                                                                                    |
| `allocatedPallets`    | Active booking allocations (allocation `ACTIVE`, booking `CONFIRMED`/`DISRUPTED`) + active rescue allocations (`RESERVED`/`DISPATCHED`)-এর pallet যোগ |
| `availablePallets`    | `max(0, totalPalletCapacity − allocatedPallets)`                                                                                                      |

**Global search (`GET /api/search?q=<term>`)**

- `q` বাধ্যতামূলক, trim করা, ১–১০০ অক্ষর; unknown query parameter `400 VALIDATION_ERROR`।
- Case-insensitive খোঁজা হয়: Truck-এর `truckNumber`/origin/destination/region; Booking-এর shipment reference/origin/destination; Emergency-র truckNumber/description; RescuePlan-এর emergency truck/shipment allocation reference/location; এবং Truck/Shipment থেকে deduplicated locations।
- প্রতিটি entity group-এর ফল সর্বোচ্চ ৫টি, নির্দিষ্ট sorting_order-এ; location নাম lowercase করে dedup ও sorted হয়ে শেষ ৫টি; `entityType` হয় `TRUCK`, `BOOKING`, `EMERGENCY`, `RESCUE_PLAN` বা `LOCATION`। Response-এ `query` ও `results` থাকে; প্রতিটি result-এ `id`, `entityType`, `title`, `subtitle`, `reference`, `matchedField`।
- Search শুধু পড়ে; কোনো state বদলায় না, তবে GET হিসেবে Redis read cache-এর মধ্যে পড়ে।

**Health ও documentation**

- `GET /health` ও `GET /api/health`: `{ data: { status: "ok", service: "rajtech-api" } }`। `/api/health` general read cache থেকে বাদ।
- `GET /health/ready`: PostgreSQL-এ `SELECT 1` চালায়; ব্যর্থ হলে `503 DATABASE_UNAVAILABLE`। সফল হলে `{ status: "ready", database: "up", redis: "up" | "down" }`; Redis down হলে readiness ব্যর্থ নয়, read গুলো bypass-এ চলে।
- `GET /api-docs` Swagger UI ও `GET /api-docs.json` OpenAPI 3.0.3 JSON; এগুলো Helmet-এর আগে mount করা, যাতে docs-এর inline asset কাজ করে।
- অন্যান্য edit/delete সংক্ষেপে:
  - Truck create/update/delete, emergency create/edit/delete ও rescue plan delete—সব service একই transaction/lock/audit নিয়ম মানে; Truck capacity allocated-এর নিচে নামানো যায় না, Truck delete-এ cascade section ৫.৫ অনুযায়ী চলে।
  - `PATCH /api/trucks/:truckId`-এ `origin`, `destination`, `latitude`/`longitude`-কে `null` দিলে সেটি মুছে যায়; না পাঠানো field অপরিবর্তিত থাকে।
  - `DELETE /api/trucks/:truckId`, `DELETE /api/emergencies/:emergencyId`, `DELETE /api/rescue-plans/:rescuePlanId`—response `{ data: { id } }`; unknown ID `404 NOT_FOUND`; invalid UUID `400 VALIDATION_ERROR`।

---

## ৭. কনকারেন্সি, আইডেম্পোটেন্সি, ক্যাশ ও নির্ভরযোগ্যতা

একই সমস্যাগুলো এক নয়—নিচের সারণিতে কোন হাতিয়ার কোন কাজ করে এবং কোথায় ব্যবহার করা যাবে না তা স্পষ্ট করা হলো:

| হাতিয়ার                                     | মূল সমস্যা যেটা সমাধান করে                                                       | কোথায় থাকে / কীভাবে কাজ করে                                                                                                                    | কোথায় ব্যবহার হয়                                                                                                | কখনো ব্যবহার নয়                                                                                            |
| ------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **`Idempotency-Key` + `IdempotencyRecord`** | একই লজিক্যাল অনুরোধের retry/duplicate যেন দ্বিতীয় কাজ না করে।                     | PostgreSQL-এ durable `(scope, key)` unique row, canonical `requestHash` ও stored `response`; claim, কাজ ও complete একই transaction-এ।          | `POST /api/bookings` (`BOOKING`), `POST /api/emergencies` (`EMERGENCY`); same key+hash replay, ভিন্ন hash `409` | Capacity বা rescue eligibility-এর authority হিসেবে                                                        |
| **Transaction ও row lock**                  | Capacity/allocation লেখার concurrent conflict, overselling, partial booking।   | PostgreSQL transaction; `SELECT ... FOR UPDATE` দিয়ে Truck/Emergency/Booking row; sorted ID order-এ lock; commit বা সম্পূর্ণ rollback।            | Booking create/update/cancel, emergency create/edit/delete, plan generate/approve/reject, truck update/delete  | Read cache, শুধু GET, বা business conflict retry                                                            |
| **Conditional update / optimistic version** | একই rescue plan-এ দুই dispatcher-এর conflicting decision ও duplicate dispatch।  | `RescuePlan.version` + `expectedVersion`; `UPDATE ... WHERE status=PENDING_APPROVAL AND version=expectedVersion`; row count 1 না হলে conflict। | Approve/reject; plan generate-এর emergency status conditional update                                           | Capacity-র একমাত্র প্রতিরক্ষা হিসেবে (capacity truck lock-এ revalidated)                                     |
| **Unique / partial unique index**           | DB-তেও ডুপ্লিকেট active booking, active plan বা idempotency row আটকানো।          | `Booking_one_active_per_shipment_idx`, `RescuePlan_one_active_per_emergency_idx`, `IdempotencyRecord(scope,key)` unique।                       | DB schema backup ও last-line guarantee                                                                         | Application error message-এর একমাত্র উৎস হিসেবে                                                            |
| **Bounded retry (`withTransactionRetry`)**  | PostgreSQL-এর transient deadlock/serialization conflict থেকে নিরাপদে সেরে ওঠা। | `P2034` বা `40P01`/`40001`/deadlock/serialization message হলে সর্বোচ্চ ৩ বার; ২৫ms ভিত্তি + random jitter; business error কখনো নয়।                | Booking/emergency/truck/rescue-এর transaction wrapper                                                          | Business `AppError`, invalid input, non-idempotent external side effect, বা যেকোনো error indiscriminately |
| **Redis GET cache**                         | বারবার একই read response দ্রুত দেওয়া।                                            | Versioned key + TTL; mutation-এ version increment; Redis না থাকলে bypass।                                                                      | Read-only `/api` GET (health ছাড়া)                                                                             | Capacity check, idempotency, plan eligibility/completeness বা rescue decision-এর authority                |
| **Zod boundary validation**                 | ভুল বা ক্ষতিকর external input প্রতিরোধ।                                           | HTTP boundary-তে schema; unknown field বাতিল; UUID, positive int, finite temp, bounded pagination যাচাই।                                       | সব controller/service entry                                                                                    | Client-এর দেওয়া capacity/score/allocation-এর বিকল্প হিসেবে                                                 |

### ৭.১ ACID transaction, lock order ও deadlock

- Critical write-এ PostgreSQL transaction all-or-nothing: booking/allocation/idempotency/audit একসঙ্গে commit হয় বা সব rollback হয়। কোনো ধাপ ব্যর্থ হলে আংশিক ডেটা থাকে না।
- Truck row lock-এর ক্রম সবসময় **sorted unique ID order** (`lockTruckRows`); emergency/booking row lock-এরও sorted helper আছে। Booking, rescue plan generation, rescue approve/reject ও cascading delete—সবাই একই ক্রম মেনে চলে, যাতে দুই transaction একই row জোড়া উল্টো ক্রমে lock করে deadlock না বানায়।
- Lock নেওয়ার পরেই truck status, temperature zone ও capacity আবার পড়া হয়। অর্থাৎ lock-এর আগে দেখা পুরোনো সিদ্ধান্ত ব্যবহার করা হয় না।
- Known transient conflict (PostgreSQL deadlock/serialization বা Prisma `P2034`) হলে transactionটি আবার শুরু হতে পারে; business conflict (`AppError`) কখনো retry হয় না। Retry শুরুর আগে transaction rollback হয়ে যায়, তাই একই row/client-কে dirty state নিয়ে পুনরায় ব্যবহার করা হয় না।
- `IdempotencyRecord` claim-এর `INSERT ... ON CONFLICT DO NOTHING` + `SELECT ... FOR UPDATE` একই key-এর concurrent অনুরোধকে DB-তে serialize করে; memory-র `Map` বা process-local lock ব্যবহার করা হয় না, তাই box restart-এও duplicate protection থাকে।

```mermaid
flowchart TD
  A["একাধিক একই ধরনের অনুরোধ বা decision"] --> B{"কোন ধরনের সংঘাত?"}
  B -->|"একই key, একই payload"| C["IdempotencyRecord row lock — প্রথমটি commit; পরেরটি stored response replay"]
  B -->|"একই key, ভিন্ন payload"| D["requestHash mismatch — 409 IDEMPOTENCY_KEY_REUSED, rollback ও IDEMPOTENCY_CONFLICT audit"]
  B -->|"ভিন্ন key, শেষ স্লটের জন্য দুই booking"| E["Truck FOR UPDATE — প্রথমটি বরাদ্দ commit; দ্বিতীয়টি capacity পুনঃহিসাব করে 409 INSUFFICIENT_CAPACITY"]
  B -->|"একই plan-এ দুই approve বা reject"| F["Emergency row FOR UPDATE — প্রথম conditional update commit; দ্বিতীয়টির row count 0 → 409 RESCUE_PLAN_ALREADY_PROCESSED"]
  B -->|"plan তৈরির পরে capacity বা status বদল"| G["Approval-এ truck lock-এর পর revalidation ব্যর্থ → 409 RESCUE_CAPACITY_CHANGED"]
  B -->|"transient deadlock / serialization"| H["P2034 / 40P01 / 40001 — bounded retry, max 3, jitter সহ"]
  H --> I["সফল হলে result; business conflict হলে retry নয়"]
```

**ধাপে ধাপে:**

1. একই key ও একই payload এলে DB row lock-এর কারণে দ্বিতীয় অনুরোধ প্রথমটির commit পর্যন্ত অপেক্ষা করে এবং তারপর সংরক্ষিত ফলাফল ফেরত পায়। নতুন কিছু লেখা হয় না।
2. একই key-তে ভিন্ন payload এলে hash মেলে না; transaction rollback হয় এবং `IDEMPOTENCY_KEY_REUSED` audit থেকে যায়।
3. দুইটি ভিন্ন key একই শেষ স্লটের জন্য এলে truck row lock ক্রমিক করে; দ্বিতীয়টি নতুন capacity দেখে সম্পূর্ণ বুকিং বাতিল করে—আংশিক নয়।
4. একই plan-এর দুই dispatcher একসঙ্গে approve/reject করলে emergency lock-এর পরে কেবল একজনের conditional update সফল হয়; দ্বিতীয়জনের `expectedVersion` এখন আর মেলে না, ফলে `RESCUE_PLAN_ALREADY_PROCESSED`।
5. Planning-এর পর কোনো candidate-এর status/তাপমাত্রা/capacity বদলে গেলে approval-এর পুনঃযাচাই `RESCUE_CAPACITY_CHANGED` দেয়; transaction rollback হওয়ায় capacity/allocation কিছুই বদলায় না।
6. শুধু PostgreSQL-এর transient conflict-এ bounded retry হয়; capacity/idempotency-র মতো business conflict কখনো স্বয়ংক্রিয়ভাবে retry হয় না।

### ৭.২ State ও transition

নিচের ডায়াগ্রামগুলো বর্তমান service-এর প্রধান transition দেখায়। Enum-এ থাকা সব মান যে service সবগুলো তৈরি করে তা নয়—ব্যাখ্যা প্রতিটির নিচে দেওয়া হলো।

**Truck status**

```mermaid
stateDiagram-v2
  [*] --> AVAILABLE: নতুন truck-এর ডিফল্ট
  AVAILABLE --> IN_TRANSIT: PATCH / status
  AVAILABLE --> OUT_OF_SERVICE: PATCH বা COOLING_FAILURE
  AVAILABLE --> MAINTENANCE: PATCH বা TEMPERATURE_BREACH
  OUT_OF_SERVICE --> AVAILABLE: PATCH — সমস্যা সমাধান হলে
  MAINTENANCE --> AVAILABLE: PATCH
  IN_TRANSIT --> AVAILABLE: PATCH
```

`PATCH /api/trucks/:truckId` যেকোনো সমর্থিত status মান গ্রহণ করে; উপরেরটি প্রধান ব্যবহৃত পথ। Emergency create-এ নির্দিষ্ট policy অনুযায়ী `COOLING_FAILURE → OUT_OF_SERVICE` ও `TEMPERATURE_BREACH → MAINTENANCE` হয়। নতুন allocation ও rescue candidate-এর জন্য শুধু `AVAILABLE` যোগ্য।

**BookingAllocation status**

```mermaid
stateDiagram-v2
  [*] --> ACTIVE: booking সফল
  ACTIVE --> RELEASED: booking cancel
  ACTIVE --> TRANSFERRED: rescue approval-তে সম্পূর্ণ স্থানান্তর
  ACTIVE --> ACTIVE: আংশিক rescue transfer — palletCount কমে
```

`ACTIVE` allocation তখনই capacity খায় যখন parent booking `CONFIRMED`/`DISRUPTED`। Cancel-এ `RELEASED`; approve-তে সম্পূর্ণ উৎস সরালে `TRANSFERRED`, আংশিক হলে row `ACTIVE` থাকে কিন্তু `palletCount` কমে। Booking-এর `CONFIRMED → CANCELLED` এবং Shipment-এর `DRAFT → BOOKED → CANCELLED` প্রধান পথ; `DISRUPTED`/`COMPLETED` enum ও নীতিতে আছে, বর্তমান service-এ আলাদা সব transition নেই।

**Emergency status**

```mermaid
stateDiagram-v2
  [*] --> DETECTED: emergency তৈরি
  DETECTED --> PENDING_APPROVAL: plan তৈরি
  PLANNING --> PENDING_APPROVAL: plan তৈরি — অনুমোদিত প্রাথমিক অবস্থা
  PENDING_APPROVAL --> DISPATCHED: complete plan approve
  PENDING_APPROVAL --> REJECTED: শেষ pending plan reject
  REJECTED --> PENDING_APPROVAL: নতুন plan তৈরি
```

Generation allowed status: `DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `REJECTED`; অন্য যেকোনো status-এ `409 RESCUE_PLAN_ALREADY_PROCESSED`। `PLANNING`, `APPROVED`, `COMPLETED`, `CANCELLED`, `FAILED` enum-এ আছে; বর্তমান service `PLANNING`-এ আলাদা transition করে না এবং approve-এ সরাসরি `PENDING_APPROVAL → DISPATCHED` করে।

**RescuePlan ও RescueAllocation status**

```mermaid
stateDiagram-v2
  [*] --> PENDING_APPROVAL: plan generate — version 1
  PENDING_APPROVAL --> DISPATCHED: approve — complete true ও version মেলে
  PENDING_APPROVAL --> REJECTED: reject — version মেলে
```

```mermaid
stateDiagram-v2
  [*] --> PROPOSED: plan generate
  PROPOSED --> DISPATCHED: approve plan
```

Plan-এর `DISPATCHED`/`REJECTED` বর্তমান service-এ terminal; rejected plan আর approve হয় না। `APPROVED`, `FAILED`, `CANCELLED` এবং allocation-এর `RESERVED`, `CANCELLED` enum-এ সংরক্ষিত, বর্তমান flow সেগুলোতে transition করে না; `PROPOSED` allocation capacity খায় না, approval-এর পরে `DISPATCHED` capacity খায়। Plan delete হলে plan+allocation row FK cascade-এ মুছে যায়, audit থাকে।

**IdempotencyRecord lifecycle**

```mermaid
stateDiagram-v2
  [*] --> PROCESSING: একই transaction-এ claim
  PROCESSING --> COMPLETED: সব কাজ সফল ও response সংরক্ষিত
  COMPLETED --> COMPLETED: একই key + same hash replay
  PROCESSING --> [*]: rollback — uncommitted row মুছে যায়
```

একই key + ভিন্ন hash হলে transaction rollback হয়ে row আগের অবস্থাতেই থাকে (completed হলে stored ফলাফল থেকে যায়) এবং `409` + audit হয়। `FAILED` enum-এ আছে, বর্তমান কোড আলাদা `FAILED` update করে না; ব্যর্থ transaction-এর `PROCESSING` row rollback-এ মুছে যায়। এর মানে memory/restart-নির্ভরতা নেই; durable completed record-ই replay প্রতিরক্ষা।

### ৭.৩ কেন এই design প্রোটোটাইপের জন্য যথেষ্ট

- Capacity Accounting, lock, idempotency ও rescue state—সব একই PostgreSQL database-এ; তাই একাধিক process বা restart হলেও সত্য এক জায়গায় থাকে।
- Redis শুধু read cache; নষ্ট হলে সিস্টেম ধীর হয়, ভুল capacity বা ডুপ্লিকেট decision দেয় না।
- Message queue/BullMQ/Kafka নেই; synchronous core-এ দরকার নেই। ভবিষ্যতে বাস্তব external dispatch/webhook side effect এলে durable outbox patttern বিবেচনাযোগ্য, তবে বর্তমান prototype-এ সেটি scope-এর বাইরে।
- Capacity/idempotency/approval concurrency পরীক্ষা আসল PostgreSQL-এ চালানো হয়; SQLite বা in-memory mock দিয়ে নয় (বিস্তারিত section ১১-এ)।

---

## ৮. Redis, Mail, Logging ও পর্যবেক্ষণ

### ৮.১ Redis cache-এর বাস্তব নিয়ম

| বিষয়             | নিয়ম                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------- |
| Cache কী         | `coldchain:cache:v<version>:http:<originalUrl>` — query string সহ পুরো URL অংশ হিসেবে থাকে                      |
| Version কী       | `coldchain:cache:version`; সাধারণত `0` থেকে শুরু, সফল mutation ও Redis reconnect-এ `INCR`                        |
| TTL              | `REDIS_CACHE_TTL_SECONDS`, ডিফল্ট 60, অনুমোদিত 1–3600                                                            |
| কোন GET cache হয় | `/api`-র নিচে GET, কিন্তু `/api/health` নয়; `/api-docs` বা root `/health` এই middleware-এর বাইরে                 |
| Response header  | `X-Cache: HIT` (Redis থেকে), `MISS` (PostgreSQL থেকে এসে cache-এ লেখা), `BYPASS` (Redis unavailable/timeout)   |
| Error            | 4xx/5xx কখনো cache হয় না; error-এ version increment হয় না                                                      |
| Invalidation     | সফল `2xx/3xx` mutation-এ response পাঠানোর আগে version `INCR`; পুরোনো version-এর key অপ্রাসঙ্গিক                   |
| Browser cache    | সব `/api` response-তে `Cache-Control: no-store`; Redis server-side read cache, TanStack Query UI cache         |
| Redis outage     | `connectRedis` startup ব্যর্থ করে না; `disableOfflineQueue: true`; cache op timeout 1000ms; warning log ও bypass |
| RedisInsight     | Compose-এ port 8001-এ cache key দেখার UI (`http://localhost:8001`)                                             |
| Authoritative নয় | Capacity, idempotency, rescue eligibility/decision কখনো cache থেকে পড়া হয় না                                   |

### ৮.২ MailHog email — কখন যায়, কখন যায় না

দুই ধরনের email আছে; দুটোই plain-text, Nodemailer SMTP-এর মাধ্যমে local MailHog-এ যায়, `MAIL_FROM` থেকে প্রেরক এবং আলাদা configured recipient-এ প্রাপক।

| Email                                         | কখন পাঠানো হয়                                                                                  | Recipient                 | কখন পাঠানো হয় না                                                                                                   |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Booking confirmation** (`bookings.mail.ts`) | `POST /api/bookings`-এ নতুন `CONFIRMED` booking সফলভাবে commit হওয়ার পর, `created === true` হলে | `BOOKING_CONFIRMATION_TO` | Idempotent replay, rollback/error, `PATCH`, cancel, delete, seed-created path, `MAIL_ENABLED=false`                |
| **Rescue dispatch** (`rescue.mail.ts`)        | Complete rescue plan সফলভাবে `DISPATCHED` হয়ে commit হওয়ার পর, শুধু winning approve request      | `RESCUE_DISPATCH_TO`      | Reject, incomplete plan, failed validation, duplicate/stale retry, concurrent-losing approve, `MAIL_ENABLED=false` |

- `src/bootstrap/mail.ts`-এ `MAIL_ENABLED` true হলে Nodemailer transport তৈরি হয়; `SMTP_HOST`/`SMTP_PORT` Compose-এ `mailhog:1025`।
- `src/shared/mail.ts`-এর `sendMail` failure ধরে `logger.warn` লেখে ও `false` ফেরত দেয়—কখনো throw করে না, retry করে না, request ব্যর্থ করে না।
- Email response body বা HTTP status বদলায় না; service commit-এর পরে এবং response ফেরানোর আগে await করে, কিন্তু ব্যর্থতা উপেক্ষিত।
- MailHog UI `http://localhost:8025`; messages API `GET http://localhost:8025/api/v2/messages` দিয়ে পরীক্ষা করা যায়।
- কোনো external notification provider, queue বা outbox নেই; seed/`PATCH`/cancel/reject path-এ mail পাঠানো হয় না।

### ৮.৩ Logging, health ও graceful shutdown

- **Winston (`src/bootstrap/logger.ts`)**: development-এ colorized timestamped text, production-এ JSON; console transporter + `logs/error.log` (`error` level) + `logs/combined.log`। `LOG_LEVEL` দিয়ে স্তর নিয়ন্ত্রণ।
- **Request log:** প্রতিটি request-এর শেষে `METHOD originalUrl statusCode durationms` `logger.http`-এ লেখা হয় (duration মিলিসেকেন্ডে)। Start/shutdown, DB connect, Redis error/ready, mail failure, retry warning structured ভাবে log হয়।
- **কী log করা হয় না:** secret, raw credentials, DB connection string, SQL stack client-কে; error middleware unexpected error-এর stack server log-এ রাখে কিন্তু client শুধু `INTERNAL_ERROR` পায়।
- **Health:** `/health` ও `/api/health` process সচলতা; `/health/ready` PostgreSQL `SELECT 1` + Redis `PING` অবস্থা (`redis: "up" | "down"`); DB ব্যর্থ হলে 503। Redis down হলেও API read bypass করে সেবা দেয়।
- **Graceful shutdown:** `SIGINT`/`SIGTERM` পেলে HTTP server নতুন connection নেওয়া বন্ধ করে, শেষ হওয়ার পর Prisma ও Redis disconnect করে process exit করে; uncaught exception/unhandled rejection log করে proces বন্ধ করে।
- **Request limit ও security:** `express.json({ limit: '100kb' })`, Helmet security header, explicit CORS allowlist, `x-powered-by` disable। এগুলো auth-এর বিকল্প নয়—business invariant service/DB-তেই থাকে।

---

## ৯. API এন্ডপয়েন্ট ক্যাটালগ

সব endpoint `/api`-র নিচে; `/health` root-এও আছে। নিচের তালিকায় মূল কাজ, header/scope, দরকারি side effect ও প্রধান error উল্লেখ করা হলো। বিস্তারিত request/response shape-এর জন্য `skills/api-spec-writer/API.md` ও `/api-docs` দেখুন।

| Method ও path                                  | কাজ                                                                             | বিশেষ নিয়ম / side effect                                                                                                                                                        | প্রধান error                                                                                                                                                        |
| ---------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /health`, `GET /api/health`               | Process সচলতা                                                                   | `{ status: "ok", service: "rajtech-api" }`; `/api/health` cache হয় না                                                                                                           | —                                                                                                                                                                  |
| `GET /health/ready`                            | PostgreSQL ও Redis readiness                                                    | DB ব্যর্থে 503; Redis down হলে response `redis: "down"` কিন্তু 200                                                                                                                  | `DATABASE_UNAVAILABLE`                                                                                                                                             |
| `GET /api-docs`, `GET /api-docs.json`          | Swagger UI ও OpenAPI JSON                                                       | Helmet-এর আগে mount                                                                                                                                                             | —                                                                                                                                                                  |
| `GET /api/trucks`                              | Truck তালিকা; `status`, `search`, `page`, `limit`                               | Derived capacity সহ; GET cache                                                                                                                                                  | `VALIDATION_ERROR`                                                                                                                                                 |
| `POST /api/trucks`                             | Truck তৈরি                                                                      | unique truckNumber, positive capacity, valid zones; `TRUCK_CREATED` audit                                                                                                       | `VALIDATION_ERROR`, `TRUCK_NOT_ELIGIBLE` (duplicate)                                                                                                               |
| `GET /api/trucks/:truckId`                     | Truck detail ও capacity breakdown                                               | UUID param যাচাই                                                                                                                                                                | `400`, `404 NOT_FOUND`                                                                                                                                             |
| `PATCH /api/trucks/:truckId`                   | Truck/status/route/capacity/zone আংশিক edit                                     | capacity allocated-এর নিচে নয়; `null` optional field clear; `TRUCK_UPDATED`/`TRUCK_STATUS_CHANGED` audit                                                                        | `400`, `404`, `422 TRUCK_NOT_ELIGIBLE`                                                                                                                             |
| `DELETE /api/trucks/:truckId`                  | Truck ও সংশ্লিষ্ট cascade ডেটা মুছে ফেলা                                           | Transactional cascade; audit বজায়; `TRUCK_DELETED`                                                                                                                              | `400`, `404`                                                                                                                                                       |
| `POST /api/bookings`                           | Atomic split booking তৈরি                                                       | বাধ্যতামূলক `Idempotency-Key` (`BOOKING` scope); transaction+locks+idempotency; নতুন confirmed booking-এ confirmation email                                                        | `400 IDEMPOTENCY_KEY_REQUIRED/VALIDATION_ERROR`, `409 IDEMPOTENCY_KEY_REUSED/INSUFFICIENT_CAPACITY/SHIPMENT_ALREADY_BOOKED`, `422 NO_TEMPERATURE_COMPATIBLE_TRUCK` |
| `GET /api/bookings`                            | Booking তালিকা; `status`, `shipmentReference`, pagination                       | GET cache                                                                                                                                                                       | `400`                                                                                                                                                              |
| `GET /api/bookings/:bookingId`                 | Booking ও allocation detail                                                     | UUID param                                                                                                                                                                      | `400`, `404`                                                                                                                                                       |
| `PATCH /api/bookings/:bookingId`               | Active booking-এর shipment edit ও reallocation                                  | শুধু `CONFIRMED`/`DISRUPTED`; lock+transaction; failure-এ rollback; `BOOKING_UPDATED` audit; email নেই                                                                            | `400`, `404`, `409 BOOKING_NOT_EDITABLE/INSUFFICIENT_CAPACITY/SHIPMENT_ALREADY_BOOKED`, `422`                                                                      |
| `POST /api/bookings/:bookingId/cancel`         | Booking cancel ও allocation release                                             | Lock+transaction; already cancelled হলে একই response; booking/shipment `CANCELLED`; `BOOKING_CANCELLED` ও `ALLOCATION_RELEASED`; email নেই                                      | `400`, `404`                                                                                                                                                       |
| `POST /api/emergencies`                        | Emergency/IoT alert তৈরি                                                        | বাধ্যতামূলক `Idempotency-Key` (`EMERGENCY` scope); truck policy; affected snapshot; `EMERGENCY_CREATED` ও প্রয়োজনে `TRUCK_STATUS_CHANGED`; email নেই                               | `400 IDEMPOTENCY_KEY_REQUIRED/VALIDATION_ERROR`, `404`, `409 IDEMPOTENCY_KEY_REUSED`                                                                               |
| `GET /api/emergencies`                         | Emergency তালিকা; `status`, `severity`, `type`, pagination                      | Snapshot থেকে affected তথ্য                                                                                                                                                      | `400`                                                                                                                                                              |
| `GET /api/emergencies/:emergencyId`            | Emergency detail, affected cargo snapshot ও rescue plan summary                 | —                                                                                                                                                                               | `400`, `404`                                                                                                                                                       |
| `PATCH /api/emergencies/:emergencyId`          | শুধু `severity`, `description`, `observedTemp` edit                               | Emergency row lock; `null` temp clear; `EMERGENCY_UPDATED` audit                                                                                                                | `400`, `404`                                                                                                                                                       |
| `DELETE /api/emergencies/:emergencyId`         | Emergency ও তার rescue plan/allocation মুছে ফেলা                                 | Lock+cascade; `EMERGENCY_DELETED`; audit অক্ষত                                                                                                                                   | `400`, `404`                                                                                                                                                       |
| `POST /api/emergencies/:emergencyId/plan`      | Deterministic rescue plan তৈরি                                                  | Lock+transaction; planner `heuristic-v1` + triage assistant; status allowed; `PROPOSED` allocation; capacity reserve করে না; `RESCUE_PLAN_GENERATED` audit                      | `400`, `404`, `409 RESCUE_PLAN_ALREADY_PROCESSED`                                                                                                                  |
| `GET /api/emergencies/:emergencyId/plans`      | ওই emergency-র plan history                                                     | —                                                                                                                                                                               | `400`, `404`                                                                                                                                                       |
| `GET /api/rescue-plans/:rescuePlanId`          | Plan detail, candidate/explanation, assistant                                   | —                                                                                                                                                                               | `400`, `404`                                                                                                                                                       |
| `DELETE /api/rescue-plans/:rescuePlanId`       | Plan ও তার allocation মুছে ফেলা                                                  | Emergency row lock; FK cascade; `RESCUE_PLAN_DELETED`; capacity/allocation বাড়তি পরিবর্তন নয়                                                                                     | `400`, `404`                                                                                                                                                       |
| `POST /api/rescue-plans/:rescuePlanId/approve` | Complete pending plan approve                                                   | `{ expectedVersion, dispatcher }`; emergency lock, conditional version update, truck lock+revalidation, source transfer/destination dispatch, audit, post-commit dispatch email | `400`, `404`, `409 RESCUE_PLAN_ALREADY_PROCESSED/RESCUE_CAPACITY_CHANGED`, `422 TRUCK_NOT_ELIGIBLE`                                                                |
| `POST /api/rescue-plans/:rescuePlanId/reject`  | Pending plan reject                                                             | `{ expectedVersion, dispatcher, reason }`; emergency lock, conditional update, audit, প্রয়োজনে emergency `REJECTED`; email নেই                                                   | `400`, `404`, `409 RESCUE_PLAN_ALREADY_PROCESSED`                                                                                                                  |
| `GET /api/search?q=<term>`                     | Grouped global search                                                           | `q` ১–১০০; প্রতিটি group সর্বোচ্চ ৫; unknown query param বাতিল; GET cache                                                                                                          | `400 VALIDATION_ERROR`                                                                                                                                             |
| `GET /api/audit-logs`                          | Audit তালিকা; `entityType`, `entityId`, `action`, `from`, `to`, `page`, `limit` | Read-only, append-only                                                                                                                                                          | `400`                                                                                                                                                              |
| `GET /api/dashboard/overview`                  | ডেটাবেস থেকে হিসাব করা KPI overview                                             | ৮টি field; GET cache                                                                                                                                                            | —                                                                                                                                                                  |

**Cache ও mutation-এর সম্পর্ক:** উপরের সব `GET /api/...` ( `/api/health` ছাড়া) Redis read cache-এর আওতায়; যেকোনো সফল `POST/PATCH/DELETE` `/api/...` response-এর আগে cache version বাড়ায়। এ কারণেই UI mutation-এর পর refetch করলে নতুন মান আসে; UI query invalidation আর backend Redis invalidation একে অপরের বিকল্প নয়—দুই স্তর আলাদা।

---

## ১০. ব্যাকএন্ড টার্ম গ্লসারি (বাংলা ব্যাখ্যা)

এই তালিকাগুলো এই ডকুমেন্ট ও প্রকল্পে ব্যবহৃত প্রায় প্রতিটি প্রযুক্তি, ডোমেইন, ডেটাবেস, কনকারেন্সি, ক্যাশ, মেইল, planner ও অ্যাসাইনমেন্ট-সংশ্লিষ্ট শব্দ বাংলায় ব্যাখ্যা করে। একই শব্দ frontend ডকুমেন্টেও একই অর্থে ব্যবহৃত হয়েছে।

### ১০.১ অ্যাসাইনমেন্ট, প্রোডাক্ট ও ডোমেইন পরিভাষা

| টার্ম                                                  | বাংলা ব্যাখ্যা                                                                                                                                    | এই প্রজেক্টে কোথায়                                               |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| **RajTech first-round scenario-based assignment**     | RajTech-এর প্রথম রাউন্ডের পরিস্থিতি-ভিত্তিক প্রযুক্তিগত অ্যাসাইনমেন্ট; client brief থেকে সিস্টেম ডিজাইন ও working prototype বানাতে হয়।                    | `rajtech-assignments/technical_assignment_brief.md`            |
| **B2B cold-chain**                                    | ব্যবসা-থেকে-ব্যবসায়ী ঠান্ডা-শৃঙ্খল পরিবহন; ওষুধ, সামুদ্রিক খাদ্য ও পচনশীল খাদ্য নির্দিষ্ট তাপমাত্রায় পরিবহন হয়।                                              | পুরো ColdChain Pro ধারণা                                        |
| **Cold-chain cargo capacity**                         | ঠান্ডা-শৃঙ্খলের কার্গো ধরে রাখার মোট সক্ষমতা; এখানে pallet সংখ্যায় হিসাব হয়।                                                                          | Truck capacity, booking, dashboard                             |
| **Cargo**                                             | পরিবহন করা পণ্য/মাল; shipment ও allocation-এর সঙ্গে সম্পর্কিত।                                                                                      | Shipment, affected cargo                                       |
| **Shipment**                                          | পরিবহনের মালের চাহিদা-রেকর্ড: unique reference, pallet count, required temperature range, origin/destination, urgency ও deadline।                | `Shipment` model, booking form                                 |
| **Pallet**                                            | কার্গো রাখার একটি একক বা ট্রাকের একটি স্লট; capacity, allocation ও planner-এর হিসাবের একক। **Palette নয়।**                                         | `palletCount`, `totalCapacity`, `proposedPallets`              |
| **Pallet slot**                                       | ট্রাকে একটি pallet-এর জন্য নির্ধারিত জায়গা; মোট স্লট থেকে allocated বাদ দিলে available স্লট হয়।                                                      | Truck capacity breakdown, booking/rescue allocation            |
| **Refrigerated truck**                                | তাপমাত্রা নিয়ন্ত্রণ করার যন্ত্রযুক্ত পরিবহন; এখানে `Truck` model ও `temperatureZones`।                                                                 | `/trucks`, `Truck`, planner candidate                          |
| **Temperature-controlled**                            | নির্দিষ্ট তাপমাত্রা সীমার মধ্যে রাখা পরিবহন/সংরক্ষণ।                                                                                                 | Temperature zone ও required range যাচাই                        |
| **Temperature zone**                                  | Truck যে সর্বনিম্ন ও সর্বোচ্চ Celsius তাপমাত্রা ধরে রাখতে পারে (`minTemp..maxTemp`)।                                                                 | `TruckTemperatureZone`; `zonesCoverRange`                      |
| **Required temperature range**                        | Shipment যে সীমার মধ্যে থাকা দরকার (`requiredMinTemp..requiredMaxTemp`); truck-এর একটি zone পুরো সীমাটি ঢাকতে হবে।                                | Booking, emergency snapshot, planner                           |
| **Frozen / chilled / ambient**                        | হিমায়িত (প্রায় `-20°C`), ঠান্ডা (প্রায় `2–8°C`) ও পরিবেষ্টিত (প্রায় `15–25°C`) শ্রেণি। Seed-এ `TRUCK-001`/`003` frozen এবং `TRUCK-002`/`004` chilled। | Seed fleet, dashboard temperature bucket                       |
| **Origin / destination / hub**                        | যাত্রার শুরু, গন্তব্য ও আঞ্চলিক পরিবহন কেন্দ্র।                                                                                                         | Truck route, shipment origin/destination, planner route policy |
| **Route compatibility**                               | Rescue-এ candidate truck-এর route affected truck-এর origin ও destination-এর সঙ্গে মেলে কি না; না মিললে candidate বাতিল, data না থাকলে neutral।   | `rescue.planner.ts` `evaluateRoutePolicy`                      |
| **Coordinates / latitude / longitude**                | Truck-এর ভৌগোলিক অবস্থান; distance ও ETA হিসাবে ব্যবহৃত Decimal মান।                                                                               | `Truck.latitude`, `longitude`, Haversine                       |
| **Capacity / `totalCapacity`**                        | একটি Truck মোট কত pallet নিতে পারবে তার positive integer সংখ্যা।                                                                                 | `Truck.totalCapacity`; CHECK constraint                        |
| **Allocated pallets**                                 | বর্তমানে capacity দখল করা pallet—active booking allocation + active rescue allocation-এর যোগ।                                                    | `getTruckAllocatedPallets`, `allocatedPallets`                 |
| **Available pallets**                                 | `max(0, totalCapacity − allocatedPallets)`; server হিসাব করে, কখনো database-এ আলাদা column হিসেবে রাখা হয় না।                                   | `availablePallets`, planner capacity check                     |
| **Derived capacity**                                  | Allocation row থেকে প্রতিবার হিসাব করা capacity; mutable `availableCapacity` source of truth নেই।                                                | `src/shared/capacity.ts`                                       |
| **Allocation**                                        | একটি shipment-এর নির্দিষ্ট পরিমাণ pallet নির্দিষ্ট truck-এ বরাদ্দের রেকর্ড।                                                                           | `BookingAllocation`, `RescueAllocation`                        |
| **Booking**                                           | Shipment পরিবহনের নিশ্চিতকরণ রেকর্ড; এক বা একাধিক truck allocation থাকতে পারে।                                                                    | `Booking`, `/api/bookings`                                     |
| **Split booking**                                     | একটি shipment-এর pallet একাধিক truck-এ ভাগ করে বুকিং; যেমন ৪+৩ খালি স্লটে ৬ pallet → ৪+২।                                                         | `allocatePalletsDeterministic`                                 |
| **Atomic booking**                                    | হয় সব pallet বরাদ্দ হবে, নয়তো কিছুই হবে না; আংশিক সফল risultato কখনো নয়।                                                                          | Booking service transaction                                    |
| **Atomic rollback**                                   | Transaction-এর কোনো ধাপ ব্যর্থ হলে আগের সব পরিবর্তন বাতিল হয়ে শূন্য/পূর্বাবস্থায় ফেরা।                                                                  | `prisma.$transaction` failure handling                         |
| **Overselling**                                       | Truck-এর মোট capacity-র বেশি pallet বিক্রি/বরাদ্দ হয়ে যাওয়া; row lock ও পুনঃহিসাব দিয়ে আটকানো।                                                     | Concurrency policy, last-slot test                             |
| **Flash-surge overselling**                           | হঠাৎ বিপুল অনুরোধের সময় overselling; assignment-এর মূল সমস্যা।                                                                                      | Assignment brief, booking locks                                |
| **Split-shipment deadlock**                           | Split booking-এর একাংশ সফল হয়ে বাকি অংশ আটকে থাকা; atomic transaction এর সমাধান।                                                                | Booking flow, rollback                                         |
| **Concurrency**                                       | একই সময়ে একাধিক অনুরোধ একই resource-এ কাজ করা।                                                                                                   | Row locks, version, idempotency                                |
| **Race condition**                                    | দুই অনুরোধেরTiming-এর উপর নির্ভর করে ভিন্ন/ভুল ফল আসা; lock ও conditional update দিয়ে নিয়ন্ত্রিত।                                                      | Last-slot booking, conflicting approval                        |
| **Last-slot booking**                                 | একটি truck-এর শেষ কয়েকটি খালি স্লটের জন্য একসঙ্গে একাধিক booking আসা; এখানে ঠিক একটি সফল হয়।                                                       | `bookings` concurrency/stress tests                            |
| **Duplicate webhook / retry storm**                   | একই বাহ্যিক অনুরোধ (webhook/IoT alert) বারবার আসা; durable idempotency দিয়ে একটি কাজই নিশ্চিত হয়।                                                  | `IdempotencyRecord` (`BOOKING`, `EMERGENCY`)                   |
| **Idempotency**                                       | একই লজিক্যাল অনুরোধ একবারের বেশি পাঠালেও ফল একই থাকা; দ্বিতীয়বার নতুন কাজ না হওয়া।                                                                  | Booking ও emergency create                                     |
| **`Idempotency-Key`**                                 | একই লজিক্যাল অনুরোধ চিনে রাখার client-দেওয়া key; header-এ আসে, ১–২০০ অক্ষর, trim করা।                                                              | `POST /api/bookings`, `POST /api/emergencies`                  |
| **Idempotent replay**                                 | একই scope, key ও canonical payload আবার এলে সংরক্ষিত response ফেরত; নতুন record/status/audit/email নয়।                                            | `IdempotencyRecord.status = COMPLETED`                         |
| **Key reuse / `IDEMPOTENCY_KEY_REUSED`**              | একই key ভিন্ন payload-এ ব্যবহার করলে `409` conflict ও `IDEMPOTENCY_CONFLICT` audit।                                                               | `idempotencyStore`, service catch block                        |
| **Canonical request hash**                            | অনুরোধের field-এর ক্রম নির্বিশেষে একই payload-কে একই SHA-256 hash বানানোর নির্ধারিত পদ্ধতি।                                                          | `canonicalizeRequest`, `hashRequest`                           |
| **Emergency**                                         | Truck বা shipment-এর বিরূপ ঘটনা, যেমন cooling failure বা temperature breach।                                                                     | `Emergency`, `/api/emergencies`                                |
| **Emergency status policy**                           | ঘটনার ধরন অনুযায়ী truck-এর অবস্থা: `COOLING_FAILURE → OUT_OF_SERVICE`, `TEMPERATURE_BREACH → MAINTENANCE`।                                        | `EMERGENCY_TRUCK_STATUS_POLICY`                                |
| **Cooling failure (`COOLING_FAILURE`)**               | Truck-এর রেফ্রিজারেশন/কুলিং নষ্ট হওয়া; result truck `OUT_OF_SERVICE`, rescue candidate নয়।                                                         | Emergency type, planner filter                                 |
| **Temperature breach (`TEMPERATURE_BREACH`)**         | তাপমাত্রা অনুমোদিত সীমার বাইরে যাওয়া; result truck `MAINTENANCE`।                                                                                 | Emergency type, seed `TRUCK-002`                               |
| **Affected cargo / affected shipments**               | Emergency-তে ক্ষতিগ্রস্ত shipment ও pallet পরিমাণ।                                                                                                 | `affectedShipments` snapshot                                   |
| **Snapshot**                                          | নির্দিষ্ট সময়ে নেওয়া ডেটার অপরিবর্তনীয় কপি; এখানে emergency creation-এর affected cargo।                                                            | `Emergency.affectedShipments` JSONB                            |
| **Emergency snapshot durability**                     | Emergency তৈরির সময় ধরা affected shipment পরবর্তী allocation পরিবর্তনেও বদলায় না; list/detail একই snapshot দেখায়।                                 | `0002_emergency_affected_shipments` migration, service         |
| **Rescue plan**                                       | Affected cargo-কে compatible truck(গুলি)-এ সরানোর প্রস্তাব; approve পর্যন্ত এটি শুধু পরামর্শ/প্রস্তাব।                                                    | `RescuePlan`, `/api/emergencies/:emergencyId/plan`             |
| **Rescue allocation**                                 | Rescue plan-এর অধীনে নির্দিষ্ট truck ও shipment-এর জন্য প্রস্তাবিত/পাঠানো pallet।                                                                    | `RescueAllocation`                                             |
| **Source allocation**                                 | যে `BookingAllocation` থেকে pallet rescue-এ সরানো হবে; `RescueAllocation.sourceAllocationId`।                                                   | Approval validation, transfer logic                            |
| **Triage bottleneck**                                 | Emergency-তে উপযুক্ত truck বেছে নিতে দেরি হওয়া; planner দ্রুত ও নির্ভরযোগ্য প্রস্তাব দেয়।                                                               | Planner, assignment problem                                    |
| **Eligibility filter / eligible candidate**           | Hard নিয়ম পাস করা candidate truck; শুধু এদের score হয়।                                                                                            | `rescue.planner.ts`-এর Stage A                                 |
| **Ineligible / rejected candidate**                   | Hard নিয়ম ব্যর্থ হওয়া candidate; কারণসহ `rejectedCandidates`-এ থাকে।                                                                              | Plan response, UI rejected list                                |
| **Deterministic**                                     | একই ইনপুটে সবসময় একই ফল, একই ক্রম ও একই হিসাব আসে।                                                                                                | Planner scoring, allocation, sort order                        |
| **Heuristic planner**                                 | নিয়মভিত্তিক বাস্তবসম্মত অনুমান—trained AI model নয়; এখানে `heuristic-v1`।                                                                           | `PLANNER_VERSION`, assignment brief                            |
| **Planner weights**                                   | Score-এর factor-ভিত্তিক অংশ: distance 40, ETA 30, capacity fit 20, route compatibility 10।                                                       | `PLANNER_WEIGHTS`                                              |
| **Distance score**                                    | Haversine দূরত্ব ০–৫০০ কিমি ধরে normalize করা ০–১০০ মান; ৫০০ কিমি বা বেশি হলে ০-এর দিকে।                                                          | `buildRescuePlanDraft`                                         |
| **ETA score**                                         | Straight-line distance থেকে ৬০ কিমি/ঘণ্টা ধরে minutes বের করে ৩০০ মিনিট ভিত্তিতে normalize করা মান; live traffic নয়।                              | `ETA_DECAY_MINUTES`, `AVERAGE_SPEED_KMH`                       |
| **Capacity fit score**                                | Candidate-এর `availablePallets / totalAffectedPallets × 100` (০–১০০-এ clamp)।                                                                   | Planner scoring                                                |
| **Route compatibility score**                         | Route data থাকলে মিললে 100; route data না থাকলে neutral 50।                                                                                     | Planner route policy                                           |
| **Neutral fallback (score 50)**                       | তথ্য না থাকলে জোর করে অনুমান না করে নিরপেক্ষ ৫০ স্কোর ও `limitations`-এ সীমাবদ্ধতা জানানো।                                                           | Missing location/route handling                                |
| **Tie-break**                                         | Equal score হলে নির্দিষ্ট নিয়মে ক্রম ঠিক করা: available pallets DESC, তারপর truck ID ASC।                                                          | Planner candidate sort                                         |
| **Proposed pallets**                                  | Plan-এ কোনো candidate truck-এ সরানোর জন্য প্রস্তাবিত pallet সংখ্যা।                                                                                 | `RescueAllocation.palletCount`, candidate list                 |
| **Complete rescue**                                   | সব affected pallet candidate-এ কভার হয়েছে (`uncoveredPallets === 0`)।                                                                           | `complete: true`, approve precondition                         |
| **Incomplete rescue**                                 | কিছু affected pallet কভার হয়নি; plan persist হয় কিন্তু approve করা যায় না।                                                                         | `complete: false`, `422 TRUCK_NOT_ELIGIBLE`                    |
| **Limitations**                                       | Planner যে তথ্য/সুবিধা নেই তা খোলাখুলি জানানো, যেমন live traffic নেই বা location missing।                                                          | Plan explanation, UI notes                                     |
| **Triage assistant**                                  | Planner-এর ফল বুঝতে সাহায্য করা স্থানীয়, rule-based, offline assistance layer; সিদ্ধান্ত বদলাতে পারে না।                                             | `rescue.triage.ts`, `localTriageAssistant`                     |
| **AI-assisted / advisory**                            | সিদ্ধান্ত-support হিসেবে সাহায্য করে, কিন্তু authoritative নিয়ম নয়; dispatcher CFO/approval লাগে।                                                    | `local-heuristic`, `local-triage-v1`                           |
| **No paid API / external LLM**                        | এই প্রজেক্টে কোনো paid AI API বা বাইরের LLM নেই; planner/triage সম্পূর্ণ local।                                                                      | `rescue.planner.ts`, `rescue.triage.ts`                        |
| **Dispatcher / approver**                             | Operations console-এর ব্যবহারকারী যিনি plan approve/reject করেন; তাঁর নাম audit actor হয়।                                                         | `dispatcher`, approve/reject                                   |
| **Conflicting dispatcher override**                   | দুই manager একই সময়ে competing plan approve/override করা; একজনেরই জেতার নিয়ম।                                                                    | Emergency lock + version conditional update                    |
| **Approve / dispatch**                                | Complete pending plan-কে `DISPATCHED` করা; source allocation transfer + destination capacity + audit + email।                                   | Approve transaction                                            |
| **Reject**                                            | Pending plan কারণসহ `REJECTED` করা; আর approve করা যায় না, email/allocation হয় না।                                                              | Reject service                                                 |
| **Version / `expectedVersion`**                       | Plan-এর সংস্করণ সংখ্যা; stale decision আটকাতে client বর্তমান version পাঠায়, DB শর্ত মেলায়।                                                          | `RescuePlan.version`, approve/reject body                      |
| **Optimistic concurrency**                            | Lock করে না ধরে version মিলিয়ে conditional update; কেউ বদলে ফেললে update ব্যর্থ হয়।                                                               | `transitionPendingPlan`                                        |
| **Double-counting**                                   | একই pallet উৎস ও গন্তব্য দুই জায়গায় capacity হিসেবে ধরা; approval একই transaction-এ উৎস কমায় ও গন্তব্য বাড়ায়।                                        | Capacity accounting, approval                                  |
| **Double-dispatch**                                   | একই rescue plan/emergency দুইবার dispatch হয়ে যাওয়া; idempotent state transition ও email policy আটকায়।                                           | Approve/reject flow, mail rules                                |
| **Audit trail / audit log**                           | কোনো কিছু বদলানোর দায় ও ইতিহাসের append-only রেকর্ড; কে, কী, কোন entity, কখন।                                                                     | `AuditLog`, `/api/audit-logs`                                  |
| **Append-only**                                       | পুরোনো রেকর্ড বদলানো/মোছা হয় না; শুধু নতুন লেখা যোগ হয়।                                                                                              | Audit model ও service; cascade-এ সুরক্ষিত                        |
| **Actor / action / entityType / entityId / metadata** | Audit entry-র উপাদান: কে করল, কী করল, কোন ধরনের কোন রেকর্ড, অতিরিক্ত নিরাপদ প্রসঙ্গ।                                                                | `AuditLog` fields                                              |
| **Zero-spoilage**                                     | ঠান্ডা-শৃঙ্খল না ভেঙে কার্গো নষ্ট হওয়া কমানো/শূন্য করার লক্ষ্য।                                                                                          | Product value proposition                                      |
| **Sub-minute disruption recovery**                    | Disruption-এর পর এক মিনিটেরও কম সময়ে rescue plan/decision; prototype-এ planner ও approval দ্রুত ও deterministic।                                  | Rescue feature                                                 |
| **Seed**                                              | Demo/পরীক্ষার জন্য নির্দিষ্ট, পুনরাবৃত্তিযোগ্য প্রাথমিক ডেটা; `upsert` দিয়ে idempotent।                                                                  | `src/seed/seed.ts`, `pnpm db:seed`                             |
| **Seed scenario**                                     | Assignment-এর A–G দৃশ্য: split, rollback, last-slot, replay, misuse, cooling rescue, conflict approval।                                           | Seed ও integration tests; section ১১                           |
| **Authentication / JWT / RBAC (out of scope)**        | Login/signup, token-based auth ও role permission—assignment অনুযায়ী এই prototype-এ নেই।                                                          | Scope boundary; backend-এ কোনো auth middleware নয়              |
| **No external integration**                           | বাস্তব ERP/IoT/GPS/পেমেন্ট/বাহ্যিক notification provider নেই; শুধু local MailHog।                                                                    | Scope boundary, `INTEGRATIONS.md`                              |
| **Single-command Docker execution**                   | `git pull`-এর পর এক কমান্ডে পুরো সিস্টেম চালু: `docker compose up --build`।                                                                         | Root README ও Compose                                          |
| **Original AI agent log**                             | জমা দেওয়ার জন্য AI agent-এর আসল prompt/command-এর অপরিবর্তিত রেকর্ড; এই ডকুমেন্ট তা বদলায় না।                                                        | `git-log.md`                                                   |
| **Public repository / README**                        | জমা দেওয়ার জন্য শুধু public GitHub link, README-তে single Docker command ও AI tool তালিকা।                                                         | Assignment submission rules                                    |

### ১০.২ Runtime, HTTP, API ও Code Architecture

| টার্ম                                   | বাংলা ব্যাখ্যা                                                                                                    | এই প্রজেক্টে কোথায়                                                                                 |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| **Node.js**                            | Browser-এর বাইরে JavaScript/TypeScript চালানোর runtime; এখানে `node:22-alpine` image ও engines `>=20`।          | Backend runtime, Dockerfile                                                                      |
| **Express 5**                          | Node.js HTTP server framework; route, middleware ও centralized error handling।                                  | `src/app.ts`, feature routers                                                                    |
| **TypeScript**                         | JavaScript-এ static type যোগ করা ভাষা; compile-time-এ ভুল shape ধরে।                                             | সব backend `.ts`                                                                                 |
| **Strict mode**                        | কঠোর type checking; implicit `any`/null ভুল ধরে।                                                                 | `tsconfig.json`, সব app/test                                                                     |
| **ESM**                                | আধুনিক JavaScript module system (`import`/`export`); `package.json`-এ `"type": "module"`, import-এ `.js` suffix। | Source, build, tsup                                                                              |
| **Modular monolith**                   | একটি deployable backend, কিন্তু ভেতরে feature-ভিত্তিক আলাদা মডিউল; microservice নয়।                                | `src/features/*`                                                                                 |
| **Feature module**                     | নির্দিষ্ট domain-এর router/controller/service/model/validation/types একসঙ্গে রাখা ফোল্ডার।                          | `features/trucks`, `bookings`, `emergencies`, `rescue`, `audit`, `dashboard`, `search`, `health` |
| **Router (`*.router.ts`)**             | HTTP method ও path-কে controller-এর সঙ্গে যুক্ত করার একমাত্র জায়গা।                                                 | প্রতিটি feature-এ                                                                                 |
| **Controller**                         | পাতলা HTTP স্তর: param/query/body নেওয়া, Zod চালানো, service ডাকা, envelope পাঠানো।                              | `*.controller.ts`                                                                                |
| **Validation (`*.validation.ts`)**     | Zod schema; HTTP boundary-তে ইনপুট যাচাই ও unknown field বাতিল।                                                  | প্রতিটি feature-এর schema                                                                         |
| **Service**                            | Business rule, transaction, lock, idempotency, planner, audit-এর মালিক; controller-এর চেয়ে এখানেই আসল যুক্তি।     | `*.service.ts`                                                                                   |
| **Model**                              | Prisma query/data access স্তর; পুনঃব্যবহারযোগ্য DB query এখানে।                                                     | `*.model.ts`                                                                                     |
| **Middleware**                         | Express-এ request/response-এর মাঝখানে চলা ফাংশন; logging, security, cache, error ইত্যাদি।                        | `src/app.ts`, `shared/`, `bootstrap/`                                                            |
| **`asyncHandler`**                     | Async controller-এর rejected Promise-কে Express error middleware-এ পৌঁছানোর wrapper।                             | `src/shared/async.ts`, সব controller                                                             |
| **Zod**                                | Runtime schema validation library; input type ও business boundary যাচাই।                                        | `*.validation.ts`, `env.ts`                                                                      |
| **Validation error (`ZodError`)**      | Schema না মিললে `400 VALIDATION_ERROR`; বিস্তারিত `details`-এ থাকে।                                              | `errorHandler`                                                                                   |
| **Unknown field rejection**            | অনুরোধে অতিরিক্ত/অজানা field থাকলে schema বাতিল করে—client ভুল বোঝা ধরা পড়ে।                                       | Zod object `.strict()` / schema নিয়ম                                                             |
| **Success envelope**                   | সফল response-এর ধাঁচ: `{ data, meta? }`।                                                                         | `src/shared/http.ts`                                                                             |
| **Error envelope**                     | ব্যর্থ response-এর ধাঁচ: `{ error: { code, message, details } }`।                                                  | `src/shared/error.ts`                                                                            |
| **`AppError` / `appError`**            | Typed business error class; code থেকে HTTP status ও তার message নির্ধারিত হয়।                                    | `src/shared/error.ts`                                                                            |
| **`errorHandler`**                     | একমাত্র error middleware; `AppError`, `ZodError`, malformed JSON ও unexpected error ম্যাপ করে।                    | `src/app.ts`, `shared/error.ts`                                                                  |
| **`notFoundHandler`**                  | অজানা route-এ `404 NOT_FOUND` দেয়।                                                                              | `src/shared/error.ts`                                                                            |
| **HTTP status 200 / 201**              | সফল read/action 200; নতুন resource created 201।                                                                  | GET/POST controller                                                                              |
| **HTTP status 400**                    | Invalid request/JSON/header/query/param বা Zod failure।                                                         | Validation, missing key                                                                          |
| **HTTP status 404**                    | Resource/route নেই।                                                                                             | `NOT_FOUND`                                                                                      |
| **HTTP status 409**                    | Capacity, idempotency, shipment বা plan state conflict।                                                         | Business conflict errors                                                                         |
| **HTTP status 422**                    | অনুরোধ সঠিক কিন্তু business rule ভঙ্গ; যেমন truck eligibility বা incomplete plan approve।                           | `TRUCK_NOT_ELIGIBLE`, `NO_TEMPERATURE_COMPATIBLE_TRUCK`                                          |
| **HTTP status 500 / 503**              | অপ্রত্যাশিত server failure / dependency (DB) unavailable।                                                         | `INTERNAL_ERROR`, `DATABASE_UNAVAILABLE`                                                         |
| **HTTP status 501**                    | Scaffold-only `NOT_IMPLEMENTED`; বর্তমান implemented API-তে ব্যবহার হয় না।                                        | `error.ts` code map                                                                              |
| **REST API**                           | Resource ও HTTP method-ভিত্তিক API নকশা; এখানে `/api/trucks`, `/api/bookings` ইত্যাদি।                            | `src/features` routes                                                                            |
| **Endpoint**                           | Method ও path-এর সমন্বয়, যেমন `POST /api/bookings`।                                                              | section 9 catalogue                                                                              |
| **JSON**                               | অনুরোধ/response-র data format; `application/json`।                                                               | সব API                                                                                           |
| **Header**                             | HTTP অনুরোধ/উত্তরের মেটাডেটা; এখানে `Idempotency-Key`, `X-Cache`, `Cache-Control`।                                | `shared/request.ts`, app middleware                                                              |
| **UUID**                               | অনন্য 128-bit identifier; সব primary key ও URL param UUID হিসেবে যাচাই হয়।                                       | Prisma `@db.Uuid`, Zod param schema                                                              |
| **ISO 8601 UTC**                       | তারিখ-সময়ের internacional মান, যেমন `2026-12-26T12:00:00.000Z`; response-এ ISO string।                          | Timestamps, deadline                                                                             |
| **Celsius**                            | তাপমাত্রার একক; negative মান সম্ভব (`-25` ইত্যাদি)।                                                                | Temperature zone/shipment/observedTemp                                                           |
| **Pagination**                         | বড় list ছোট page-এ ভাগ করা; `page` ≥1, limit ডিফল্ট 20 সর্বোচ্চ 100; `meta` page/limit/total দেয়।                  | List endpoints, `shared/pagination.ts`                                                           |
| **Query parameters**                   | URL-এর `?status=...&page=...` filter/option; Zod query schema দিয়ে যাচাই।                                       | List/filter/audit/search                                                                         |
| **Payload limit**                      | অনুরোধ body-র সর্বোচ্চ আকার; এখানে `100kb`; বড় হলে reject।                                                         | `express.json({ limit: "100kb" })`                                                               |
| **CORS**                               | Browser-কে অন্য origin থেকে API পড়ার অনুমোদন; `CORS_ORIGIN` allowlist ও `X-Cache` exposed।                        | `src/app.ts`                                                                                     |
| **Helmet**                             | HTTP security header বসানোর Express middleware; Swagger-এর আগে নয়, পরে mount করা।                               | `src/app.ts`                                                                                     |
| **No-store (`Cache-Control`)**         | ব্রাউজার যেন API response স্থায়ীভাবে cache না করে; সব `/api` response-এ এই header থাকে।                           | `src/app.ts`                                                                                     |
| **No authentication / trust boundary** | Login/JWT/RBAC নেই; UI-কে বিশ্বাস করা হয় না, critical মান server-এ পুনঃহিসাব হয়।                                  | Scope, service rules                                                                             |
| **Swagger UI**                         | `/api-docs`-এ interactive API ডকুমেন্টেশন দেখানোর interface।                                                      | `src/docs/swagger.ts`                                                                            |
| **OpenAPI 3.0.3**                      | API contract-এর machine-readable specification; `/api-docs.json`-এ পাওয়া যায়।                                   | `src/docs/openapi.ts`                                                                            |
| **Prisma**                             | Type-safe ORM; schema থেকে client তৈরি, query ও interactive transaction দেয়।                                    | `prisma/schema.prisma`, models/services                                                          |
| **`tsup`**                             | TypeScript bundle tool; server ও seed `dist/`-এ বানায়।                                                          | `pnpm build`, Dockerfile                                                                         |
| **`tsx` / `tsx watch`**                | TypeScript সরাসরি চালানোর runner; dev server watch mode।                                                        | `pnpm dev`                                                                                       |
| **`dotenv`**                           | `.env` ফাইল থেকে পরিবেশ variable প্রসেসে লোড করে।                                                                | `bootstrap/env.ts`                                                                               |
| **`pnpm` script**                      | Dependency manager ও script runner; `dev`, `build`, `test`, `check` ইত্যাদি।                                     | `backend/package.json`                                                                           |
| **`typecheck`**                        | `tsc --noEmit` দিয়ে type error খোঁজা।                                                                            | `pnpm typecheck`                                                                                 |
| **`format:check`**                     | Prettier ফরম্যাট যাচাই।                                                                                          | `pnpm format:check`                                                                              |
| **`build`**                            | Production compiled/bundled output তৈরি।                                                                        | `pnpm build`                                                                                     |
| **`check`**                            | `typecheck + format:check + test`; build নয়, তাই আলাদা `pnpm build` দরকার।                                      | `backend/package.json`                                                                           |

### ১০.৩ Database, Transaction, Lock ও Consistency

| টার্ম                                         | বাংলা ব্যাখ্যা                                                                                                                            | এই প্রজেক্টে কোথায়                                                                 |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| **PostgreSQL 16**                            | শক্তিশালী relational database; এখানে transactions, row locks, constraints, partial unique index ও JSONB আছে।                             | `db` container; সব authoritative state                                           |
| **Relational database**                      | Table, row, primary/foreign key ও constraint-ভিত্তিক ডেটাবেস।                                                                            | PostgreSQL schema                                                                |
| **ORM (Prisma)**                             | Object-Relational Mapping; TypeScript code দিয়ে database query/transaction।                                                             | `*.model.ts`, services                                                           |
| **Schema (`prisma/schema.prisma`)**          | Model, field, relation ও enum-এর সংজ্ঞা; migration-এর উৎস।                                                                               | `backend/prisma/schema.prisma`                                                   |
| **Migration**                                | Schema পরিবর্তনকে versioned SQL ধাপে প্রয়োগ; এখানে `0001`, `0002`, `0003`।                                                                | `prisma/migrations/`, `prisma:deploy`                                            |
| **`prisma migrate deploy`**                  | Already তৈরি migration production/container-এ apply করে।                                                                                | Dev Dockerfile CMD, entrypoint                                                   |
| **`prisma migrate dev`**                     | Local development-এ migration তৈরি/apply করে।                                                                                           | `pnpm prisma:migrate`                                                            |
| **Seed / idempotent seed**                   | Deterministic demo data; বারবার চালালেও একই ফল/state, `upsert`/fixed ID দিয়ে।                                                           | `src/seed/seed.ts`, `pnpm db:seed`                                               |
| **Table / row / column**                     | Table হলো row-এর সংগ্রহ; row একটি record; column একটি field।                                                                             | সব Prisma model                                                                  |
| **Primary key (PK)**                         | প্রতিটি row-এর অনন্য পরিচয়; এখানে প্রায় সব `id` UUID।                                                                                      | `@id @default(uuid())`                                                           |
| **Foreign key (FK)**                         | এক table-এর row অন্য table-এর row দেখায়; delete/update আচরণ নির্দিষ্ট।                                                                     | Prisma relation fields                                                           |
| **Unique constraint**                        | নির্দিষ্ট column/combination-এ ডুপ্লিকেট নিষিদ্ধ; যেমন `Truck.truckNumber`, `IdempotencyRecord(scope,key)`।                                  | schema/migrations                                                                |
| **Partial unique index**                     | শর্তযুক্ত unique index; শুধু নির্দিষ্ট status-এ uniqueness প্রয়োগ করে।                                                                          | `Booking_one_active_per_shipment_idx`, `RescuePlan_one_active_per_emergency_idx` |
| **Index**                                    | খোঁজা দ্রুত করার database structure; filter/join-এ ব্যবহৃত column-এ যুক্ত।                                                                     | schema ও migration-এর index তালিকা                                               |
| **CHECK constraint**                         | column-এর মানের নিয়ম; ভাঙলে database নিজেই reject করে।                                                                                  | capacity/pallet positive, temp range, lat/lng, version                           |
| **UUID**                                     | বিশ্ব-অনন্য 128-bit ID; সব entity ID-তে ব্যবহৃত।                                                                                            | schema fields                                                                    |
| **`timestamptz`**                            | Timezone সহ PostgreSQL timestamp;এখানে `timestamptz(6)`।                                                                                | createdAt/updatedAt/releasedAt                                                   |
| **`Decimal`**                                | সঠিক দশমিক মান; temperature `Decimal(5,2)`, coords `Decimal(9,6)`।                                                                      | Temperature/coordinates                                                          |
| **`JSONB`**                                  | PostgreSQL binary JSON column; structured snapshot/explanation/metadata।                                                                | `affectedShipments`, `explanation`, `metadata`, `response`                       |
| **Enum**                                     | নির্দিষ্ট অনুমোদিত মানের তালিকা; PostgreSQL enum হিসেবে সংরক্ষিত।                                                                           | status/type/scope/severity                                                       |
| **Relation / one-to-many / many-to-many**    | Model-এর মধ্যে সংযোগ; যেমন একটি Truck-এর একাধিক Zones ও Allocations।                                                                     | ER diagram                                                                       |
| **Polymorphic reference**                    | `entityType + entityId` দিয়ে বিভিন্ন entity-কে এক logical রেফারেন্সে ধরা; relational FK নয়।                                               | `AuditLog`                                                                       |
| **Prisma aggregate**                         | SUM/COUNT/MAX ইত্যাদি DB aggregation; capacity/dashboard হিসাবে।                                                                         | `capacity.ts`, `dashboard.model.ts`                                              |
| **Transaction**                              | একাধিক DB কাজকে এক all-or-nothing একক হিসেবে চালানো।                                                                                    | Critical services                                                                |
| **ACID**                                     | Atomicity, Consistency, Isolation, Durability—transaction-এর চার গুণ।                                                                    | PostgreSQL transaction                                                           |
| **BEGIN / COMMIT / ROLLBACK**                | Transaction শুরু, সফল কাজ স্থায়ী করা, ব্যর্থ হলে সব বাতিল করা।                                                                               | `prisma.$transaction`                                                            |
| **Atomic write**                             | হয় সব পরিবর্তন হবে, নয় কিছুই নয়; booking/allocation/idempotency/audit-এ প্রয়োগ।                                                            | Booking create/approve                                                           |
| **Transaction timeout / maxWait**            | Transaction সর্বোচ্চ কতক্ষণ চলবে (`timeout: 15000`) ও lock/connection-এর জন্য অপেক্ষা (`maxWait: 5000`)।                                     | Critical `prisma.$transaction` options                                           |
| **Row-level lock / `SELECT ... FOR UPDATE`** | নির্দিষ্ট row-এ Exclusive lock; অন্য transaction শেষ না হওয়া পর্যন্ত অপেক্ষা করে।                                                             | `src/shared/locks.ts`                                                            |
| **Sorted lock order**                        | সব লেনদেন একই ক্রমে (sorted unique ID) lock নেয়, যাতে deadlock না হয়।                                                                    | `lockTruckRows`, `lockEmergencyRows`, `lockBookingRows`                          |
| **Deadlock**                                 | দুই transaction একে অন্যের lock-এর জন্য অপেক্ষা করে আটকে থাকা; PostgreSQL সাধারণত একটি বাতিল করে।                                           | Lock order, transient retry                                                      |
| **Serialization failure**                    | Concurrent transaction-এর conflict-এ PostgreSQL-এর একটি transaction ব্যর্থ হওয়া।                                                          | `40P01`/`40001`, retry predicate                                                 |
| **Prisma `P2034`**                           | Prisma-র transient transaction conflict/deadlock code; retry helper এটিকে চিনে।                                                         | `isTransientTransactionError`                                                    |
| **SQLSTATE `40P01` / `40001`**               | PostgreSQL-এর deadlock ও serialization failure কোড; message regex দিয়ে শনাক্ত হয়।                                                        | `src/shared/retry.ts`                                                            |
| **Bounded retry**                            | নির্দিষ্ট সীমায় (এখানে সর্বোচ্চ ৩ বার) নিরাপদভাবে আবার চেষ্টা; অসীম নয়।                                                                      | `withTransactionRetry`                                                           |
| **Exponential backoff + jitter**             | Attempt বাড়লে delay বাড়ে (`baseDelay × attempt`) এবং random jitter যোগ হয়, যাতে সব retry একই সময়ে না পড়ে।                               | retry helper, base 25ms                                                          |
| **Business error not retried**               | `AppError`/capacity/idempotency conflict কখনো স্বয়ংক্রিয় retry হয় না; retry শুধু transient DB conflict-এ।                                   | retry predicate ও service errors                                                 |
| **Optimistic concurrency / version**         | Version field মিলিয়ে শর্তসাপেক্ষে update; কেউ আগে বদলালে update count 0 হয়ে conflict।                                                     | `RescuePlan.version`, `expectedVersion`                                          |
| **Conditional update**                       | `WHERE status=... AND version=...` সহ `updateMany`; count 1 না হলে conflict।                                                            | `transitionPendingPlan`                                                          |
| **Unique violation (`P2002`)**               | Unique index ভাঙলে Prisma error; service একে business conflict-এ map করে।                                                               | Booking duplicate, rescue plan active uniqueness                                 |
| **Durable idempotency**                      | DB-তে সংরক্ষিত idempotency record; process restart-এও টেকে, memory Map নয়।                                                               | `IdempotencyRecord`                                                              |
| **`IdempotencyScope`**                       | কোন operation-এর key তা আলাদা করা scope: `BOOKING` বা `EMERGENCY`।                                                                      | enum + `(scope,key)` unique                                                      |
| **`IdempotencyStatus`**                      | `PROCESSING` (চলমান), `COMPLETED` (ফল সংরক্ষিত), `FAILED` (enum-এ reserved)।                                                             | `IdempotencyRecord.status`                                                       |
| **`claimIdempotencyRecord`**                 | Transaction-এ unique key যোগ/খোঁজা ও row `FOR UPDATE` করা; concurrent একই key-কে serialize করে।                                          | `idempotencyStore.ts`                                                            |
| **`completeIdempotencyRecord`**              | কাজ সফল হলে response JSON ও `COMPLETED` রেখে দেওয়া; একই transaction-এ।                                                                  | booking/emergency service                                                        |
| **Stored response / replay**                 | Completed record-এর response JSON পরে একই key+hash-এ ফেরত দেওয়া।                                                                        | Idempotency replay                                                               |
| **Capacity accounting**                      | Allocation row থেকে capacity হিসাব ও রক্ষার নীতিমালা।                                                                                    | `capacity.ts`, docs section ৫.৪                                                  |
| **Active allocation**                        | Capacity খাওয়া allocation: booking allocation `ACTIVE` + booking `CONFIRMED`/`DISRUPTED`, বা rescue allocation `RESERVED`/`DISPATCHED`। | `getTruckAllocatedPallets`, dashboard                                            |
| **Capacity ledger**                          | সব capacity-affecting allocation-এর সম্মিলিত হিসাব (booking + rescue); আলাদা করে একটি rescue অংশ বাদ দেওয়া নিষিদ্ধ।                       | capacity helper ও approval                                                       |
| **Double-counting প্রতিরোধ**                  | উৎস allocation কমানো/`TRANSFERRED` ও destination `DISPATCHED` একই commit-এ; একই pallet দুইবার নয়।                                        | approval transaction                                                             |
| **Append-only**                              | Audit record কেবল যোগ হয়, পুরোনো বদলায় না; FK cascade-এও মুছে যায় না।                                                                     | `AuditLog`, delete services                                                      |
| **Cascade delete**                           | Parent মুছলে নির্দিষ্ট child-row স্বয়ংক্রিয়/FK নিয়মে মুছে যাওয়া; service-এও sorted lock সহ transactional cascade।                             | Delete services, FK `onDelete: Cascade`                                          |
| **Restrict (`ON DELETE RESTRICT`)**          | Child থাকা অবস্থায় parent মুছতে দেয় না; FK-safe order-এ আগে child মুছতে হয়।                                                                | Truck/Shipment/Booking FK                                                        |
| **`SET NULL`**                               | Parent মুছলে child-এর FK মান null হয়ে যায়; এখানে optional `sourceAllocationId`-এ।                                                        | `RescueAllocation.sourceAllocationId`                                            |
| **Soft state vs physical delete**            | Cancel করলে row থাকে ও status বদলায়; delete endpoint কিছু entity সত্যিই মুছে ফেলে।                                                         | `CANCELLED`/`RELEASED` vs delete                                                 |
| **Snapshot**                                 | নির্দিষ্ট সময়ের অপরিবর্তনীয় ডেটা; affected cargo snapshot।                                                                                 | `Emergency.affectedShipments`                                                    |
| **Outbox pattern (future)**                  | External side effect-কে DB transaction+outbox-এ নির্ভরযোগ্যভাবে রাখা ভবিষ্যৎ নকশা; বর্তমান prototype-এ নেই।                                 | future scope note                                                                |
| **Message queue (বর্জিত)**                    | Kafka/BullMQ-এর মতো asynchronous broker; synchronous core-এর জন্য এখানে যোগ করা হয়নি।                                                    | scope boundary                                                                   |

### ১০.৪ Cache, Mail, Logging, Deployment ও Testing

| টার্ম                                      | বাংলা ব্যাখ্যা                                                                                              | এই প্রজেক্টে কোথায়                                          |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **Cache**                                 | বারবার লাগা ডেটার দ্রুত কপি; এখানে Redis-এ read-only GET response।                                          | `src/shared/cache.ts`                                     |
| **Cache-aside**                           | প্রথমে cache দেখে; না পেলে DB থেকে এনে cache-এ লেখে।                                                       | GET middleware                                            |
| **TTL (Time To Live)**                    | Cache entry কত সময় পর স্বয়ংক্রিয়ভাবে মুছে যাবে; `REDIS_CACHE_TTL_SECONDS`, ডিফল্ট 60।                         | `setCachedJson`, env                                      |
| **Versioned cache key**                   | Version prefixসহ key (`coldchain:cache:v<version>:http:<url>`); version বদলালে পুরোনো সব key অপ্রাসঙ্গিক।    | `buildCacheKey`                                           |
| **Cache version**                         | `coldchain:cache:version` counter; সফল mutation ও Redis reconnect-এ বাড়ে।                                 | `invalidateCache`, redis ready                            |
| **Cache invalidation**                    | পুরোনো response আর ব্যবহার না করানো; এখানে version increment দিয়ে instant invalidate।                       | Mutation wrapper                                          |
| **`X-Cache: HIT`**                        | Response Redis cache থেকে এসেছে।                                                                          | cache middleware                                          |
| **`X-Cache: MISS`**                       | Response DB থেকে এসেছে এবং 200 হলে cache-এ লেখা হয়েছে।                                                    | cache middleware                                          |
| **`X-Cache: BYPASS`**                     | Redis unavailable/timeout/degraded; সরাসরি DB থেকে উত্তর, cache ব্যবহার হয়নি।                               | cache middleware                                          |
| **Cache degradation / bypass**            | Redis নষ্ট হলেও API ব্যর্থ না করে ধীরে DB থেকে সেবা দেওয়া।                                                   | `bootstrap/redis.ts`, `cache.ts`                          |
| **Redis Stack**                           | Redis server + RedisInsight ইত্যাদি module; এখানে শুধু key-value read cache, AOF persistence।                | `redis` container                                         |
| **RedisInsight**                          | Redis key/value দেখার web UI; port `8001`।                                                                | Compose `redis` service                                   |
| **`redis` v6 client**                     | Node Redis client; connect timeout 2s, reconnect backoff, `disableOfflineQueue`।                          | `bootstrap/redis.ts`                                      |
| **`Cache-Control: no-store`**             | ব্রাউজারকে response সংরক্ষণ না করতে বলা; Redis server cache-এর বিকল্প নয়।                                    | API response header                                       |
| **Authoritative source**                  | যে ডেটা চূড়ান্ত সত্য; এখানে PostgreSQL। Redis/knowledge UI cache নয়।                                         | Capacity/idempotency/rescue logic                         |
| **SMTP**                                  | Email পাঠানোর protocol; Compose-এ `mailhog:1025`।                                                         | `bootstrap/mail.ts`, MailHog                              |
| **MailHog**                               | Local mail server ও UI; প্রেরিত email আটকে রেখে পরীক্ষা করা যায় (`localhost:8025`)।                         | `mailhog` container                                       |
| **Nodemailer**                            | Node.js SMTP email পাঠানোর library; timeout-সহ transport।                                                 | `bootstrap/mail.ts`                                       |
| **Mail seam (`shared/mail.ts`)**          | Email পাঠানোর ছোট interface/client seam; failure log করে, throw করে না।                                   | `sendMail`, `setMailClient`                               |
| **Plain-text email**                      | সহজ পাঠযোগ্য text email, HTML template নয়।                                                                 | booking/rescue mail builder                               |
| **Best-effort delivery**                  | চেষ্টা করা হয়, ব্যর্থ হলে মূল কাজ ব্যর্থ হয় না; এখানে warning log ও সফল response।                               | `sendBookingConfirmationEmail`, `sendRescueDispatchEmail` |
| **Post-commit side effect**               | DB transaction সফলভাবে commit হওয়ার পরের কাজ (email); rollback হলে কখনো নয়।                               | booking/rescue service                                    |
| **Booking confirmation email**            | নতুন `CONFIRMED` booking-এর জন্য `BOOKING_CONFIRMATION_TO`-তে যাওয়া plain-text email।                       | `bookings.mail.ts`                                        |
| **Rescue dispatch email**                 | Complete plan `DISPATCHED` হয়ে commit হওয়ার পর `RESCUE_DISPATCH_TO`-তে যাওয়া email; শুধু winning approve-এ। | `rescue.mail.ts`                                          |
| **No retry / no resend**                  | Mail ব্যর্থ হলেও আবার চেষ্টা নেই; idempotent replay, duplicate/losing approve বা reject-এ নতুন mail নেই।      | mail policy, section ৮.২                                  |
| **Winston**                               | Structured logging library; development-এ text, production-এ JSON।                                        | `bootstrap/logger.ts`                                     |
| **Structured logging**                    | Key-value/JSON আকারে log, যাতে খোঁজা ও বিশ্লেষণ সহজ।                                                        | production Winston format                                 |
| **Log level**                             | কোন গুরুত্বের log দেখাবে: `error`, `warn`, `info`, `http`, `debug`।                                          | `LOG_LEVEL`                                               |
| **Request duration logging**              | প্রতিটি অনুরোধের method, URL, status ও কত ms লেগেছে তা লেখা।                                                | `src/app.ts`                                              |
| **Log file**                              | `logs/error.log` ও `logs/combined.log`; console-এও log যায়।                                               | Winston file transport                                    |
| **Health endpoint**                       | Process সচল কি না জানার `/health` ও `/api/health`।                                                        | `health.router.ts`                                        |
| **Readiness endpoint**                    | Request নেওয়ার জন্য প্রস্তুত কি না; DB ও Redis অবস্থা জানায় `/health/ready`।                                   | health router, Compose healthcheck                        |
| **Graceful shutdown**                     | SIGINT/SIGTERM-এ নতুন request বন্ধ, চলমান কাজ শেষ, DB/Redis disconnect করে exit।                            | `bootstrap/shutdown.ts`                                   |
| **Docker Compose**                        | Multi-container app একসঙ্গে চালানোর orchestration; এখানে ৬ service।                                        | root `docker-compose.yml`                                 |
| **Container / Image**                     | চলমান বিচ্ছিন্ন environment / তার immutable template।                                                       | Dockerfiles, Compose services                             |
| **Docker `depends_on` + healthcheck**     | অন্য service প্রস্তুত হলে তবেই service চালু করার শর্ত।                                                          | Compose: db/redis healthy, backend healthy → frontend     |
| **Named volume**                          | Container মুছে গেলেও data রাখার storage; PostgreSQL/Redis/pgAdmin/MailHog volume।                          | Compose `volumes`                                         |
| **Environment variable / `.env.example`** | Runtime config ও নিরাপদ placeholder; আসল `.env` commit নয়।                                                | `backend/.env.example`, `env.ts`                          |
| **`NODE_ENV`**                            | Development/production/test mode; test-এ `.env.test` লোড।                                                 | `env.ts`, scripts                                         |
| **PgAdmin**                               | PostgreSQL দেখার web UI; port `5050`, internal server host `db`।                                          | Compose `pgadmin` service                                 |
| **Vitest**                                | Unit ও integration test runner।                                                                           | `pnpm test`, test files                                   |
| **Supertest**                             | Express HTTP endpoint test করার tool।                                                                     | `tests/integration`                                       |
| **Unit test**                             | DB/network ছাড়া ছোট logic যাচাই; planner math, temperature, retry, cache helper ইত্যাদি।                   | `tests/unit`                                              |
| **Integration test**                      | আসল PostgreSQL (ও Redis/MailHog যেখানে প্রযোজ্য) দিয়ে full flow যাচাই।                                      | `tests/integration`                                       |
| **Concurrency / stress test**             | অনেক concurrent অনুরোধ একসঙ্গে পাঠিয়ে race/oversell/duplicate ধরা।                                          | booking ও rescue stress suites                            |
| **Real PostgreSQL requirement**           | Concurrency/transaction test SQLite/mock-এ নয়, আসল PostgreSQL-এ; নইলে lock/isolation বাস্তবতা ধরা পড়ে না।  | `backend/README.md`, `TESTING.md`                         |
| **Seed reset test**                       | Seed বারবার চালিয়ে deterministic/idempotent আচরণ যাচাই।                                                   | seed script ও tests                                       |
| **Build check**                           | `pnpm build` দিয়ে compiled output তৈরি যাচাই।                                                             | `pnpm check`-এর বাইরে আলাদা                               |

### ১০.৫ Rescue Planner, Scoring, Triage ও Status পরিভাষা

| টার্ম                                               | বাংলা ব্যাখ্যা                                                                                                              | এই প্রজেক্টে কোথায়                               |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| **Stage A — eligibility filter**                   | Scoring-এর আগে hard নিয়মে candidate ছাঁটা: status, affected truck নয়, তাপমাত্রা, capacity ও route।                          | `buildRescuePlanDraft`                         |
| **Stage B — scoring**                              | শুধু যোগ্য candidate-কে distance/ETA/capacity/route-এ ০–১০০ normalize করে weighted score।                                    | `PLANNER_WEIGHTS`                              |
| **`heuristic-v1`**                                 | Planner-এর version চিহ্ন; deterministic local heuristic, trained model নয়।                                                 | `PLANNER_VERSION`, `RescuePlan.plannerVersion` |
| **`PLANNER_WEIGHTS`**                              | Score ওজনের একক module-এ সংরক্ষিত ধ্রুবক: distance 40, eta 30, capacityFit 20, routeCompatibility 10।                        | `rescue.planner.ts`                            |
| **`NEUTRAL_FACTOR_SCORE = 50`**                    | তথ্য অনুপস্থিত হলে ব্যবহৃত নিরপেক্ষ factor স্কোর।                                                                                | planner constants                              |
| **Haversine**                                      | দুই lat/lng-এর মধ্যে great-circle দূরত্বের সূত্র; Earth radius 6371 km।                                                         | `haversineKm`                                  |
| **Straight-line distance**                         | সরলরেখার দূরত্ব; বাস্তব রাস্তার দূরত্ব নয়—limitations-এ স্পষ্ট।                                                                   | planner distance/ETA                           |
| **ETA (Estimated Time of Arrival)**                | পৌঁছাতে আনুমানিক সময়; এখানে distance/60 km/h ধরে deterministic হিসাব, live traffic নয়।                                      | eta score ও limitation                         |
| **Distance decay / ETA decay**                     | Distance ৫০০ কিমি ও ETA ৩০০ মিনিট ভিত্তিতে ১০০ থেকে স্কোর কমার হিসাব।                                                       | planner constants                              |
| **Score / score breakdown**                        | চূড়ান্ত weighted মান ও চার factor-এর আলাদা স্কোর; UI bar-এ দেখায়।                                                            | candidate object, UI                           |
| **Proposed pallets**                               | প্রতিটি candidate-এ সরানোর প্রস্তাবিত pallet সংখ্যা; capacity ও affected unit ধরে ধাপে ধাপে বণ্টন।                             | `RescueAllocation` proposed                    |
| **Rejected candidates / reasons**                  | Stage A-তে বাদ পড়া candidate ও প্রতিটি কারণের স্পষ্ট বার্তা।                                                                  | plan explanation, UI                           |
| **Limitations**                                    | তথ্য বা সিস্টেমের সীমাবদ্ধতার স্পষ্ট তালিকা; লুকানো হয় না।                                                                      | draft limitations, assistant riskFlags         |
| **`complete` / coverage**                          | `coveredPallets` ও `totalAffectedPallets` তুলনা করে সব কভার হলে complete; নাহলে incomplete।                                | plan object, approve check                     |
| **`local-heuristic`**                              | Local triage assistant-এর provider নাম; কোনো external API নয়।                                                             | `TRIAGE_ASSISTANT_PROVIDER`                    |
| **`local-triage-v1`**                              | Local triage assistant-এর version।                                                                                        | `TRIAGE_ASSISTANT_VERSION`                     |
| **Advisory summary**                               | Assistant-এর লেখা সংক্ষিপ্ত ব্যাখ্যা; সিদ্ধান্তের authority assistant-এর নয়।                                                    | `assistant.summary`                            |
| **Recommendation**                                 | Assistant-এর পরামর্শ: `READY_FOR_REVIEW`, `INCOMPLETE_RESCUE`, `NO_AFFECTED_CARGO`।                                        | `assistant.recommendation`                     |
| **Risk flags**                                     | Assistant চিহ্নিত ঝুঁকি, যেমন HIGH/CRITICAL severity, যোগ্য candidate না থাকা, data অনুপস্থিতি বা incomplete coverage।          | `assistant.riskFlags`                          |
| **Candidate notes**                                | প্রথম ৩টি candidate-এর proposed ও score breakdown সংক্ষেপ।                                                                  | `assistant.candidateNotes`                     |
| **Guardrail**                                      | Assistant eligibility, weight, ordering, proposed pallet বা completeness বদলাতে পারবে না—এই সীমা।                         | `rescue.triage.ts` comment/contract            |
| **No paid AI API / no external model**             | Planner ও triage offline; কোনো paid key বা external LLM দরকার নেই।                                                        | local modules                                  |
| **Candidate sorting tie-breaks**                   | Score সমান হলে available pallets DESC, তারপর truck id ASC; affected unit shipmentReference/sourceAllocationId অনুযায়ী।     | planner sort                                   |
| **Plan generation advisory only**                  | Plan banano capacity reserve বা dispatch করে না; approve হলেই কার্যকর।                                                     | generatePlan, approval                         |
| **Truck `AVAILABLE`**                              | Truck নতুন booking ও rescue candidate হিসেবে যোগ্য অবস্থা।                                                                   | `TruckStatus`                                  |
| **Truck `IN_TRANSIT`**                             | Truck চলমান অবস্থায়; নতুন allocation-এর জন্য `AVAILABLE` নয়।                                                                 | `TruckStatus`                                  |
| **Truck `OUT_OF_SERVICE`**                         | Cooling failure-এ বা ম্যানুয়ালি সেবার বাইরে; rescue candidate নয়।                                                           | policy, planner filter                         |
| **Truck `MAINTENANCE`**                            | রক্ষণাবেক্ষণে; temperature breach policy-তে বা ম্যানুয়ালি; booking/rescue-এ `AVAILABLE` নয়।                                   | policy, seed `TRUCK-002`/`005`                 |
| **Shipment `DRAFT`**                               | এখনো বুক হয়নি এমন shipment।                                                                                                | seed `SHIP-SEED-1003`                          |
| **Shipment `BOOKED`**                              | সফল booking সম্পন্ন shipment।                                                                                               | create booking                                 |
| **Shipment `DISRUPTED`**                           | ব্যাঘাতপ্রাপ্ত shipment (active booking/edit নীতিতে ধরা)।                                                                    | enum ও capacity policy                         |
| **Shipment `COMPLETED` / `CANCELLED`**             | সম্পন্ন / বাতিল shipment; cancel-এ allocation release হয়ে capacity ফেরে।                                                    | enum, cancel service                           |
| **Booking `CONFIRMED`**                            | সফলভাবে তৈরি সক্রিয় booking।                                                                                               | default creation status                        |
| **Booking `CANCELLED`**                            | বাতিল booking; allocations `RELEASED`।                                                                                    | cancel flow                                    |
| **Booking `DISRUPTED`**                            | ব্যাঘাতগ্রস্ত active booking; edit ও capacity-তে active ধরা হয়।                                                              | `ACTIVE_BOOKING_STATUSES`                      |
| **Booking `COMPLETED`**                            | সম্পন্ন booking; enum-এ সংরক্ষিত, বর্তমান service-এ আলাদা transition নেই।                                                     | schema enum                                    |
| **Allocation `ACTIVE`**                            | Capacity খাওয়া সক্রিয় বুকিং allocation।                                                                                     | capacity helper                                |
| **Allocation `RELEASED`**                          | Cancel-এ ছাড়া allocation; capacity আর খায় না।                                                                             | cancel flow                                    |
| **Allocation `TRANSFERRED`**                       | সম্পূর্ণ rescue transfer হওয়া উৎস allocation; capacity আর খায় না।                                                            | approve flow                                   |
| **Emergency `DETECTED`**                           | নতুন রিপোর্ট করা emergency; planning-এর জন্য উপযুক্ত।                                                                          | create status                                  |
| **Emergency `PLANNING`**                           | Planning চলমান অবস্থা (enum-এ আছে; plan generation allowed, বর্তমান service এটা সেট করে না)।                                | allowed statuses                               |
| **Emergency `PENDING_APPROVAL`**                   | Plan তৈরি, dispatcher decision-এর অপেক্ষায়।                                                                                | generation result                              |
| **Emergency `APPROVED`**                           | Enum-এ সংরক্ষিত মধ্যবর্তী অবস্থা; বর্তমান flow সরাসরি `DISPATCHED` করে।                                                        | enum note                                      |
| **Emergency `DISPATCHED`**                         | Complete plan approve হয়ে rescue dispatch সম্পন্ন; email পাঠানোর status।                                                    | approve result                                 |
| **Emergency `REJECTED`**                           | সব pending plan বাতিল; পরে আবার plan generate করা যায়।                                                                    | reject flow                                    |
| **Emergency `COMPLETED` / `CANCELLED` / `FAILED`** | Enum-এ reserved শেষ অবস্থা; বর্তমান service-এ এগুলোতে আলাদা transition নেই।                                                  | enum                                           |
| **RescuePlan `PENDING_APPROVAL`**                  | নতুন তৈরি প্রস্তাব; শুধু এই অবস্থায় approve/reject হয়।                                                                          | generate/decision                              |
| **RescuePlan `APPROVED`**                          | Enum-এ reserved; বর্তমান approve সরাসরি `DISPATCHED` করে।                                                                  | schema enum                                    |
| **RescuePlan `REJECTED`**                          | কারণসহ বাতিল plan; আর approve হয় না।                                                                                      | reject result                                  |
| **RescuePlan `DISPATCHED`**                        | অনুমোদিত ও dispatched plan; allocations dispatched, source transferred/reduced।                                            | approve result                                 |
| **RescuePlan `FAILED` / `CANCELLED`**              | Enum-এ reserved; বর্তমান flow এগুলো তৈরি করে না।                                                                            | schema enum                                    |
| **RescueAllocation `PROPOSED`**                    | Plan-এর প্রস্তাবিত allocation; capacity খায় না।                                                                             | generation                                     |
| **RescueAllocation `RESERVED`**                    | Capacity policy-তে গণনাযোগ্য reserved rescue allocation; বর্তমান approve সরাসরি `DISPATCHED` করে, তাই এই status তৈরি হয় না। | enum/capacity note                             |
| **RescueAllocation `DISPATCHED`**                  | Approve-এর পর capacity খাওয়া ও dispatch হওয়া rescue allocation।                                                           | approve                                        |
| **RescueAllocation `CANCELLED`**                   | Enum-এ reserved; বর্তমান service সেট করে না; plan delete-এ row মুছে যায়।                                                    | schema enum                                    |
| **IdempotencyRecord `PROCESSING`**                 | Claim করা হয়েছে, কাজ চলছে; transaction commit না হলে row ফিরে যায়/মুছে যায়।                                                | claim step                                     |
| **IdempotencyRecord `COMPLETED`**                  | কাজ সফল, stored response সংরক্ষিত; replay-এ এটিই ফেরে।                                                                     | complete step                                  |
| **IdempotencyRecord `FAILED`**                     | Enum-এ reserved; বর্তমান transaction rollback-এ row মুছে যায়, আলাদা FAILED update নেই।                                      | enum note                                      |

### ১০.৬ `pallet` বনাম `palette`

| শব্দ                           | বাংলা ব্যাখ্যা                                                                                | কোথায়                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| **Pallet**                    | কার্গো রাখার একক/ট্রাকের স্লট; capacity, allocation, planner ও rescue হিসাবের একক।             | Backend-এর সব capacity/allocation/planner logic                |
| **Palette (colour palette)**  | ডিজাইন সিস্টেমের রঙের তালিকা; backend ডেটা নয়।                                               | Frontend design tokens                                         |
| **Palette (command palette)** | `Ctrl+K`/`Cmd+K` search window; backend-এর `/api/search` ফল দেখায়।                          | Frontend UI ও `/api/search`                                    |
| **Pallete**                   | প্রচলিত ভুল বানান; প্রসঙ্গ অনুযায়ী সঠিক রূপ **pallet** (কার্গোর একক) অথবা **palette** (রঙ/search)। | Backend-এ সব capacity/allocation হিসাব pallet-এ; UI-তে palette |

---

## ১১. ডেমো সিনারিও ম্যাপিং, সোর্স ফাইল ও ক্রস-লিংক

### ১১.১ Assignment-এর A–G দৃশ্য কোন পথে সমর্থিত

| দৃশ্য                           | কী হয়                                                                                                                                                                      | Backend-এর কোন প্রক্রিয়া সমর্থন করে?                                                                                                                     | যাচাইয়ের স্তর                                                    |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| **A: Split booking**          | দুই compatible truck-এ ৪ ও ৩ স্লট খালি; ৬ প্যালেট shipment → ৪ + ২ এবং `CONFIRMED`।                                                                                           | `allocatePalletsDeterministic`: routeFit → available desc → truckId asc; booking transaction                                                          | Unit allocation test; integration booking test                  |
| **B: Atomic rollback**        | Capacity যতটা মনে হয় তার চেয়ে কম, অথবা একটা ধাপ ব্যর্থ; কোনো booking/allocation/idempotency অবশিষ্ট থাকে না।                                                                  | `createBooking` transaction; uncovered > 0 হলে `INSUFFICIENT_CAPACITY` throw → rollback; `updateBooking`-এও ব্যর্থ হলে আগের booking/allocation ফিরে আসে | Unit + forced failure/insufficient integration test             |
| **C: Concurrent last slot**   | এক truck-এ ঠিক ২ খালি স্লটে দুইটি ২-প্যালেট অনুরোধ; একটি সফল, একটি `409`, total কখনো capacity-র বেশি নয়।                                                                       | Sorted `SELECT ... FOR UPDATE`, lock-এর পর capacity পুনঃহিসাব                                                                                          | Real PostgreSQL concurrency/stress booking test                 |
| **D: Idempotency replay**     | একই key ও একই payload দুইবার → একই booking চিহ্নিত হয়; মাত্র একটি booking থাকে, replay-এ email যায় না।                                                                        | `claimIdempotencyRecord` unique `(BOOKING, key)` + stored response + `created = false`                                                                | Unit hashing + integration replay/dedup test                    |
| **E: Idempotency misuse**     | একই key, ভিন্ন payload → `409 IDEMPOTENCY_KEY_REUSED`; conflict audit `scope: BOOKING`।                                                                                     | `requestHash` mismatch + service catch `IDEMPOTENCY_CONFLICT`                                                                                         | Integration key reuse test                                      |
| **F: Cooling failure rescue** | Active cargo-সহ truck-এ cooling failure → truck `OUT_OF_SERVICE`, affected snapshot; planner শুধু compatible ও পর্যাপ্ত capacity-সহ truck নেয়; coverage অসম্পূর্ণ হলে flagged হয়। | Emergency policy + snapshot; `buildRescuePlanDraft` Stage A/B; local triage assistant; approve revalidation                                           | Planner/triage unit tests; emergency ও rescue integration tests |
| **G: Conflicting approvals**  | একই pending plan-এ দুই approve → একটি সফল `DISPATCHED`, অন্যটি `409 RESCUE_PLAN_ALREADY_PROCESSED`; rescue allocation একবার, email একবার।                                    | Emergency row lock + conditional version update + sorted truck lock + partial unique index + post-commit mail                                         | Rescue integration/concurrency/stress ও mail dedup tests        |

> এই তালিকার শেষ কলামের test স্তর বর্ণনা করে; ডকুমেন্টটি পরিবর্তনের সময় আমরা app test চালিয়েছি বলে দাবি করা হয় না। প্রকৃত যাচাইয়ের কমান্ড ও নিয়ম নিচে দেওয়া আছে।

### ১১.২ সোর্স ফাইল ও ডকুমেন্ট ম্যাপ

| বিষয়                                         | মূল সোর্স                                                                                                                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Assignment brief, scope ও জমা দেওয়ার নিয়ম    | `rajtech-assignments/technical_assignment_brief.md`                                                                                                                       |
| প্রোডাক্ট scope ও state policy                 | `skills/prd-writer/PRD.md`, `skills/backend-writer/DATABASE.md`                                                                                                           |
| আর্কিটেকচার ও deployment overview             | `skills/architecture-writer/ARCHITECTURE.md`, `README.md`                                                                                                                 |
| API চুক্তি, error code ও request/response      | `skills/api-spec-writer/API.md`, `backend/src/docs/openapi.ts`, `/api-docs`                                                                                               |
| Server bootstrap, middleware, cache ও router | `backend/src/server.ts`, `backend/src/app.ts`, `backend/src/bootstrap/`, `backend/src/shared/`                                                                            |
| Feature-এর আচরণ                              | `backend/src/features/{trucks,bookings,emergencies,rescue,audit,dashboard,search,health}/`                                                                                |
| Booking যুক্তি ও mail                          | `bookings.service.ts`, `bookings.model.ts`, `bookings.mail.ts`, `shared/idempotency*.ts`, `shared/locks.ts`, `shared/routing.ts`, `shared/retry.ts`, `shared/capacity.ts` |
| Emergency যুক্তি                               | `emergencies.service.ts`, `emergencies.model.ts`, `0002_emergency_affected_shipments`                                                                                     |
| Planner, triage ও approval                   | `rescue.planner.ts`, `rescue.triage.ts`, `rescue.service.ts`, `rescue.model.ts`, `rescue.mail.ts`                                                                         |
| Database schema, constraint ও migration      | `backend/prisma/schema.prisma`, `backend/prisma/migrations/0001..0003`                                                                                                    |
| Seed ডেটা                                    | `backend/src/seed/seed.ts`                                                                                                                                                |
| Cache ও Redis বিবরণ                          | `backend/src/shared/cache.ts`, `backend/src/bootstrap/redis.ts`, `backend/README.md`                                                                                      |
| Compose, Dockerfile ও startup                | root `docker-compose.yml`, `backend/Dockerfile`, `backend/docker-entrypoint.sh`                                                                                           |
| Testing ও debugging নিয়ম                     | `skills/testing-writer/TESTING.md`, `skills/debugging-writer/DEBUGGING.md`, `backend/skill-docs/templates/checklist.md`                                                   |
| Frontend-সংক্রান্ত আলোচনা                      | [ফ্রন্টএন্ড ওয়ার্কফ্লো](./workflow-frontend-bn.md), `frontend/README.md`                                                                                                       |

### ১১.৩ যাচাই ও ডেভেলপমেন্ট কমান্ড

`backend/` থেকে:

| কমান্ড                   | কাজ                                                                                                |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| `pnpm dev`              | `tsx watch src/server.ts` ডেভেলপমেন্ট সার্ভার                                                        |
| `pnpm typecheck`        | TypeScript type error যাচাই                                                                        |
| `pnpm format:check`     | Prettier ফরম্যাট যাচাই                                                                              |
| `pnpm test`             | সব test suite চালায়                                                                                |
| `pnpm test:unit`        | DB ছাড়া unit test                                                                                  |
| `pnpm test:integration` | আসল PostgreSQL-এর integration test (`NODE_ENV=test`, `.env.test` ব্যবহার; না থাকলে validated ডিফল্ট) |
| `pnpm build`            | tsup দিয়ে `dist/` build                                                                            |
| `pnpm check`            | `typecheck + format:check + test`; build নয়                                                        |
| `pnpm prisma:generate`  | Prisma client তৈরি                                                                                 |
| `pnpm prisma:migrate`   | লোকাল `prisma migrate dev`                                                                         |
| `pnpm prisma:deploy`    | তৈরি migration apply                                                                               |
| `pnpm db:seed`          | Deterministic seed চালানো                                                                          |

- Concurrency/transaction আচরণ সবসময় আসল PostgreSQL-এ যাচাই করতে হয়; SQLite বা in-memory mock দিয়ে capacity/idempotency যাচাই নিষিদ্ধ।
- Mail ও Redis-সংক্রান্ত আচরণ যাচাই করতে হলে local MailHog/Redis ব্যবহার করে integration test চলে; `backend/tests/integration/README.md` দেখুন।
- কোনো feature কাজ করে বলা যাবে না যদি সেটি সত্যিই চালিয়ে যাচাই না করা হয়; এই ডকুমেন্টটি তৈরিতে আমরা শুধু কোড ও বিদ্যমান ডকুমেন্ট পাঠ করেছি, সেগুলোর বাস্তবায়ন দাবি ডকুমেন্টের বর্ণনা অনুযায়ী।

### ১১.৪ পড়া চালিয়ে যাওয়ার লিংক

- Frontend screen, UI state, design tokens ও end-to-end UI flow: [ফ্রন্টএন্ড ওয়ার্কফ্লো](./workflow-frontend-bn.md)
- API চুক্তি, request/response example ও সব error code: `skills/api-spec-writer/API.md`
- Database schema ও capacity নীতিমালা: `skills/backend-writer/DATABASE.md`
- Test ও debugging: `skills/testing-writer/TESTING.md`, `skills/debugging-writer/DEBUGGING.md`
- Assignment জমা দেওয়ার নির্দেশনা: `rajtech-assignments/technical_assignment_brief.md`

---

**ডকুমেন্টের শেষ কথা:** ColdChain Pro-এর backend-এর মর্ম হলো—PostgreSQL-এ একক সত্য, capacity-র একমাত্র উৎস allocation row, critical write-এ transaction+ordered lock, retry-এর জন্য durable idempotency+scoped key, conflict decision-এর জন্য lock+version, rescue-এর জন্য deterministic planner ও advisory local triage, দ্রুত read-এর জন্য Redis versioned cache, এবং নিরাপদ side effect-এর জন্য commit-পরবর্তী best-effort MailHog email। এই কয়েকটি নীতিই section ৬-এর প্রতিটি ফ্লোকে একই সুতোয় বেঁধেছে।
