# ColdChain Pro — Database and Backend Guide (skills/backend-writer/DATABASE.md)

> Source of truth for database schema and backend implementation. Derived from `skills/api-spec-writer/API.md`, `skills/plan-writer/PLAN.md`, `backend/README.md`, `backend/prisma/schema.prisma`, and `rules/scoped/backend.md`.

## 1. Database Overview

- Engine: PostgreSQL 16.
- ORM: Prisma 6 (`prisma-client-js`).
- Primary identifiers: UUID (`@db.Uuid`).
- Timestamps: PostgreSQL `timestamptz(6)`, represented as JS `Date`.
- Temperature: Celsius stored as `Decimal(5, 2)`.
- Capacity/pallet quantities: integers.
- Migrations: `backend/prisma/migrations/` (`0001_init/migration.sql`).
- Constraints/foreign keys: defined in Prisma and SQL migrations where applicable.
- No SQLite substitute for concurrency tests; no in-memory idempotency/capacity.

## 2. Entity Overview

| Entity                 | Purpose                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `Truck`                | Refrigerated vehicle with unique number, capacity, status, route/location                                                                |
| `TruckTemperatureZone` | One temperature range (`minTemp..maxTemp`) supported by a truck                                                                          |
| `Shipment`             | Cargo requirements: unique reference, pallet count, required temp range, origin/destination, urgency, status, optional delivery deadline |
| `Booking`              | Booking lifecycle for a shipment                                                                                                         |
| `BookingAllocation`    | Truck-wise reserved pallets for a booking (active/released/transferred)                                                                  |
| `Emergency`            | Disruption affecting a truck and its cargo                                                                                               |
| `RescuePlan`           | Proposed emergency transfer with version, status, planner version, explanation JSON                                                      |
| `RescueAllocation`     | Proposed/approved pallet transfer to a rescue truck, optionally linked to source allocation                                              |
| `IdempotencyRecord`    | Durable request replay protection (scoped `(scope, key)` unique + request hash + response)                                               |
| `AuditLog`             | Append-only activity history (polymorphic `entityType` + `entityId`)                                                                     |

## 3. Relationship Rules

- One truck has many temperature zones.
- One shipment may have multiple bookings over its lifecycle only if policy permits; prototype enforces **one active booking per shipment**.
- One booking has one or more booking allocations.
- One truck may receive many booking allocations and rescue allocations.
- One emergency affects one truck and may relate to multiple affected shipments derived from active allocations.
- One emergency may have multiple rescue plans, but only one plan may be actively approved/dispatched at a time.
- One rescue plan has multiple proposed rescue allocations.
- `RescueAllocation.sourceAllocationId` optionally identifies the exact source `BookingAllocation` quantity being transferred.
- `IdempotencyRecord.(scope, key)` is unique; `scope` is `BOOKING` or `EMERGENCY`; stores request hash, status, response.
- `AuditLog` references entities polymorphically (`entityType`, `entityId`); do not pretend the polymorphic ID is a relational foreign key.
- Deletes use explicit transactional cascades in service code: dependent rows are removed in FK-safe order under locks. `AuditLog` rows are append-only and are never deleted by cascade operations.

### Delete cascade policy

| Delete target | Cascaded rows (one transaction)                                                                                                                                                                                                                                                        | Preserved                   |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| Truck         | TruckTemperatureZones; all BookingAllocations on the truck; bookings with those allocations and their shipments when orphaned; rescue allocations/plans referencing the truck, removed source allocations or orphaned shipments; emergencies on the truck with their plans/allocations | AuditLog, IdempotencyRecord |
| Booking       | BookingAllocations; rescue plans/allocations for its shipment or source allocations; Shipment when no other booking references it                                                                                                                                                      | AuditLog, IdempotencyRecord |
| Emergency     | RescuePlans and their RescueAllocations                                                                                                                                                                                                                                                | AuditLog                    |
| RescuePlan    | RescueAllocations                                                                                                                                                                                                                                                                      | AuditLog                    |

Delete services lock the affected emergency/booking/truck rows in a stable sorted order, write a `*_DELETED` audit event with removed counts, and never expose raw DB errors.

## 4. ER Diagram

```mermaid
erDiagram
  TRUCK ||--o{ TRUCK_TEMPERATURE_ZONE : "supports"
  TRUCK ||--o{ BOOKING_ALLOCATION : "receives"
  TRUCK ||--o{ RESCUE_ALLOCATION : "receives"
  TRUCK ||--o{ EMERGENCY : "affected by"

  SHIPMENT ||--o{ BOOKING : "has"
  SHIPMENT ||--o{ RESCUE_ALLOCATION : "cargo"

  BOOKING ||--o{ BOOKING_ALLOCATION : "contains"

  EMERGENCY ||--o{ RESCUE_PLAN : "generates"
  RESCUE_PLAN ||--o{ RESCUE_ALLOCATION : "proposes"

  BOOKING_ALLOCATION ||--o{ RESCUE_ALLOCATION : "source for"

  IDEMPOTENCY_RECORD {
    string key UK
    string requestHash
    enum status
    json response
  }

  AUDIT_LOG {
    string actor
    string action
    string entityType
    string entityId
    json metadata
    timestamptz createdAt
  }
```

## 5. Table Structures (Prisma Schema Summary)

Full definition: `backend/prisma/schema.prisma`. Enums: `TruckStatus` (`AVAILABLE`, `IN_TRANSIT`, `OUT_OF_SERVICE`, `MAINTENANCE`), `ShipmentStatus` (`DRAFT`, `BOOKED`, `DISRUPTED`, `COMPLETED`, `CANCELLED`), `BookingStatus` (`CONFIRMED`, `CANCELLED`, `DISRUPTED`, `COMPLETED`), `AllocationStatus` (`ACTIVE`, `RELEASED`, `TRANSFERRED`), `EmergencyType` (`COOLING_FAILURE`, `TEMPERATURE_BREACH`), `Severity` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), `EmergencyStatus` (`DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `APPROVED`, `DISPATCHED`, `COMPLETED`, `REJECTED`, `CANCELLED`, `FAILED`), `RescuePlanStatus` (`PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `DISPATCHED`, `FAILED`, `CANCELLED`), `RescueAllocationStatus` (`PROPOSED`, `RESERVED`, `DISPATCHED`, `CANCELLED`), `IdempotencyStatus` (`PROCESSING`, `COMPLETED`, `FAILED`).

### Truck

| Field                             | Type          | Notes                             |
| --------------------------------- | ------------- | --------------------------------- |
| `id`                              | UUID          | PK, default uuid                  |
| `truckNumber`                     | String        | unique, non-empty, length-limited |
| `status`                          | TruckStatus   | default `AVAILABLE`               |
| `totalCapacity`                   | Int           | positive integer (`> 0`)          |
| `origin`, `destination`, `region` | String?       | route metadata                    |
| `latitude`                        | Decimal(9,6)? | -90..90                           |
| `longitude`                       | Decimal(9,6)? | -180..180                         |
| `createdAt`, `updatedAt`          | timestamptz   | timestamps                        |

Relations: `temperatureZones`, `allocations`, `rescueAllocations`, `emergencies`. Index: `@@index([status])`.

### TruckTemperatureZone

| Field                | Type         | Notes                          |
| -------------------- | ------------ | ------------------------------ |
| `id`                 | UUID         | PK                             |
| `truckId`            | UUID         | FK -> Truck (onDelete Cascade) |
| `minTemp`, `maxTemp` | Decimal(5,2) | valid range, `min <= max`      |

Index: `@@index([truckId])`.

### Shipment

| Field                                | Type           | Notes             |
| ------------------------------------ | -------------- | ----------------- |
| `id`                                 | UUID           | PK                |
| `reference`                          | String         | unique            |
| `palletCount`                        | Int            | positive integer  |
| `requiredMinTemp`, `requiredMaxTemp` | Decimal(5,2)   | `min <= max`      |
| `origin`, `destination`              | String         | required          |
| `urgency`                            | Severity       | default `MEDIUM`  |
| `status`                             | ShipmentStatus | default `DRAFT`   |
| `deliveryBy`                         | timestamptz?   | optional deadline |
| `createdAt`, `updatedAt`             | timestamptz    | timestamps        |

Relations: `bookings`, `rescueAllocations`. Indexes: `[status]`, `[origin, destination]`.

### Booking

| Field                    | Type          | Notes               |
| ------------------------ | ------------- | ------------------- |
| `id`                     | UUID          | PK                  |
| `shipmentId`             | UUID          | FK -> Shipment      |
| `status`                 | BookingStatus | default `CONFIRMED` |
| `createdAt`, `updatedAt` | timestamptz   | timestamps          |

Relations: `shipment`, `allocations`. Index: `[shipmentId, status]`.

### BookingAllocation

| Field                     | Type               | Notes                             |
| ------------------------- | ------------------ | --------------------------------- |
| `id`                      | UUID               | PK                                |
| `bookingId`               | UUID               | FK -> Booking (onDelete Cascade)  |
| `truckId`                 | UUID               | FK -> Truck                       |
| `palletCount`             | Int                | positive integer                  |
| `status`                  | AllocationStatus   | default `ACTIVE`                  |
| `createdAt`, `releasedAt` | timestamptz        | timestamps                        |
| `sourceRescueAllocations` | RescueAllocation[] | relation "RescueSourceAllocation" |

Indexes: `[truckId, status]`, `[bookingId]`.

### Emergency

| Field                    | Type            | Notes                                    |
| ------------------------ | --------------- | ---------------------------------------- |
| `id`                     | UUID            | PK                                       |
| `truckId`                | UUID            | FK -> Truck                              |
| `type`                   | EmergencyType   | `COOLING_FAILURE` / `TEMPERATURE_BREACH` |
| `severity`               | Severity        | `LOW`/`MEDIUM`/`HIGH`/`CRITICAL`         |
| `status`                 | EmergencyStatus | default `DETECTED`                       |
| `description`            | String          | required, length-limited                 |
| `observedTemp`           | Decimal(5,2)?   | optional observed temperature            |
| `createdAt`, `updatedAt` | timestamptz     | timestamps                               |

Relations: `truck`, `rescuePlans`. Indexes: `[truckId, status]`, `[status, severity]`.

### RescuePlan

| Field                    | Type             | Notes                                                                                                                                         |
| ------------------------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                     | UUID             | PK                                                                                                                                            |
| `emergencyId`            | UUID             | FK -> Emergency                                                                                                                               |
| `status`                 | RescuePlanStatus | default `PENDING_APPROVAL`                                                                                                                    |
| `version`                | Int              | optimistic lock default 1                                                                                                                     |
| `plannerVersion`         | String           | default `heuristic-v1`                                                                                                                        |
| `score`                  | Decimal(6,2)?    | optional overall score                                                                                                                        |
| `explanation`            | Json             | candidates, rejected candidates, reasons, score breakdowns, completeness flag, incomplete flag, limitations, local triage `assistant` summary |
| `approvedBy`             | String?          | dispatcher label                                                                                                                              |
| `decisionReason`         | String?          | rejection/decision reason                                                                                                                     |
| `createdAt`, `updatedAt` | timestamptz      | timestamps                                                                                                                                    |

Relations: `emergency`, `allocations`. Index: `[emergencyId, status]`.

### RescueAllocation

| Field                | Type                   | Notes                                                       |
| -------------------- | ---------------------- | ----------------------------------------------------------- |
| `id`                 | UUID                   | PK                                                          |
| `rescuePlanId`       | UUID                   | FK -> RescuePlan (onDelete Cascade)                         |
| `truckId`            | UUID                   | FK -> Truck                                                 |
| `shipmentId`         | UUID                   | FK -> Shipment                                              |
| `palletCount`        | Int                    | positive integer                                            |
| `status`             | RescueAllocationStatus | default `PROPOSED`                                          |
| `sourceAllocationId` | UUID?                  | FK -> BookingAllocation (relation "RescueSourceAllocation") |
| `createdAt`          | timestamptz            | timestamp                                                   |

Indexes: `[truckId, status]`, `[rescuePlanId]`, `[shipmentId, status]`.

### IdempotencyRecord

| Field                    | Type              | Notes                                           |
| ------------------------ | ----------------- | ----------------------------------------------- |
| `id`                     | UUID              | PK                                              |
| `scope`                  | IdempotencyScope  | `BOOKING` or `EMERGENCY`, default `BOOKING`     |
| `key`                    | String            | scoped by `scope`; unique together with `scope` |
| `requestHash`            | String            | canonical normalized request hash               |
| `status`                 | IdempotencyStatus | default `PROCESSING`                            |
| `response`               | Json?             | stored response payload                         |
| `createdAt`, `updatedAt` | timestamptz       | timestamps                                      |

Indexes: unique `[scope, key]`, `[createdAt]`.

### AuditLog

| Field        | Type        | Notes                             |
| ------------ | ----------- | --------------------------------- |
| `id`         | UUID        | PK                                |
| `actor`      | String      | e.g. `system` or dispatcher label |
| `action`     | String      | e.g. `BOOKING_CREATED`            |
| `entityType` | String      | e.g. `BOOKING`, `TRUCK`           |
| `entityId`   | String      | entity ID                         |
| `metadata`   | Json?       | structured context; no secrets    |
| `createdAt`  | timestamptz | append-only timestamp             |

Indexes: `[entityType, entityId, createdAt]`, `[createdAt]`.

## 6. Capacity Accounting Policy

Active capacity-consuming states for the prototype:

- `BookingAllocation` consumes capacity while `status = ACTIVE` and parent booking is `CONFIRMED` or `DISRUPTED`, unless released.
- Cancelled or completed bookings do not consume capacity (consistent policy; release allocations on cancel).
- Active rescue reservations (`RescueAllocation` with status `RESERVED`/`DISPATCHED`, as defined by implementation) must be included in the capacity sum alongside booking allocations. Do not omit one allocation type.
- Rescue approval must not double-count the same cargo: create destination reservation and transfer/release the matching source `BookingAllocation` quantity atomically.
- Capacity calculations occur inside the same transaction that locks affected truck rows.
- Never store a mutable `availableCapacity` column as source of truth; derive `allocatedPallets` and `availablePallets` from allocation rows.

### Capacity query

Conceptual query (adapt quoted identifiers to Prisma migration names):

```sql
SELECT t.id, t.total_capacity,
       COALESCE(SUM(ba.pallet_count), 0) AS allocated_booking_pallets
FROM "Truck" t
LEFT JOIN "BookingAllocation" ba
  ON ba.truck_id = t.id
 AND ba.status = 'ACTIVE'
WHERE t.id = $1
GROUP BY t.id;
```

Combine with active rescue reservations in the same capacity ledger/service helper.

## 7. Indexing and Performance

Required indexes (present/mirrored in schema):

- `Truck.truckNumber` unique; `Truck.status`.
- `TruckTemperatureZone.truckId`.
- `Shipment.reference` unique; `Shipment(origin, destination)`; `Shipment.status`.
- `Booking(shipmentId, status)`.
- `BookingAllocation(truckId, status)`, `(bookingId)`.
- `Emergency(truckId, status)`, `(status, severity)`.
- `RescuePlan(emergencyId, status)`.
- `RescueAllocation(truckId, status)`, `(rescuePlanId)`, `(shipmentId, status)`.
- `IdempotencyRecord(scope, key)` unique, `(createdAt)`.
- `AuditLog(entityType, entityId, createdAt)`, `(createdAt)`.

Consider partial unique index/custom SQL migration for one active rescue plan per emergency if required; enforce transaction-safe service invariants as well. Use bounded pagination and avoid N+1 queries by aggregating capacity with grouped queries or Prisma includes limited to needed rows.

## 8. Database Migrations

Local development:

```bash
cd backend
cp .env.example .env
pnpm install
pnpm prisma:generate
pnpm prisma:migrate        # prisma migrate dev, creates/applies migrations
```

Apply existing migrations in deployment/container:

```bash
pnpm prisma:deploy         # prisma migrate deploy
```

The container entrypoint runs migrations (and deterministic seed) before starting the API. For schema changes, update `backend/prisma/schema.prisma`, generate a migration, review the SQL (including CHECK constraints/partial indexes that Prisma schema cannot express), and apply.

Recommended SQL-level invariants where applicable:

- `totalCapacity > 0`, `palletCount > 0`, `minTemp <= maxTemp`.
- `latitude` between -90 and 90; `longitude` between -180 and 180.
- One active booking per shipment / one active rescue plan per emergency, enforced via transaction-safe service invariants plus partial unique/index strategy where practical.

Decimal caution: convert Prisma `Decimal` values to validated numbers at service boundaries; avoid floating-point comparisons beyond documented tolerance for temperature checks.

## 9. Seed Data

`backend/src/seed/seed.ts` is deterministic and idempotent and populates every table. Fleet (all with coordinates):

| Truck     | Capacity | Temperature zone | Status         | Route               |
| --------- | -------: | ---------------- | -------------- | ------------------- |
| TRUCK-001 |       10 | -25 to -15°C     | OUT_OF_SERVICE | Dhaka -> Chattogram |
| TRUCK-002 |        8 | 2 to 8°C         | MAINTENANCE    | Dhaka -> Chattogram |
| TRUCK-003 |       12 | -25 to -15°C     | AVAILABLE      | Dhaka -> Chattogram |
| TRUCK-004 |       10 | 2 to 8°C         | AVAILABLE      | Dhaka -> Sylhet     |
| TRUCK-005 |        8 | -22 to -18°C     | MAINTENANCE    | Dhaka -> Khulna     |

Shipments and operational data:

- `SHIP-SEED-1001`: frozen, 8 pallets, -22..-18°C, BOOKED, active allocation 8 on TRUCK-001 (2 free slots remain for concurrency demo), HIGH urgency, deliveryBy 2026-12-26T12:00:00Z.
- `SHIP-SEED-1002`: chilled, 4 pallets, 2..8°C, BOOKED, active allocation 4 on TRUCK-002, MEDIUM urgency.
- `SHIP-SEED-1003`: frozen, 6 pallets, -22..-18°C, DRAFT, Dhaka -> Khulna, HIGH urgency (split-booking demo).
- Emergencies: `COOLING_FAILURE` CRITICAL PENDING_APPROVAL on TRUCK-001 (fixed ID) and `TEMPERATURE_BREACH` HIGH DETECTED on TRUCK-002 (fixed ID).
- Rescue plan: one deterministic `RescuePlan` for the TRUCK-001 emergency built with `buildRescuePlanDraft` (PENDING_APPROVAL, version 1, heuristic-v1, complete) with one PROPOSED `RescueAllocation` on TRUCK-003 linked to the source booking allocation.
- Audit + idempotency: 13 deterministic `AuditLog` events (truck created, booking/allocation created, emergency created, truck status changed, rescue plan generated) and one COMPLETED `IdempotencyRecord` for the seeded booking.
- TRUCK-001 leaves exactly 2 free slots for the concurrent last-slot scenario.
- TRUCK-005 (MAINTENANCE, frozen-compatible) and TRUCK-004 (chilled, different temperature range and route) support exclusion/route-policy demonstrations.
- Seed runs with `pnpm db:seed`; safe to run repeatedly (upsert/fixed-ID style; resets seeded emergency/plan state).

## 10. Backend Stack and Setup

| Piece      | Choice                                          |
| ---------- | ----------------------------------------------- |
| Language   | TypeScript (strict), Node >= 20, ESM            |
| HTTP       | Express 5                                       |
| Database   | PostgreSQL 16                                   |
| ORM        | Prisma 6                                        |
| Validation | Zod at HTTP boundary                            |
| Logging    | Winston                                         |
| Tests      | Vitest + Supertest                              |
| Build      | tsup (ESM, bundles server and seed)             |
| Containers | `backend/Dockerfile`, root `docker-compose.yml` |

Scripts (`backend/package.json`): `pnpm dev`, `pnpm build`, `pnpm start`, `pnpm typecheck`, `pnpm test`, `pnpm test:unit`, `pnpm test:integration`, `pnpm prisma:generate`, `pnpm prisma:migrate`, `pnpm prisma:deploy`, `pnpm db:seed`, `pnpm check`.

## 11. Backend Folder Structure and Module Responsibilities

```text
backend/
├── prisma/schema.prisma + migrations/
├── src/
│   ├── server.ts, app.ts
│   ├── bootstrap/  env, database, redis, logger, shutdown, index
│   ├── shared/     error.ts, http.ts, async.ts, pagination.ts, idempotency.ts, idempotencyStore.ts, cache.ts, locks.ts, retry.ts, request.ts
│   ├── features/
│   │   ├── health/
│   │   ├── trucks/
│   │   ├── bookings/
│   │   ├── emergencies/
│   │   ├── rescue/
│   │   ├── audit/
│   │   └── dashboard/
│   └── seed/seed.ts
├── tests/unit, tests/integration
├── Dockerfile, docker-entrypoint.sh, README.md
```

Feature files: `.router.ts` (routes only), `.controller.ts` (validate + call service + envelope), `.validation.ts` (Zod schemas; reject unknown fields), `.service.ts` (business invariants/transactions/locks/audit), `.model.ts` (Prisma data access), `.types.ts` (module types).

Shared helpers:

- `error.ts`: `AppError`, `notImplemented`, `errorHandler`, `notFoundHandler`; maps validation errors and known codes; never leaks raw errors.
- `http.ts`: success envelope `{ data, meta? }`.
- `async.ts`: `asyncHandler` wrapper.
- `pagination.ts`: bounded page/limit parsing and meta.
- `idempotency.ts`: stable canonical hashing of validated requests + key checks.
- `request.ts`: header (`Idempotency-Key`) and query extraction.

Bootstrap:

- `env.ts`: Zod-validated environment (`NODE_ENV`, `PORT`, `DATABASE_URL`, `CORS_ORIGIN`, `LOG_LEVEL`), fail fast on invalid config.
- `database.ts`: Prisma client + `checkDatabase()` for readiness.
- `logger.ts`: Winston structured logger.
- `shutdown.ts` + `server.ts`: bootstrap, listen, graceful shutdown.

## 12. Core Feature Implementations and Data Flow

### Transaction and locking requirements

- Capacity, booking and rescue approval writes run in one PostgreSQL transaction.
- Lock affected `Truck` rows with `SELECT ... FOR UPDATE` in stable sorted ID order, consistently across booking and rescue approval.
- Re-read truck status, temperature zones and derived capacity inside the same transaction before allocating or approving.
- Keep idempotency record creation/replay, booking/allocation writes and stored response in the same transaction.
- Approval uses a conditional transition on `status = PENDING_APPROVAL` and `version = expectedVersion`, revalidates candidate trucks inside the transaction, and transfers/releases source allocation plus destination reservation atomically without double counting.
- Bounded retries are allowed only for safe transient conflicts; never retry a non-idempotent side effect blindly.
- Do not swallow transaction errors; let the transaction roll back completely and map domain failures to documented error codes.

### Trucks (`trucks/`)

- List/detail include capacity breakdown derived from active allocations + active rescue reservations; support status/search and bounded pagination.
- Create validates unique `truckNumber`, positive `totalCapacity`, valid zones; writes audit event.
- Update/status change validates capacity cannot fall below allocated capacity; preserves allocation records; writes audit event.
- `GET /api/trucks` (and pagination), `GET /api/trucks/:truckId`, `POST /api/trucks`, `PATCH /api/trucks/:truckId`, `DELETE /api/trucks/:truckId`.
- Delete runs the full transactional cascade (zones, allocations, affected bookings/shipments, emergencies, rescue plans/allocations), preserves audit logs and records `TRUCK_DELETED`.

### Bookings (`bookings/`)

`POST /api/bookings` transaction flow:

1. Require `Idempotency-Key` (400 `IDEMPOTENCY_KEY_REQUIRED` if missing).
2. Zod-validate the shipment payload; reject malformed/unknown fields.
3. Compute canonical request hash.
4. Check/create idempotency record inside the transaction: existing record for the same key and same hash returns stored response; different hash -> `409 IDEMPOTENCY_KEY_REUSED`; concurrent same key serialized by the unique constraint/database mechanism.
5. Find eligible trucks (`AVAILABLE`, temperature covers shipment range, route preference).
6. Begin PostgreSQL transaction; lock truck rows in sorted ID order (`SELECT ... FOR UPDATE`).
7. Re-read truck status/zones and aggregate active capacity; deterministic allocation (route fit, then remaining capacity descending, then stable truck ID); allocate only if total eligible capacity covers the full count.
8. If insufficient: raise `409 INSUFFICIENT_CAPACITY`; transaction rolls back with no booking/allocation rows. `SHIPMENT_ALREADY_BOOKED` for duplicate active shipment (409); `NO_TEMPERATURE_COMPATIBLE_TRUCK` (422) when no compatible truck.
9. Create Shipment/Booking/BookingAllocation rows; update shipment status; persist idempotency record response and audit event in the same transaction; commit.
10. List/get/cancel: cancel releases active allocations in one transaction, is idempotent/clear already-cancelled response, writes audit event.
11. Edit (`PATCH /api/bookings/:bookingId`): only active bookings (CONFIRMED/DISRUPTED) are editable; lock booking and trucks in sorted order, remove existing allocations in the transaction, recompute capacity and deterministically reallocate, update shipment fields, insert fresh active allocations, audit `BOOKING_UPDATED`; insufficient capacity rolls back and restores original allocations. `BOOKING_NOT_EDITABLE` (409) for inactive bookings.
12. Delete (`DELETE /api/bookings/:bookingId`): remove related rescue plans/allocations, booking allocations, booking, and orphaned shipment in one transaction; audit `BOOKING_DELETED`; audit logs preserved.

### Idempotency

- Durable in `IdempotencyRecord`, scoped `(scope, key)` unique (`BOOKING` for bookings, `EMERGENCY` for emergency/IoT alert creation); store canonical hash + stored response/status in the same transaction as creation.
- Normalize strings before hashing; hash stable canonical payload representation (not raw JSON order).
- Never use in-memory Map; handle concurrent same-key requests safely (unique violation/serialization) without creating a second booking/emergency.
- Same key + same hash replays stored original response; same key + different hash returns `409 IDEMPOTENCY_KEY_REUSED`; audit conflict with `scope`.
- Critical write transactions use bounded retries (`src/shared/retry.ts`) only for known transient PostgreSQL conflicts; `AppError`/business errors are never retried. Read-only `/api` GET responses are cached in Redis (`src/shared/cache.ts`, version key `coldchain:cache:version`, default TTL 60s) and invalidated on successful mutations; `/api` responses send `Cache-Control: no-store` so browsers do not locally cache. Capacity/idempotency/rescue state is never served from Redis; no message queue.

### Emergencies (`emergencies/`)

- `POST /api/emergencies` requires `Idempotency-Key` and claims an `EMERGENCY` scope idempotency record in the transaction: replay returns the stored `EmergencyDto`; different payload returns `409 IDEMPOTENCY_KEY_REUSED` with `IDEMPOTENCY_CONFLICT` audit; only one emergency/status change/audit is written for concurrent same-key retries. Validate truck ID, type, severity, description, observedTemp; apply truck status policy (`COOLING_FAILURE` -> `OUT_OF_SERVICE`; explicit documented policy for `TEMPERATURE_BREACH`), find active allocations on truck -> affected shipments/pallet quantities, persist that snapshot in `Emergency.affectedShipments`, write audit events; return the emergency and affected shipments. List/detail read the stored snapshot so later booking cancellations or rescue plans do not rewrite historical affected cargo.
- `GET /api/emergencies` filters status/severity/type + pagination; `GET /api/emergencies/:emergencyId` returns emergency, stored affected cargo snapshot and associated rescue plans.
- `DELETE /api/emergencies/:emergencyId` removes the emergency's rescue plans/allocations and emergency in one locked transaction; audit `EMERGENCY_DELETED`.
- Global search (`GET /api/search?q=`) searches trucks, bookings/shipments, emergencies, rescue plans and locations case-insensitively with capped, deterministic groups.
- Frozen/out-of-service truck never eligible as rescue candidate.

### Rescue planner and decisions (`rescue/`)

- `rescue.planner.ts`: `PLANNER_VERSION = "heuristic-v1"`, weights module `distance:40, eta:30, capacityFit:20, routeCompatibility:10`.
- Stage A deterministic filters: candidate `AVAILABLE`, not affected truck, temperature zone covers shipment range, sufficient remaining capacity, explicit route policy, not already committed incompatibly. Rejections recorded with reasons.
- Stage B scoring only eligible candidates; normalize factors 0–100; deterministic tie-breaks; missing location/ETA -> documented neutral policy + limitation in response explanation.
- Output includes proposed pallet quantities, eligibility/reject reasons, score + breakdown, planner version, creation timestamp, completeness flag; incomplete plan cannot be approved as complete. Same input -> same ordering/scores.
- Local AI-assisted triage boundary (`rescue.triage.ts`, `local-heuristic` / `local-triage-v1`) persists an advisory `assistant` summary/recommendation/riskFlags/candidateNotes under the explanation JSON and returns it in generation/detail responses; it never overrides deterministic eligibility, capacity, scoring, ordering, proposals or completeness and requires no paid API/external model.
- `POST /api/emergencies/:emergencyId/plan` creates `RescuePlan` (`PENDING_APPROVAL`, explanation JSON) + `RescueAllocation` proposals (`PROPOSED`); does not reserve capacity or dispatch. Generation is only allowed for emergency statuses `DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `REJECTED`; any other status returns `409 RESCUE_PLAN_ALREADY_PROCESSED` before a plan is created.
- `GET /api/emergencies/:emergencyId/plans`, `GET /api/rescue-plans/:rescuePlanId`, `DELETE /api/rescue-plans/:rescuePlanId` (cascades allocations and audits `RESCUE_PLAN_DELETED`).
- Approval transaction: start tx; conditional transition where `status = PENDING_APPROVAL` and `version = expectedVersion` (affected rowcount exactly one else 409 `RESCUE_PLAN_ALREADY_PROCESSED`); lock candidate trucks in sorted ID order; revalidate status/temperature/capacity (`RESCUE_CAPACITY_CHANGED` if changed); atomically create destination rescue reservations and release/transfer corresponding source booking allocation quantity without double counting; update plan/emergency state consistently (`APPROVED` -> `DISPATCHED` per chosen state machine); write audit events; commit. Approval retry must not duplicate dispatch. Two concurrent approvals -> one success, one conflict.
- Reject: only pending plan; conditional transition with version; record dispatcher label, reason, timestamp, audit event; rejected plan cannot later be approved.

### Audit (`audit/`)

- `GET /api/audit-logs` filters `entityType`, `entityId`, `action`, `from`, `to`, page/limit.
- Append-only writes for truck changes/deletes, booking create/edit/cancel/delete, allocation changes, emergency changes/deletes, rescue plan generate/approve/reject/delete/dispatch and idempotency conflicts. Metadata structured, no secrets/personal data. Audit entries are never deleted by any cascade operation.
- Actor label from `system` or dispatcher input.

### Dashboard (`dashboard/`)

- `GET /api/dashboard/overview` returns `totalTrucks`, `availableTrucks`, `activeBookings`, `activeEmergencies`, `pendingRescuePlans`, `totalPalletCapacity`, `allocatedPallets`, `availablePallets`; all derived from database state, never hardcoded.

### Health (`health/`)

- `GET /health` and `GET /api/health` return `{ data: { status: "ok", service: "rajtech-api" } }`.
- `GET /health/ready` checks PostgreSQL; on failure returns 503 `DATABASE_UNAVAILABLE`; on success includes `redis: "up" | "down"` without failing when Redis is unavailable (cache bypass).

## 13. Error Handling, Logging, Validation, Security

- One typed `AppError` and one error middleware; stable envelopes and documented codes/statuses (see `skills/api-spec-writer/API.md`).
- Never return raw DB errors/SQL/stack traces/secrets; log and return `INTERNAL_ERROR` 500 for unexpected errors.
- Validate every external input at HTTP boundary with Zod; reject unknown fields where practical; UUID params, positive int palletCount, finite temperatures `min <= max`, bounded pagination (default 20, max 100), supported enums, non-empty length-limited strings; normalize before hashing.
- Log request ID/method/URL/status/duration and structured errors; don't log credentials/full sensitive payloads. Log transaction conflict retries.
- Never trust client-supplied capacity, totals, scores, eligibility, allocations or idempotency response; recompute server-side.
- No auth in this prototype by assignment scope.

## 14. Scalability and Performance Considerations

MVP keeps one PostgreSQL service plus Redis Stack for non-authoritative read-response caching; use indexed lookups, grouped capacity aggregation, bounded pagination, select only required fields and avoid N+1 queries. Use transactions around capacity/rescue writes; lock ordered truck rows. Keep allocation selection efficient (eligible fleet is small in prototype). Redis Stack caches `/api` GET responses with TTL + version invalidation and is inspectable via RedisInsight (`http://localhost:8001`); do not add a message queue for the synchronous transactional core and never read authoritative capacity/rescue/idempotency state from cache. The only external side effects are the best-effort local MailHog booking-confirmation and rescue-dispatch emails (never retried, never fail the operation, never resent on replay, failed/duplicate requests or losing concurrent approvals). Future: partial indexes, read replicas, async dispatch outbox with idempotent external side effects (out of scope).

## 15. Environment Variables and Local Backend Commands

See `backend/.env.example`:

```env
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
```

Run locally (PostgreSQL, Redis Stack and MailHog via `docker compose up -d db redis mailhog` from repo root or local Postgres 16 + Redis Stack + MailHog):

```bash
cd backend
cp .env.example .env
pnpm install
pnpm prisma:generate
pnpm prisma:migrate
pnpm db:seed
pnpm dev            # http://localhost:4000
```

Verify:

```bash
pnpm typecheck
pnpm test           # unit tests; integration requires real PostgreSQL
pnpm build
pnpm check
```

Integration tests must run against real PostgreSQL, never SQLite or mocks. See `skills/testing-writer/TESTING.md` and `skills/debugging-writer/DEBUGGING.md`.

---

## Reference: Database Schema and Data Model

> Archival migrated requirement content so this skill stays self-contained. The primary sections above are authoritative if they differ.

### Database Schema and Data Model

#### 1. Database

- Engine: PostgreSQL.
- ORM: Prisma.
- Primary identifiers: UUID.
- Time storage: PostgreSQL `timestamptz`, represented as JavaScript `Date`.
- Temperature: Celsius, stored as decimal values.
- Pallet capacity and pallet quantities: integers.
- Use foreign keys and database constraints wherever practical.

#### 2. Entity Overview

| Entity               | Purpose                                             |
| -------------------- | --------------------------------------------------- |
| Truck                | Refrigerated vehicle                                |
| TruckTemperatureZone | One temperature range supported by a truck          |
| Shipment             | Cargo requirements                                  |
| Booking              | Booking lifecycle                                   |
| BookingAllocation    | Truck-wise reservation of shipment pallets          |
| Emergency            | Disruption affecting a truck and its cargo          |
| RescuePlan           | Proposed emergency transfer                         |
| RescueAllocation     | Proposed/approved pallet transfer to a rescue truck |
| IdempotencyRecord    | Durable request replay protection                   |
| AuditLog             | Append-only activity history                        |

#### 3. Relationship Rules

- One truck has many temperature zones.
- One shipment may have multiple bookings over its lifecycle only if the product policy explicitly permits it. For this prototype, enforce one active booking per shipment.
- One booking has one or more booking allocations.
- One truck may receive many allocations.
- One emergency affects one truck and may concern multiple shipments through affected cargo records or derived active allocations.
- One emergency may have multiple rescue plans, but only one plan may be actively approved/dispatched at a time.
- One rescue plan has multiple proposed rescue allocations.
- Idempotency records are unique by `(scope, key)` and store the request hash and response.
- Audit logs reference entities polymorphically using entity type and ID. Avoid pretending a polymorphic ID is a relational foreign key.

#### 4. Capacity Accounting

Define active capacity-consuming allocation states explicitly.

For the prototype:

- Booking allocations consume capacity when their booking is `CONFIRMED` or `DISRUPTED` and the allocation has not been released.
- Cancelled or completed bookings do not consume capacity, subject to the chosen completion policy.
- Rescue allocation must not double-count the same cargo on both the distressed truck and the rescue truck. The approval transaction should atomically create the transfer and release/deactivate the corresponding source allocation quantity.
- Capacity calculations must happen inside the same transaction that locks the affected truck rows.

Prefer an explicit allocation status or `releasedAt` field so capacity queries do not rely on ambiguous parent state alone.

#### 5. Prisma Schema Blueprint

The following is a practical starting schema. Review generated migrations and add SQL-level checks for invariants Prisma schema syntax cannot express.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum TruckStatus {
  AVAILABLE
  IN_TRANSIT
  OUT_OF_SERVICE
  MAINTENANCE
}

enum ShipmentStatus {
  DRAFT
  BOOKED
  DISRUPTED
  COMPLETED
  CANCELLED
}

enum BookingStatus {
  CONFIRMED
  CANCELLED
  DISRUPTED
  COMPLETED
}

enum AllocationStatus {
  ACTIVE
  RELEASED
  TRANSFERRED
}

enum EmergencyType {
  COOLING_FAILURE
  TEMPERATURE_BREACH
}

enum Severity {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}

enum EmergencyStatus {
  DETECTED
  PLANNING
  PENDING_APPROVAL
  APPROVED
  DISPATCHED
  COMPLETED
  REJECTED
  CANCELLED
  FAILED
}

enum RescuePlanStatus {
  PENDING_APPROVAL
  APPROVED
  REJECTED
  DISPATCHED
  FAILED
  CANCELLED
}

enum RescueAllocationStatus {
  PROPOSED
  RESERVED
  DISPATCHED
  CANCELLED
}

enum IdempotencyStatus {
  PROCESSING
  COMPLETED
  FAILED
}

enum IdempotencyScope {
  BOOKING
  EMERGENCY
}

model Truck {
  id             String       @id @default(uuid()) @db.Uuid
  truckNumber    String       @unique
  status         TruckStatus  @default(AVAILABLE)
  totalCapacity  Int
  origin         String?
  destination    String?
  region         String?
  latitude       Decimal?     @db.Decimal(9, 6)
  longitude      Decimal?     @db.Decimal(9, 6)
  createdAt      DateTime     @default(now()) @db.Timestamptz(6)
  updatedAt      DateTime     @updatedAt @db.Timestamptz(6)

  temperatureZones TruckTemperatureZone[]
  allocations      BookingAllocation[]
  rescueAllocations RescueAllocation[]

  @@index([status])
}

model TruckTemperatureZone {
  id        String   @id @default(uuid()) @db.Uuid
  truckId   String   @db.Uuid
  minTemp   Decimal  @db.Decimal(5, 2)
  maxTemp   Decimal  @db.Decimal(5, 2)
  truck     Truck    @relation(fields: [truckId], references: [id], onDelete: Cascade)

  @@index([truckId])
}

model Shipment {
  id              String         @id @default(uuid()) @db.Uuid
  reference       String         @unique
  palletCount     Int
  requiredMinTemp Decimal        @db.Decimal(5, 2)
  requiredMaxTemp Decimal        @db.Decimal(5, 2)
  origin          String
  destination     String
  urgency         Severity       @default(MEDIUM)
  status          ShipmentStatus @default(DRAFT)
  deliveryBy      DateTime?      @db.Timestamptz(6)
  createdAt       DateTime       @default(now()) @db.Timestamptz(6)
  updatedAt       DateTime       @updatedAt @db.Timestamptz(6)

  bookings Booking[]

  @@index([status])
  @@index([origin, destination])
}

model Booking {
  id          String        @id @default(uuid()) @db.Uuid
  shipmentId  String        @db.Uuid
  status      BookingStatus @default(CONFIRMED)
  createdAt   DateTime      @default(now()) @db.Timestamptz(6)
  updatedAt   DateTime      @updatedAt @db.Timestamptz(6)

  shipment    Shipment             @relation(fields: [shipmentId], references: [id])
  allocations BookingAllocation[]

  @@index([shipmentId, status])
}

model BookingAllocation {
  id          String           @id @default(uuid()) @db.Uuid
  bookingId   String           @db.Uuid
  truckId     String           @db.Uuid
  palletCount Int
  status      AllocationStatus @default(ACTIVE)
  createdAt   DateTime         @default(now()) @db.Timestamptz(6)
  releasedAt  DateTime?        @db.Timestamptz(6)

  booking Booking @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  truck   Truck   @relation(fields: [truckId], references: [id])

  @@index([truckId, status])
  @@index([bookingId])
}

model Emergency {
  id                String          @id @default(uuid()) @db.Uuid
  truckId           String          @db.Uuid
  type              EmergencyType
  severity          Severity
  status            EmergencyStatus @default(DETECTED)
  description       String
  observedTemp      Decimal?        @db.Decimal(5, 2)
  affectedShipments Json            @default("[]")
  createdAt         DateTime        @default(now()) @db.Timestamptz(6)
  updatedAt         DateTime        @updatedAt @db.Timestamptz(6)

  rescuePlans RescuePlan[]

  @@index([truckId, status])
  @@index([status, severity])
}

model RescuePlan {
  id          String           @id @default(uuid()) @db.Uuid
  emergencyId String           @db.Uuid
  status      RescuePlanStatus @default(PENDING_APPROVAL)
  version     Int              @default(1)
  plannerVersion String        @default("heuristic-v1")
  score       Decimal?         @db.Decimal(6, 2)
  explanation Json
  approvedBy  String?
  decisionReason String?
  createdAt   DateTime         @default(now()) @db.Timestamptz(6)
  updatedAt   DateTime         @updatedAt @db.Timestamptz(6)

  emergency   Emergency          @relation(fields: [emergencyId], references: [id])
  allocations RescueAllocation[]

  @@index([emergencyId, status])
}

model RescueAllocation {
  id              String                 @id @default(uuid()) @db.Uuid
  rescuePlanId    String                 @db.Uuid
  truckId         String                 @db.Uuid
  shipmentId      String                 @db.Uuid
  palletCount     Int
  status          RescueAllocationStatus @default(PROPOSED)
  createdAt       DateTime               @default(now()) @db.Timestamptz(6)

  rescuePlan RescuePlan @relation(fields: [rescuePlanId], references: [id], onDelete: Cascade)
  truck      Truck      @relation(fields: [truckId], references: [id])

  @@index([truckId, status])
  @@index([rescuePlanId])
}

model IdempotencyRecord {
  id          String            @id @default(uuid()) @db.Uuid
  scope       IdempotencyScope  @default(BOOKING)
  key         String
  requestHash String
  status      IdempotencyStatus @default(PROCESSING)
  response    Json?
  createdAt   DateTime          @default(now()) @db.Timestamptz(6)
  updatedAt   DateTime          @updatedAt @db.Timestamptz(6)

  @@unique([scope, key])
  @@index([createdAt])
}

model AuditLog {
  id         String   @id @default(uuid()) @db.Uuid
  actor      String
  action     String
  entityType String
  entityId   String
  metadata   Json?
  createdAt  DateTime @default(now()) @db.Timestamptz(6)

  @@index([entityType, entityId, createdAt])
  @@index([createdAt])
}
```

#### 6. Important Schema Corrections Before Migration

The schema above is a blueprint, not a complete guarantee of every business invariant.

1. Add a `ShipmentAllocationSource` or explicit source-allocation reference to `RescueAllocation` if rescue transfers must identify exactly which source allocation quantity is being moved.
2. Decide whether a shipment can have multiple bookings. If only one booking is allowed, enforce the rule with a unique constraint or a transaction-safe service invariant.
3. Add database `CHECK` constraints:
   - `totalCapacity > 0`
   - `palletCount > 0`
   - `minTemp <= maxTemp`
   - `latitude` between -90 and 90
   - `longitude` between -180 and 180
4. Add an appropriate uniqueness strategy for one active rescue plan per emergency. A partial unique index may be added through a custom SQL migration.
5. Use `Decimal` values carefully in TypeScript. Convert them to validated numbers or decimal-safe values at service boundaries. Avoid floating-point comparisons for strict temperature constraints.
6. Consider adding `updatedAt` and optimistic version fields to entities whose state is changed concurrently.
7. Add a `DispatcherDecision` table if multiple approval decisions, rejected attempts, or a formal approval history need to be preserved. AuditLog is sufficient for the prototype.

#### 7. Capacity Query

Capacity must be calculated from active allocations, not a stale `availableCapacity` field.

Conceptually:

```sql
SELECT
  t.id,
  t.total_capacity,
  COALESCE(SUM(ba.pallet_count), 0) AS allocated
FROM "Truck" t
LEFT JOIN "BookingAllocation" ba
  ON ba.truck_id = t.id
 AND ba.status = 'ACTIVE'
WHERE t.id = $1
GROUP BY t.id;
```

Adapt quoted table and column names to the actual Prisma migration naming convention. Include active rescue reservations in the same capacity ledger or unify booking and rescue reservations into a single allocation table. Do not omit one allocation type from the capacity sum.

#### 8. Required Indexes

- `Truck.truckNumber` unique.
- `Truck.status`.
- `TruckTemperatureZone.truckId`.
- `Shipment.reference` unique.
- `Shipment(origin, destination)`.
- `Booking(shipmentId, status)`.
- `BookingAllocation(truckId, status)`.
- `Emergency(truckId, status)`.
- `Emergency(status, severity)`.
- `RescuePlan(emergencyId, status)`.
- `RescueAllocation(truckId, status)`.
- `IdempotencyRecord(scope, key)` unique.
- `AuditLog(entityType, entityId, createdAt)`.

#### 9. Transaction and Locking Requirements

For booking:

1. Start transaction.
2. Find candidate truck IDs.
3. Lock rows in sorted ID order using `SELECT ... FOR UPDATE`.
4. Re-read truck status and temperature zones.
5. Aggregate all active capacity-consuming allocations.
6. Run deterministic allocation.
7. Create booking and all allocation rows.
8. Store idempotency response.
9. Write audit event.
10. Commit.

For rescue approval:

1. Start transaction.
2. Conditionally update plan where `status = PENDING_APPROVAL` and `version = expectedVersion`.
3. If affected row count is not exactly one, return conflict.
4. Lock all candidate trucks in sorted ID order.
5. Revalidate eligibility and capacity.
6. Transfer/release source allocation quantity and create destination reservations atomically.
7. Update emergency / plan state.
8. Write audit events.
9. Commit.

Use a consistent lock order across booking and rescue operations to reduce deadlocks. Handle known serialization/deadlock errors with a small bounded retry policy only when the operation is safe to retry.
