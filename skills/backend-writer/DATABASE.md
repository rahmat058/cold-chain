# ColdChain Pro — Database and Backend Guide (skills/backend-writer/DATABASE.md)

> Source of truth for database schema and backend implementation. Derived from `skills/api-spec-writer/API.md`, `skills/plan-writer/PLAN.md`, `backend/README.md`, `backend/prisma/schema.prisma`, and `rules/scoped/backend.md`.

## 1. Database Overview

- Engine: PostgreSQL 16.
- ORM: Prisma 6 (`prisma-client-js`).
- Primary identifiers: UUID (`@db.Uuid`).
- Timestamps: PostgreSQL `timestamptz(6)`, represented as JS `Date`.
- Temperature: Celsius stored as `Decimal(5, 2)`.
- Capacity/pallet quantities: integers.
- Migrations: `backend/prisma/migrations/` (`0001_init`, `0002_emergency_affected_shipments`, `0003_idempotency_scope`, `0004_v1_prd_alignment`).
- Constraints/foreign keys: defined in Prisma and SQL migrations where applicable.
- PRD v1 additions: `Hub` table with optional `Truck`/`Shipment` origin/destination links, `Truck.version` optimistic counter, `RescuePlan.revision` (renamed from `version`), `TelemetryReading` table, `EmergencyType` extended with `BREAKDOWN`/`DELAY`, `IdempotencyScope` extended with `TELEMETRY`, `IdempotencyRecord.statusCode`/`expiresAt`, and the derived (non-persisted) `TruckSlot` read projection.
- No SQLite substitute for concurrency tests; no in-memory idempotency/capacity.

## 2. Entity Overview

| Entity                 | Purpose                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `Hub`                  | Physical origin/destination hub (`code` unique, `name`, optional `region`, `latitude`, `longitude`)                                        |
| `Truck`                | Refrigerated vehicle with unique number, capacity, status, route/location, `version` optimistic counter and optional hub links             |
| `TruckTemperatureZone` | One temperature range (`minTemp..maxTemp`) supported by a truck                                                                            |
| `Shipment`             | Cargo requirements: unique reference, pallet count, required temp range, origin/destination, optional hub links, urgency, status, deadline |
| `Booking`              | Booking lifecycle for a shipment                                                                                                           |
| `BookingAllocation`    | Truck-wise reserved pallets for a booking (active/released/transferred); v1 allocation mapping                                             |
| `Emergency`            | Disruption affecting a truck and its cargo (`COOLING_FAILURE`, `TEMPERATURE_BREACH`, `BREAKDOWN`, `DELAY`), exposed as v1 disruption       |
| `TelemetryReading`     | Persisted truck temperature reading with breach flag and optional linked emergency/disruption                                              |
| `RescuePlan`           | Proposed emergency transfer with `revision` optimistic counter, status, planner version and explanation JSON                               |
| `RescueAllocation`     | Proposed/reserved/dispatched pallet transfer to a rescue truck, optionally linked to source allocation                                     |
| `IdempotencyRecord`    | Durable request replay protection (scoped `(scope, key)` unique + request hash + status + statusCode + response + expiry)                  |
| `AuditLog`             | Append-only activity history (polymorphic `entityType` + `entityId`)                                                                       |

`TruckSlot` is **not** a table: it is a derived read projection computed from active `BookingAllocation` and `RescueAllocation` rows.

## 3. Relationship Rules

- One hub may be referenced by many trucks and shipments as origin or destination; hub links are optional and resolved by exact case-insensitive `code`/`name` match.
- One truck has many temperature zones and many telemetry readings.
- One shipment may have multiple bookings over its lifecycle only if policy permits; prototype enforces **one active booking per shipment**.
- One booking has one or more booking allocations.
- One truck may receive many booking allocations, rescue allocations and telemetry readings.
- One emergency/disruption affects one truck and may relate to multiple affected shipments derived from active allocations; it may have zero or more telemetry readings linked via `emergencyId`.
- One telemetry reading belongs to one truck and optionally links to one emergency/disruption.
- One emergency/disruption may have multiple rescue plans, but only one plan may be actively approved/dispatched at a time.
- One rescue plan has multiple proposed rescue allocations; the optimistic counter is `revision` (exposed as `revision` with `disruptionId`).
- `RescueAllocation.sourceAllocationId` optionally identifies the exact source `BookingAllocation` quantity being transferred.
- `IdempotencyRecord.(scope, key)` is unique; `scope` is `BOOKING`, `EMERGENCY` or `TELEMETRY`; stores request hash, status, `statusCode`, response and `expiresAt` (24-hour TTL).
- `AuditLog` references entities polymorphically (`entityType`, `entityId`); do not pretend the polymorphic ID is a relational foreign key.
- Deletes use explicit transactional cascades in service code: dependent rows are removed in FK-safe order under locks. `AuditLog` rows are append-only and are never deleted by cascade operations.

### Delete cascade policy

| Delete target | Cascaded rows (one transaction)                                                                                                                                                                                                                                                                                        | Preserved                   |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| Truck         | TruckTemperatureZones; TelemetryReadings (FK cascade); all BookingAllocations on the truck; bookings with those allocations and their shipments when orphaned; rescue allocations/plans referencing the truck, removed source allocations or orphaned shipments; emergencies on the truck with their plans/allocations | AuditLog, IdempotencyRecord |
| Booking       | BookingAllocations; rescue plans/allocations for its shipment or source allocations; Shipment when no other booking references it                                                                                                                                                                                      | AuditLog, IdempotencyRecord |
| Emergency     | RescuePlans and their RescueAllocations; TelemetryReading.emergencyId set null                                                                                                                                                                                                                                         | AuditLog, TelemetryReading  |
| RescuePlan    | RescueAllocations                                                                                                                                                                                                                                                                                                      | AuditLog                    |

Delete services lock the affected emergency/booking/truck rows in a stable sorted order, write a `*_DELETED` audit event with removed counts, and never expose raw DB errors.

## 4. ER Diagram

```mermaid
erDiagram
  HUB ||--o{ TRUCK : "origin/destination"
  HUB ||--o{ SHIPMENT : "origin/destination"
  TRUCK ||--o{ TRUCK_TEMPERATURE_ZONE : "supports"
  TRUCK ||--o{ TELEMETRY_READING : "records"
  TRUCK ||--o{ BOOKING_ALLOCATION : "receives"
  TRUCK ||--o{ RESCUE_ALLOCATION : "receives"
  TRUCK ||--o{ EMERGENCY : "affected by"

  SHIPMENT ||--o{ BOOKING : "has"
  SHIPMENT ||--o{ RESCUE_ALLOCATION : "cargo"

  BOOKING ||--o{ BOOKING_ALLOCATION : "contains"

  EMERGENCY ||--o{ RESCUE_PLAN : "generates"
  EMERGENCY ||--o{ TELEMETRY_READING : "linked breach"
  RESCUE_PLAN ||--o{ RESCUE_ALLOCATION : "proposes"

  BOOKING_ALLOCATION ||--o{ RESCUE_ALLOCATION : "source for"

  IDEMPOTENCY_RECORD {
    enum scope "BOOKING|EMERGENCY|TELEMETRY"
    string key UK
    string requestHash
    enum status
    int statusCode
    json response
    timestamptz expiresAt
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

Full definition: `backend/prisma/schema.prisma`. Enums: `TruckStatus` (`AVAILABLE`, `IN_TRANSIT`, `OUT_OF_SERVICE`, `MAINTENANCE`), `ShipmentStatus` (`DRAFT`, `BOOKED`, `DISRUPTED`, `COMPLETED`, `CANCELLED`), `BookingStatus` (`CONFIRMED`, `CANCELLED`, `DISRUPTED`, `COMPLETED`), `AllocationStatus` (`ACTIVE`, `RELEASED`, `TRANSFERRED`), `EmergencyType` (`COOLING_FAILURE`, `TEMPERATURE_BREACH`, `BREAKDOWN`, `DELAY`), `Severity` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), `EmergencyStatus` (`DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `APPROVED`, `DISPATCHED`, `COMPLETED`, `REJECTED`, `CANCELLED`, `FAILED`), `RescuePlanStatus` (`PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `DISPATCHED`, `FAILED`, `CANCELLED`), `RescueAllocationStatus` (`PROPOSED`, `RESERVED`, `DISPATCHED`, `CANCELLED`), `IdempotencyStatus` (`PROCESSING`, `COMPLETED`, `FAILED`), `IdempotencyScope` (`BOOKING`, `EMERGENCY`, `TELEMETRY`).

### Hub

| Field                    | Type         | Notes                 |
| ------------------------ | ------------ | --------------------- |
| `id`                     | UUID         | PK, default uuid      |
| `code`                   | String       | unique, non-empty     |
| `name`                   | String       | non-empty             |
| `region`                 | String?      | optional region label |
| `latitude`               | Decimal(9,6) | CHECK -90..90         |
| `longitude`              | Decimal(9,6) | CHECK -180..180       |
| `createdAt`, `updatedAt` | timestamptz  | timestamps            |

Relations: `originTrucks`, `destinationTrucks`, `originShipments`, `destinationShipments`. Unique index on `code`.

### Truck

| Field                             | Type          | Notes                                  |
| --------------------------------- | ------------- | -------------------------------------- |
| `id`                              | UUID          | PK, default uuid                       |
| `truckNumber`                     | String        | unique, non-empty, length-limited      |
| `status`                          | TruckStatus   | default `AVAILABLE`                    |
| `version`                         | Int           | optimistic lock default 1, CHECK `> 0` |
| `totalCapacity`                   | Int           | positive integer (`> 0`)               |
| `origin`, `destination`, `region` | String?       | route metadata                         |
| `originHubId`, `destinationHubId` | UUID?         | FKs -> Hub (onDelete SetNull), indexed |
| `latitude`                        | Decimal(9,6)? | -90..90                                |
| `longitude`                       | Decimal(9,6)? | -180..180                              |
| `createdAt`, `updatedAt`          | timestamptz   | timestamps                             |

Relations: `originHub`, `destinationHub`, `temperatureZones`, `allocations`, `rescueAllocations`, `emergencies`, `telemetryReadings`. Indexes: `[status]`, `[originHubId]`, `[destinationHubId]`.

### TruckTemperatureZone

| Field                | Type         | Notes                          |
| -------------------- | ------------ | ------------------------------ |
| `id`                 | UUID         | PK                             |
| `truckId`            | UUID         | FK -> Truck (onDelete Cascade) |
| `minTemp`, `maxTemp` | Decimal(5,2) | valid range, `min <= max`      |

Index: `@@index([truckId])`.

### Shipment

| Field                                | Type           | Notes                                                                           |
| ------------------------------------ | -------------- | ------------------------------------------------------------------------------- |
| `id`                                 | UUID           | PK                                                                              |
| `reference`                          | String         | unique                                                                          |
| `palletCount`                        | Int            | positive integer                                                                |
| `requiredMinTemp`, `requiredMaxTemp` | Decimal(5,2)   | `min <= max`                                                                    |
| `origin`, `destination`              | String         | required                                                                        |
| `originHubId`, `destinationHubId`    | UUID?          | FKs -> Hub (onDelete SetNull), indexed                                          |
| `urgency`                            | Severity       | default `MEDIUM`                                                                |
| `status`                             | ShipmentStatus | default `DRAFT`                                                                 |
| `deliveryBy`                         | timestamptz?   | optional deadline (`spoilageDeadline` is a v1 API alias, not a separate column) |
| `createdAt`, `updatedAt`             | timestamptz    | timestamps                                                                      |

Relations: `originHub`, `destinationHub`, `bookings`, `rescueAllocations`. Indexes: `[status]`, `[origin, destination]`, `[originHubId]`, `[destinationHubId]`.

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

| Field                    | Type            | Notes                                                      |
| ------------------------ | --------------- | ---------------------------------------------------------- |
| `id`                     | UUID            | PK                                                         |
| `truckId`                | UUID            | FK -> Truck                                                |
| `type`                   | EmergencyType   | `COOLING_FAILURE`/`TEMPERATURE_BREACH`/`BREAKDOWN`/`DELAY` |
| `severity`               | Severity        | `LOW`/`MEDIUM`/`HIGH`/`CRITICAL`                           |
| `status`                 | EmergencyStatus | default `DETECTED`                                         |
| `description`            | String          | required, length-limited                                   |
| `observedTemp`           | Decimal(5,2)?   | optional observed temperature                              |
| `affectedShipments`      | Json            | default `[]`; snapshot of affected cargo at creation       |
| `createdAt`, `updatedAt` | timestamptz     | timestamps                                                 |

Relations: `truck`, `rescuePlans`, `telemetryReadings`. Indexes: `[truckId, status]`, `[status, severity]`.

### TelemetryReading

| Field          | Type         | Notes                                                 |
| -------------- | ------------ | ----------------------------------------------------- |
| `id`           | UUID         | PK                                                    |
| `truckId`      | UUID         | FK -> Truck (onDelete Cascade)                        |
| `observedTemp` | Decimal(5,2) | required reading                                      |
| `recordedAt`   | timestamptz  | supplied reading time or server time at ingestion     |
| `source`       | String       | default `manual`, max 100 chars                       |
| `breach`       | Boolean      | default `false`                                       |
| `emergencyId`  | UUID?        | FK -> Emergency (onDelete SetNull), linked disruption |
| `createdAt`    | timestamptz  | ingestion timestamp                                   |

Indexes: `[truckId, recordedAt]`, `[emergencyId]`.

### RescuePlan

| Field                    | Type             | Notes                                                                                                                                         |
| ------------------------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                     | UUID             | PK                                                                                                                                            |
| `emergencyId`            | UUID             | FK -> Emergency                                                                                                                               |
| `status`                 | RescuePlanStatus | default `PENDING_APPROVAL`                                                                                                                    |
| `revision`               | Int              | optimistic lock default 1 (renamed from `version`; CHECK `> 0`)                                                                               |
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

| Field                    | Type              | Notes                                                    |
| ------------------------ | ----------------- | -------------------------------------------------------- |
| `id`                     | UUID              | PK                                                       |
| `scope`                  | IdempotencyScope  | `BOOKING`, `EMERGENCY` or `TELEMETRY`; default `BOOKING` |
| `key`                    | String            | scoped by `scope`; unique together with `scope`          |
| `requestHash`            | String            | canonical normalized request hash                        |
| `status`                 | IdempotencyStatus | default `PROCESSING`                                     |
| `statusCode`             | Int?              | stored HTTP status code (e.g. `201`)                     |
| `response`               | Json?             | stored response payload                                  |
| `expiresAt`              | timestamptz?      | 24-hour TTL from creation/completion; expired rows reset |
| `createdAt`, `updatedAt` | timestamptz       | timestamps                                               |

Indexes: unique `[scope, key]`, `[createdAt]`.

### TruckSlot (derived read projection, not a table)

`GET /api/v1/trucks/:truckId/slots` computes `{ truckId, totalCapacity, allocatedPallets, availablePallets, slots[] }` in `trucks.slots.ts` without persisting anything:

- Inputs: active `BookingAllocation` rows (`status = ACTIVE`, booking `CONFIRMED`/`DISRUPTED`) and active `RescueAllocation` rows (`RESERVED`/`DISPATCHED`), loaded in deterministic order (`createdAt` asc, `id` asc).
- Merge/sort entries by `createdAt` asc, then stable `allocationId`, then `allocationType`; each entry consumes `palletCount` consecutive slot numbers starting at 1.
- Slot status is `OCCUPIED` for `BOOKING` allocations, `RESERVED` for `RESCUE` allocations; remaining slots up to `totalCapacity` are `AVAILABLE` with null shipment/allocation fields.
- Slot id is `${truckId}:${slotNumber}`; output never exceeds `totalCapacity` slots even if allocations were inconsistent.
- `allocatedPallets` is the sum of included allocation pallets; `availablePallets = max(0, totalCapacity - allocatedPallets)`. Slots are never used for capacity accounting.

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
- Cancelled or completed bookings do not consume capacity (consistent policy; release allocations on cancel). Cancelling a booking with linked `RESERVED`/`DISPATCHED` rescue allocations is rejected (`409 BOOKING_NOT_EDITABLE`).
- Active rescue allocations (`RescueAllocation` with status `RESERVED` or `DISPATCHED`) must be included in the capacity sum alongside booking allocations. Do not omit one allocation type.
- Rescue approval/execute must not double-count the same cargo: create/keep destination reservation (`PROPOSED -> RESERVED -> DISPATCHED`) and transfer/release the matching source `BookingAllocation` quantity atomically. At v1 approve, the source allocation is transferred/released immediately and the destination rescue allocation becomes `RESERVED` (and counts toward capacity); execute only moves `RESERVED -> DISPATCHED`.
- Capacity calculations occur inside the same transaction that locks affected truck rows.
- Never store a mutable `availableCapacity` column as source of truth; derive `allocatedPallets` and `availablePallets` from allocation rows. The derived `TruckSlot` projection is informational and never used for capacity math.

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

- `Hub.code` unique.
- `Truck.truckNumber` unique; `Truck.status`; `Truck(originHubId)`, `Truck(destinationHubId)`.
- `TruckTemperatureZone.truckId`.
- `Shipment.reference` unique; `Shipment(origin, destination)`; `Shipment.status`; `Shipment(originHubId)`, `Shipment(destinationHubId)`.
- `Booking(shipmentId, status)`.
- `BookingAllocation(truckId, status)`, `(bookingId)`.
- `Emergency(truckId, status)`, `(status, severity)`.
- `TelemetryReading(truckId, recordedAt)`, `(emergencyId)`.
- `RescuePlan(emergencyId, status)`.
- `RescueAllocation(truckId, status)`, `(rescuePlanId)`, `(shipmentId, status)`.
- `IdempotencyRecord(scope, key)` unique, `(createdAt)`.
- `AuditLog(entityType, entityId, createdAt)`, `(createdAt)`.

Consider partial unique index/custom SQL migration for one active rescue plan per emergency if required; enforce transaction-safe service invariants as well. Use bounded pagination and avoid N+1 queries by aggregating capacity with grouped queries or Prisma includes limited to needed rows. The slots endpoint loads only active booking/rescue allocations for one truck and builds the projection in memory; it does not add storage.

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

Migration history:

| Migration                           | Contents                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0001_init`                         | Core enums/tables (`Truck`, `TruckTemperatureZone`, `Shipment`, `Booking`, `BookingAllocation`, `Emergency`, `RescuePlan`, `RescueAllocation`, `IdempotencyRecord`, `AuditLog`), FKs, indexes, CHECK constraints and partial unique indexes.                                                                                                                                                                                                                                                                                                                  |
| `0002_emergency_affected_shipments` | Adds `Emergency.affectedShipments` JSON snapshot (with backfill) used by affected-cargo reads.                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `0003_idempotency_scope`            | Adds `IdempotencyScope`/`scope` idempotency scoping with `(scope, key)` unique index so booking/emergency keys cannot collide.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `0004_v1_prd_alignment`             | Adds `BREAKDOWN`/`DELAY` to `EmergencyType`, `TELEMETRY` to `IdempotencyScope`; creates `Hub` (+ unique code, latitude/longitude CHECKs); adds `Truck.version` (default 1, positive CHECK), `Truck.originHubId`/`destinationHubId` and `Shipment.originHubId`/`destinationHubId` FKs/indexes; renames `RescuePlan.version` -> `revision` in place with positive CHECK; creates `TelemetryReading` (+ indexes/FKs); adds `IdempotencyRecord.statusCode`/`expiresAt` and backfills completed rows to `statusCode = 201` and `expiresAt = createdAt + 24 hours`. |

Recommended SQL-level invariants where applicable:

- `totalCapacity > 0`, `palletCount > 0`, `minTemp <= maxTemp`, `Truck.version > 0`, `RescuePlan.revision > 0`.
- `latitude` between -90 and 90; `longitude` between -180 and 180 (including `Hub`).
- One active booking per shipment / one active rescue plan per emergency, enforced via transaction-safe service invariants plus partial unique/index strategy where practical.
- `ALTER TABLE "RescuePlan" RENAME COLUMN "version" TO "revision"` is used instead of drop/recreate to preserve existing data; review migration SQL manually and keep existing partial unique indexes/CHECK constraints.

Decimal caution: convert Prisma `Decimal` values to validated numbers at service boundaries; avoid floating-point comparisons beyond documented tolerance for temperature checks.

## 9. Seed Data

`backend/src/seed/seed.ts` is deterministic and idempotent and populates every table. `SEED_COUNT` or CLI `--count=<n>` / `--count <n>` controls the scale; the default is `20` and the supported range is `5`–`10000`. Curated `TRUCK-001`–`TRUCK-005` and the curated operational scenario stay fixed, while generated rows are derived deterministically from the same count.

Hubs (`code` unique, region, coordinates; upserted by code):

| Code    | Name       | Region              | Coordinates      |
| ------- | ---------- | ------------------- | ---------------- |
| HUB-DAC | Dhaka      | Dhaka Division      | 23.8103, 90.4125 |
| HUB-CGP | Chattogram | Chattogram Division | 22.3569, 91.7832 |
| HUB-ZYL | Sylhet     | Sylhet Division     | 24.8949, 91.8687 |
| HUB-KHL | Khulna     | Khulna Division     | 22.8456, 89.5403 |

Curated fleet (always seeded with `version = 1`, hub links resolved by origin/destination name and planner/map coordinates; `TRUCK-003` also carries the 4-pallet generated booking `SHIP-SEED-1004`, leaving 8 free slots for the curated rescue plan):

| Truck     | Capacity | Temperature zone | Status         | Route               |
| --------- | -------: | ---------------- | -------------- | ------------------- |
| TRUCK-001 |       10 | -25 to -15°C     | OUT_OF_SERVICE | Dhaka -> Chattogram |
| TRUCK-002 |        8 | 2 to 8°C         | MAINTENANCE    | Dhaka -> Chattogram |
| TRUCK-003 |       12 | -25 to -15°C     | AVAILABLE      | Dhaka -> Chattogram |
| TRUCK-004 |       10 | 2 to 8°C         | AVAILABLE      | Dhaka -> Sylhet     |
| TRUCK-005 |        8 | -22 to -18°C     | MAINTENANCE    | Dhaka -> Khulna     |

Generated fleet (`TRUCK-006`–`TRUCK-<count>`): deterministic rows with rotating routes (`Dhaka -> Chattogram`, `Dhaka -> Sylhet`, `Chattogram -> Dhaka`, `Dhaka -> Khulna`), temperature zones (`-25..-15`, `2..8`, `-22..-18`, `15..25`), capacities (`12`, `16`, `10`, `20`, `8`), emergency-driven statuses and destination-hub coordinates with deterministic offsets.

Shipments and operational data:

- `SHIP-SEED-1001`: frozen, 8 pallets, -22..-18°C, BOOKED, active allocation 8 on TRUCK-001 (2 free slots remain for concurrency demo), HIGH urgency, deliveryBy 2026-12-26T12:00:00Z, origin/destination hubs HUB-DAC/HUB-CGP.
- `SHIP-SEED-1002`: chilled, 4 pallets, 2..8°C, BOOKED, active allocation 4 on TRUCK-002, MEDIUM urgency, deliveryBy 2026-12-24T16:30:00Z.
- `SHIP-SEED-1003`: frozen, 6 pallets, -22..-18°C, DRAFT, Dhaka -> Khulna, HIGH urgency, deliveryBy 2026-12-27T09:00:00Z (split-booking demo).
- Generated booked shipments `SHIP-SEED-1004`..`SHIP-SEED-<1002+count>`: each BOOKED with one active allocation on `TRUCK-<index>` (`SHIP-SEED-1004` on TRUCK-003, `SHIP-SEED-1005` on TRUCK-004, and so on); total bookings = `count`, total shipments = `count + 1` including the DRAFT `SHIP-SEED-1003`.
- Emergencies: curated `COOLING_FAILURE` CRITICAL PENDING_APPROVAL on TRUCK-001 (fixed ID `a1111111-1111-4111-8111-111111111111`) and `TEMPERATURE_BREACH` HIGH PENDING_APPROVAL on TRUCK-002 (fixed ID `a2222222-2222-4222-8222-222222222222`, matching its seeded rescue plan), plus one generated PENDING_APPROVAL emergency per generated truck (types cycling through `COOLING_FAILURE`, `TEMPERATURE_BREACH`, `DELAY`, `BREAKDOWN`, `DELAY`; truck status follows emergency policy).
- Rescue plans: one per emergency (`count` total) — curated complete plan for the TRUCK-001 emergency built with `buildRescuePlanDraft` (fixed ID, PENDING_APPROVAL, `revision = 1`, heuristic-v1, one PROPOSED `RescueAllocation` of 8 pallets on TRUCK-003 linked to the source allocation), a plan on the TRUCK-002 breach emergency, and one pending plan per generated emergency. Generated plans use `buildRescuePlanDraft` and the local triage assistant over a bounded snapshot of the first 24 seeded trucks when the fleet is larger (recorded in `limitations`); allocations stay PROPOSED and never change derived capacity.
- Telemetry: one seeded `TelemetryReading` per truck — TRUCK-002 keeps the fixed breaching reading (`observedTemp 10.4`, `source = seed-sensor`, linked to the breach emergency, fixed ID `c1111111-1111-4111-8111-111111111111`); every other truck gets a benign `seed-sensor` reading.
- Audit + idempotency: 13 legacy deterministic `AuditLog` events for the curated scenario (truck created, booking/allocation created, emergency created, truck status changed, rescue plan generated) plus deterministic keyed audit rows for generated trucks, bookings, allocations, emergencies, status changes and plans; one COMPLETED `IdempotencyRecord` (`scope = BOOKING`, key `seed-booking-<reference>`, `statusCode = 201`, `expiresAt` 24h after the run) per seeded booking.
- TRUCK-001 leaves exactly 2 free slots for the concurrent last-slot scenario.
- TRUCK-005 (MAINTENANCE, frozen-compatible) and TRUCK-004 (chilled, different temperature range and route) support exclusion/route-policy demonstrations.
- Seed runs with `pnpm db:seed`; pass any count `5`–`10000` dynamically with `pnpm db:seed 1000`, `pnpm db:seed --count 1000`, `pnpm db:seed:count 1000`, or `SEED_COUNT=1000 pnpm db:seed`. Safe to run repeatedly (upsert/fixed-ID style; resets seeded emergency/plan/telemetry state and truck versions to 1; keeps non-seed rows). Default `count = 20` summary: 20 trucks, 4 hubs, 21 shipments, 20 bookings, 20 booking allocations, 20 emergencies, 20 rescue plans, 9 rescue allocations, 20 telemetry readings, 111 audit logs, 20 idempotency records; `count = 1000` seeds 1000 trucks, 1001 shipments, 1000 bookings/allocations/emergencies/rescue plans/telemetry/idempotency records (rescue allocations depend on planner results). Print summary reports actual table counts.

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

Scripts (`backend/package.json`): `pnpm dev`, `pnpm build`, `pnpm start`, `pnpm typecheck`, `pnpm format`, `pnpm format:check`, `pnpm format:root-md` (repo markdown, excludes `git-log.md`), `pnpm test`, `pnpm test:unit`, `pnpm test:integration`, `pnpm prisma:generate`, `pnpm prisma:migrate`, `pnpm prisma:deploy`, `pnpm db:seed`, `pnpm db:seed:count <n>`, `pnpm prisma:seed`, `pnpm check`.

## 11. Backend Folder Structure and Module Responsibilities

```text
backend/
├── prisma/schema.prisma + migrations/ (0001_init .. 0004_v1_prd_alignment)
├── src/
│   ├── server.ts, app.ts (mounts /api/v1 and health)
│   ├── docs/       openapi.ts (`/api/v1` + health) + swagger.ts
│   ├── bootstrap/  env, database, redis, mail, logger, shutdown, index
│   ├── shared/     error.ts, http.ts, async.ts, pagination.ts, idempotency.ts, idempotencyStore.ts,
│   │               cache.ts, locks.ts, retry.ts, request.ts, capacity.ts, temperature.ts, routing.ts, mail.ts
│   ├── features/
│   │   ├── health/
│   │   ├── hubs/           hub lookup/resolution + DTO mapper (no router)
│   │   ├── trucks/         v1 router, controller, slots projection, version/hub logic
│   │   ├── telemetry/      telemetry router/controller/validation/service/model/rules/types
│   │   ├── bookings/       shared handlers, spoilageDeadline alias, rollback audit, cancel guard
│   │   ├── emergencies/    emergency model/service + shared creation helper
│   │   ├── disruptions/    v1 disruption router/controller/validation/service/types mapped to emergencies + rescue
│   │   ├── rescue/         planner, triage, two-step decision service, mail
│   │   ├── simulations/    bounded flash-surge/retry-storm router/controller/validation/service/model/types
│   │   ├── audit/
│   │   └── dashboard/
│   └── seed/seed.ts
├── tests/unit, tests/integration
├── Dockerfile, docker-entrypoint.sh, README.md
```

Feature files: `.router.ts` (routes only), `.controller.ts` (validate + call service + envelope), `.validation.ts` (Zod schemas; reject unknown fields), `.service.ts` (business invariants/transactions/locks/audit), `.model.ts` (Prisma data access), `.types.ts` (module types).

Shared helpers:

- `error.ts`: `AppError`, `notImplemented`, `errorHandler`, `notFoundHandler`; maps validation errors and known codes (including `TRUCK_VERSION_CONFLICT` -> 409); never leaks raw errors.
- `http.ts`: success envelope `{ data, meta? }`.
- `async.ts`: `asyncHandler` wrapper.
- `pagination.ts`: bounded page/limit parsing and meta.
- `idempotency.ts`: stable canonical hashing of validated requests.
- `idempotencyStore.ts`: scoped durable claim/replay/complete helpers (`IDEMPOTENCY_TTL_HOURS = 24`), expired-record reset, `statusCode`/`expiresAt` persistence.
- `locks.ts`: sorted `SELECT ... FOR UPDATE` helpers for trucks, bookings and emergencies.
- `capacity.ts`: derived allocated pallet sum from active booking + rescue allocations.
- `cache.ts`: Redis response cache helper with versioned keys and invalidation.
- `request.ts`: header (`Idempotency-Key`) and query extraction.

Bootstrap:

- `env.ts`: Zod-validated environment (`NODE_ENV`, `PORT`, `DATABASE_URL`, `CORS_ORIGIN`, `LOG_LEVEL`, Redis/mail vars), fail fast on invalid config.
- `database.ts`: Prisma client + `checkDatabase()` for readiness.
- `logger.ts`: Winston structured logger.
- `shutdown.ts` + `server.ts`: bootstrap, listen, graceful shutdown.

## 12. Core Feature Implementations and Data Flow

### Transaction and locking requirements

- Capacity, booking, telemetry and rescue decision writes run in one PostgreSQL transaction (`timeout: 15000`, `maxWait: 5000`, wrapped by `withTransactionRetry` for known transient conflicts only).
- Lock affected `Truck` rows with `SELECT ... FOR UPDATE` in stable sorted ID order (`src/shared/locks.ts`), consistently across booking, telemetry, rescue approval/execute and deletion cascades.
- Emergency/disruption-level decisions lock the `Emergency` row first (`lockEmergencyRow`), then lock trucks in sorted order; bookings lock the booking row first, then trucks.
- Re-read truck status, temperature zones and derived capacity inside the same transaction before allocating, evaluating telemetry or approving/executing.
- Keep idempotency record creation/replay, resource writes and stored response in the same transaction; store `statusCode` (`201`) and `expiresAt` (now + 24h).
- Approval/execute uses conditional transitions on `status` + `revision = expectedRevision`, revalidates candidate trucks inside the transaction, and transfers/releases source allocation plus destination reservation atomically without double counting.
- Bounded retries are allowed only for safe transient conflicts; never retry a non-idempotent side effect blindly (emails are sent once after commit).
- Do not swallow transaction errors; let the transaction roll back completely and map domain failures to documented error codes. Conflict/rollback audits are written best-effort outside the rolled-back transaction.

### Hubs (`hubs/`)

- `hubs.model.ts` / `hubs.service.ts` provide `resolveHubId`, `resolveHubLinks` and `mapHub`; no router/endpoint is exposed.
- Hub links resolve on truck create/update and shipment create/update by matching trimmed origin/destination text case-insensitively against hub `code` then `name` (deterministic ordering `code`, `id`). Unmatched values produce `null` links; `null`/blank clears the link.
- DTO shape: `{ id, code, name, region, latitude, longitude }`.

### Trucks (`trucks/`)

- List/detail include capacity breakdown derived from active allocations + active rescue reservations, plus `version`, `temperatureBounds` and resolved `originHub`/`destinationHub`; support status/search and bounded pagination.
- Create validates unique `truckNumber`, positive `totalCapacity`, valid zones, resolves hub links, persists zones, writes `TRUCK_CREATED` audit, starts at `version = 1`.
- Update/status change validates `expectedVersion` inside the locked transaction (`409 TRUCK_VERSION_CONFLICT` with `{ expectedVersion, currentVersion }` when stale; `expectedVersion` alone is not a change), validates capacity cannot fall below allocated capacity (`TRUCK_NOT_ELIGIBLE`), updates zones/hub links, performs `version: { increment: 1 }` on every PATCH, writes `TRUCK_UPDATED` and (when status differs) `TRUCK_STATUS_CHANGED`.
- System status changes through `emergencies.model.updateTruckStatus` (used by disruption creation and telemetry) also increment `Truck.version`; capacity-only allocation rows never increment it.
- `trucks.slots.ts` exports `buildTruckSlotProjection`; `getTruckSlots` loads active booking allocations (`ACTIVE`, booking `CONFIRMED`/`DISRUPTED`) and active rescue allocations (`RESERVED`/`DISPATCHED`) for the truck and returns `{ truckId, totalCapacity, allocatedPallets, availablePallets, slots }`. Controller exports `listTruckSlots` mounted at `GET /api/v1/trucks/:truckId/slots`.
- Delete runs the full transactional cascade (zones, telemetry readings, allocations, affected bookings/shipments, emergencies, rescue plans/allocations), preserves audit/idempotency rows and records `TRUCK_DELETED`.
- `GET /api/v1/trucks` is served by `trucks.v1.router.ts`, which also exposes `/:truckId/slots`.

### Telemetry (`telemetry/`)

`POST /api/v1/trucks/:truckId/telemetry` (`telemetry.router.ts` -> `controller.ingest` -> `service.ingestTelemetry`):

1. Controller requires trimmed `Idempotency-Key` (`400 IDEMPOTENCY_KEY_REQUIRED`), validates `truckId` UUID and strict body `{ observedTemp, recordedAt?, source? }` (`recordedAt` ISO date-time, `source` trimmed 1–100).
2. Service normalizes `observedTemp` to 2 decimals (half away from zero, matching `Decimal(5,2)`), computes `hashRequest({ truckId, input })` and starts a retried transaction: claims `TELEMETRY` idempotency record (`claimIdempotencyRecord`), returns stored `TelemetryIngestDto` for a COMPLETED match, throws `409 IDEMPOTENCY_KEY_REUSED` on hash mismatch (outer catch writes `IDEMPOTENCY_CONFLICT` audit with `scope: 'TELEMETRY'`), throws `CAPACITY_CHANGED_RETRY` for non-PROCESSING non-COMPLETED records. Including `truckId` makes cross-truck key reuse a conflict.
3. Locks truck row (`lockTruckRows`), loads truck with zones (`404 NOT_FOUND` if missing) and active allocations via `emergenciesModel.findActiveAllocationsForTruck`; derives unique shipment required ranges sorted by `shipmentId`.
4. `telemetry.rules.ts` evaluates breach on the normalized reading: deviation outside any active shipment range or outside all truck zones (`evaluateTelemetryBreach`), rounded to 2 decimals; severity thresholds in `telemetry.types.ts` (`>=5 CRITICAL`, `>=3 HIGH`, `>=1 MEDIUM`, `>0 LOW`).
5. On non-breach: persist `TelemetryReading` (`breach: false`, `emergencyId: null`), write `TRUCK_TELEMETRY_RECORDED` audit, store response, return. Truck status/version unchanged.
6. On breach: `emergenciesModel.findOpenTemperatureBreachEmergency` looks for `TEMPERATURE_BREACH` in `DETECTED`/`PLANNING`/`PENDING_APPROVAL`/`APPROVED`/`DISPATCHED` (oldest first). If found, reuse it, refresh `observedTemp` and escalate `severity` to the higher of stored/new (never downgrade) while keeping its stored `affectedShipments`; if truck is not already `MAINTENANCE` or `OUT_OF_SERVICE`, update status (incrementing version) and write `TRUCK_STATUS_CHANGED`. Otherwise call shared `emergenciesService.createEmergencyInTransaction` with `{ truckId, type: 'TEMPERATURE_BREACH', severity, description: 'Telemetry reading <n>°C breached the required temperature range.', observedTemp }`, which creates the disruption (`DETECTED`), snapshots affected cargo, updates truck to `MAINTENANCE` (+version) unless it is already `OUT_OF_SERVICE` (never downgrade), and writes `EMERGENCY_CREATED` / `TRUCK_STATUS_CHANGED`.
7. Persist reading with `emergencyId` (new or reused), write `TRUCK_TELEMETRY_RECORDED` metadata (truck, temp, recordedAt, source, breach, severity, emergencyId, affectedShipmentCount, affectedPallets, truckStatus), store response with `completeIdempotencyRecord(..., 201)`, commit.
8. Response `TelemetryIngestDto`: `{ telemetryId, truckId, observedTemp, recordedAt, breach, severity, truckStatus, disruption, affectedShipments }`. Repeated breach readings reuse the same open disruption; concurrent same-key requests produce one reading/disruption/audit; expired idempotency records are reset by the shared store.

### Bookings (`bookings/`)

`POST /api/v1/bookings` uses `create` -> `executeBookingCreation(input, key, options)`:

1. Require `Idempotency-Key` (400 `IDEMPOTENCY_KEY_REQUIRED` if missing).
2. Zod-validate the shipment payload (strict); accept `deliveryBy` or `spoilageDeadline` but not both; `.transform` normalizes `spoilageDeadline` to `deliveryBy` before hashing, so both aliases produce the same canonical hash and replay the same stored response.
3. Compute canonical request hash.
4. Check/create `BOOKING` idempotency record inside the transaction: existing COMPLETED same-hash record returns stored response (`created: false`); different hash -> `409 IDEMPOTENCY_KEY_REUSED`; concurrent same key serialized by the durable record; expired records reset; non-PROCESSING/non-COMPLETED -> `409 CAPACITY_CHANGED_RETRY`.
5. Existing shipment with an active booking -> `409 SHIPMENT_ALREADY_BOOKED`; find `AVAILABLE` trucks whose zones cover the range (`422 NO_TEMPERATURE_COMPATIBLE_TRUCK` when none).
6. Lock candidate truck rows in sorted ID order; re-read status/zones and aggregate active capacity; deterministic allocation (route fit, then remaining capacity descending, then stable truck ID); allocate only if total eligible capacity covers the full count (`409 INSUFFICIENT_CAPACITY` otherwise, rollback leaves no rows).
7. Resolve hub links for shipment origin/destination; create/update shipment, booking and ACTIVE allocations; write `BOOKING_CREATED` + `ALLOCATION_CREATED` audits; store response with status code 201 on the idempotency record; commit.
8. After commit, send best-effort booking confirmation email only when `created === true` and `!options.skipConfirmationEmail` (simulations disable email).
9. Outer catch normalizes unique-violation P2002 to `409 SHIPMENT_ALREADY_BOOKED`; writes `IDEMPOTENCY_CONFLICT` audit for key reuse; writes best-effort `BOOKING_ROLLED_BACK` audit outside the rolled-back transaction for `INSUFFICIENT_CAPACITY`, `NO_TEMPERATURE_COMPATIBLE_TRUCK` or `CAPACITY_CHANGED_RETRY` (entityId = idempotency key, metadata includes reason/scope/idempotencyKey/shipmentReference/palletCount).
10. List/get return `BookingDto` with shipment `deliveryBy` + `spoilageDeadline` (equal), `originHub`/`destinationHub`, allocations and derived `totalAllocated`.
11. Edit (`PATCH /api/v1/bookings/:bookingId`): only active bookings (`CONFIRMED`/`DISRUPTED`) are editable; reject with `409 BOOKING_NOT_EDITABLE` when linked rescue allocations are `RESERVED`/`DISPATCHED` (the same guard as cancel) before touching allocations; lock booking and trucks in sorted order, remove existing allocations in the transaction, recompute capacity and deterministically reallocate, update shipment fields/hub links, insert fresh ACTIVE allocations, audit `BOOKING_UPDATED`; insufficient capacity rolls back and restores original allocations.
12. Cancel (`POST /api/v1/bookings/:bookingId/cancel`): lock booking then active-allocation trucks in sorted order; already `CANCELLED` returns current booking; if `countActiveRescueAllocationsForBooking` > 0 (`RESERVED`/`DISPATCHED` rescue allocations whose `sourceAllocationId` references an allocation of this booking) -> `409 BOOKING_NOT_EDITABLE`; otherwise release ACTIVE allocations (`status RELEASED`, `releasedAt`), set booking/shipment `CANCELLED`, write `BOOKING_CANCELLED` + `ALLOCATION_RELEASED` audits; response is full booking record.

### Idempotency

- Durable in `IdempotencyRecord`, scoped `(scope, key)` unique (`BOOKING` for bookings, `EMERGENCY` for emergency/disruption creation, `TELEMETRY` for telemetry); stores canonical hash, status, `statusCode`, response and `expiresAt` (24-hour TTL) in the same transaction as resource creation.
- `claimIdempotencyRecord` inserts with `ON CONFLICT DO NOTHING` (setting `expiresAt = now + 24h`), then selects the row `FOR UPDATE`; if the locked row is expired, it resets `requestHash`, `status = PROCESSING`, clears `statusCode`/`response` and sets a fresh `expiresAt` for the new request. `completeIdempotencyRecord` sets `status = COMPLETED`, stored response, `statusCode` and a fresh 24-hour `expiresAt`.
- Normalize strings before hashing; hash stable canonical payload representation (not raw JSON order). Alias normalization (e.g. `spoilageDeadline` -> `deliveryBy`) happens before hashing.
- Never use in-memory Map; handle concurrent same-key requests safely (unique constraint/row lock) without creating a second booking/emergency/reading.
- Same key + same hash replays stored original `statusCode`/response; same key + different hash returns `409 IDEMPOTENCY_KEY_REUSED`; audit conflict with `scope`.
- Critical write transactions use bounded retries (`src/shared/retry.ts`) only for known transient PostgreSQL conflicts; `AppError`/business errors are never retried. Read-only GET responses under `/api/v1` are cached in Redis (`src/shared/cache.ts`, version key `coldchain:cache:version`, default TTL 60s) and invalidated on successful mutations; responses send `Cache-Control: no-store`. Capacity/idempotency/rescue state is never served from Redis; no message queue.

### Emergencies and disruptions (`emergencies/`, `disruptions/`)

- `POST /api/v1/disruptions` requires `Idempotency-Key` and claim an `EMERGENCY` scope record in the transaction: replay returns stored response; different payload -> `409 IDEMPOTENCY_KEY_REUSED` + `IDEMPOTENCY_CONFLICT` audit; concurrent same-key retries create one disruption.
- Shared in-transaction helper `createEmergencyInTransaction(tx, input)` (callers lock the truck row first) applies `EMERGENCY_TRUCK_STATUS_POLICY`: `COOLING_FAILURE`/`BREAKDOWN` -> `OUT_OF_SERVICE`, `TEMPERATURE_BREACH` -> `MAINTENANCE` unless the truck is already `OUT_OF_SERVICE` (never downgrade), `DELAY` -> `null` (unchanged). Only when the effective target differs from current status does it call `updateTruckStatus` (which increments `Truck.version`) and write `TRUCK_STATUS_CHANGED`; affected active allocations are snapshotted into `Emergency.affectedShipments`; `EMERGENCY_CREATED` is audited. Telemetry breach creation reuses this helper.
- `GET /api/v1/disruptions` filters status/severity/type + pagination; `GET /api/v1/disruptions/:disruptionId` returns the disruption, stored affected cargo snapshot and rescue-plan summaries using `revision`/`disruptionId`.
- `PATCH` validates at least one of `severity`, `description`, `observedTemp` (`null` clears), locks the emergency row, updates changed fields and audits `EMERGENCY_UPDATED` with `changedFields`/`from`/`to`.
- `DELETE` removes the disruption's rescue plans/allocations and the disruption in one locked transaction; audit `EMERGENCY_DELETED`; linked telemetry readings have `emergencyId` set null. Rejects with `409 RESCUE_PLAN_ALREADY_PROCESSED` while any plan is `APPROVED`/`DISPATCHED` or any rescue allocation is `RESERVED`/`DISPATCHED`.
- Global search (`GET /api/v1/search?q=`) searches trucks, bookings/shipments, emergencies, rescue plans and locations case-insensitively with capped, deterministic groups.
- Out-of-service trucks (cooling failure/breakdown or maintenance) are never eligible as rescue candidates.

### Rescue planner and decisions (`rescue/`)

- `rescue.planner.ts`: `PLANNER_VERSION = "heuristic-v1"`, weights module `distance:40, eta:30, capacityFit:20, routeCompatibility:10`.
- Stage A deterministic filters: candidate `AVAILABLE`, not affected truck, temperature zone covers shipment range, sufficient remaining capacity, explicit route policy, not already committed incompatibly. Rejections recorded with reasons.
- Stage B scoring only eligible candidates; normalize factors 0–100; deterministic tie-breaks; missing location/ETA -> documented neutral policy + limitation in response explanation.
- Output includes proposed pallet quantities, eligibility/reject reasons, score + breakdown, planner version, creation timestamp, completeness flag; incomplete plan cannot be approved/executed as complete. Same input -> same ordering/scores.
- Local AI-assisted triage boundary (`rescue.triage.ts`, `local-heuristic` / `local-triage-v1`) persists an advisory `assistant` summary/recommendation/riskFlags/candidateNotes under the explanation JSON and returns it in generation/detail responses; it never overrides deterministic eligibility, capacity, scoring, ordering, proposals or completeness and requires no paid API/external model.
- `POST /api/v1/disruptions/:disruptionId/rescue-plans/generate` creates `RescuePlan` (`PENDING_APPROVAL`, `revision = 1`, explanation JSON) + `RescueAllocation` proposals (`PROPOSED`); does not reserve capacity or dispatch. Generation is only allowed for emergency/disruption statuses `DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `REJECTED`; any other status returns `409 RESCUE_PLAN_ALREADY_PROCESSED` before a plan is created. The emergency moves to `PENDING_APPROVAL` only when needed and `RESCUE_PLAN_GENERATED` is audited (plus `EMERGENCY_STATUS_CHANGED` when it transitions).
- `GET /api/v1/disruptions/:disruptionId/rescue-plans`, `GET /api/v1/rescue-plans/:rescuePlanId`, `DELETE /api/v1/rescue-plans/:rescuePlanId` (cascades allocations and audits `RESCUE_PLAN_DELETED`).
- Decision service `runDecisionTransaction(rescuePlanId, mode, { expectedRevision, dispatcher })` supports modes `APPROVE`, `EXECUTE`:
  - Locks the emergency row (`lockEmergencyRow`), performs conditional `transitionPlanIfCurrent` on `{ status, revision }`; non-1 row count -> `409 RESCUE_PLAN_ALREADY_PROCESSED`.
  - `APPROVE`: `PENDING_APPROVAL -> APPROVED`, `revision + 1`, `approvedBy = dispatcher`; `EXECUTE`: `APPROVED -> DISPATCHED`, `revision + 1` (preserves existing `approvedBy`);
  - Rejects incomplete plans with `422 TRUCK_NOT_ELIGIBLE` (transaction rolls back); no conflict audit for incomplete plans.
  - Locks involved trucks in sorted ID order; rejects candidate equal to affected truck; revalidates candidate `AVAILABLE` status and temperature compatibility (`409 RESCUE_CAPACITY_CHANGED`); for `APPROVE` revalidates derived capacity; `EXECUTE` skips capacity check because `RESERVED` allocations already hold it.
  - For `APPROVE`/`LEGACY_APPROVE`: validates source allocations (belong to affected truck, `ACTIVE`, booking `CONFIRMED`/`DISRUPTED`, matching shipment, transferred <= source pallets), moves rescue allocations `PROPOSED -> RESERVED` (`APPROVE`) or `DISPATCHED` (`LEGACY_APPROVE`), transfers/releases source allocations (`TRANSFERRED` + `releasedAt` or partial decrement) and audits `ALLOCATION_TRANSFERRED` + `RESCUE_ALLOCATION_RESERVED`/`RESCUE_ALLOCATION_DISPATCHED`.
  - For `EXECUTE`: moves rescue allocations `RESERVED -> DISPATCHED` (row count mismatch -> `409 RESCUE_PLAN_ALREADY_PROCESSED`) and audits `RESCUE_ALLOCATION_DISPATCHED`.
  - Emergency/disruption status: `APPROVE` sets `APPROVED` unless already `APPROVED`/`DISPATCHED` and audits `EMERGENCY_STATUS_CHANGED`; `EXECUTE`/`LEGACY_APPROVE` sets `DISPATCHED` and audits `EMERGENCY_STATUS_CHANGED`. Audits `RESCUE_PLAN_APPROVED` for `APPROVE`/`LEGACY_APPROVE` and `RESCUE_PLAN_DISPATCHED` for `EXECUTE`/`LEGACY_APPROVE`.
  - Returns `{ response, mail: RescueDispatchMailInput | null }`; only `EXECUTE`/`LEGACY_APPROVE` produce a mail payload. `runDecision` sends `sendRescueDispatchEmail` after commit (best-effort). Unique violations (P2002) map to `409 RESCUE_PLAN_ALREADY_PROCESSED`.
  - Outer catch writes best-effort `RESCUE_PLAN_CONFLICT` audit (metadata reason/mode/dispatcher/expectedRevision) for `RESCUE_PLAN_ALREADY_PROCESSED` or `RESCUE_CAPACITY_CHANGED`.
  - Responses: v1 approve/execute `{ rescuePlanId, disruptionId, revision, status, approvedBy, allocations: [{ truckId, truckNumber, shipmentId, palletCount, status }] }`; reject `{ rescuePlanId, disruptionId, revision, status: REJECTED, dispatcher, reason, rejectedAt }`.
- Reject (`rejectPlan` / `rejectLegacyPlan`): locks emergency row, conditional `PENDING_APPROVAL` + `revision = expectedRevision` -> `REJECTED`, `revision + 1`, `approvedBy = dispatcher`, `decisionReason = reason`; only when no other active plans (`PENDING_APPROVAL`/`APPROVED`/`DISPATCHED`) remain and emergency status is `DETECTED`/`PLANNING`/`PENDING_APPROVAL` does it mark emergency `REJECTED` and audit status change (never downgrades an `APPROVED` disruption); audits `RESCUE_PLAN_REJECTED`; stale/already-processed -> `409 RESCUE_PLAN_ALREADY_PROCESSED` + `RESCUE_PLAN_CONFLICT` audit.
- Delete plan (`deletePlan`): locks emergency row; rejects `409 RESCUE_PLAN_ALREADY_PROCESSED` for `APPROVED`/`DISPATCHED` plans or any `RESERVED`/`DISPATCHED` allocation; otherwise deletes plan/allocations and audits `RESCUE_PLAN_DELETED`.

### Simulations (`simulations/`)

- Routes `POST /api/v1/simulations/flash-surge` and `POST /api/v1/simulations/retry-storm`; controller validates strict bounded payloads (`simulations.validation.ts`): `attempts` 2–20 default 8, `palletCount` 1–20 default 1, optional flash-surge `capacity` 1–100 and `< attempts * palletCount`; unknown fields rejected (`400 VALIDATION_ERROR`).
- Service creates a synthetic truck inside a short transaction guarded by `pg_advisory_xact_lock(hashtext('coldchain:simulation:setup'))`, with `truckNumber = SIM-{FS|RS}-{simulationId}`, `AVAILABLE`, Dhaka -> Chattogram and a unique temperature range drawn outside every existing truck zone (checks overlap against `TruckTemperatureZone` inside the same lock/transaction; writes `TRUCK_CREATED` audit), then fires real `executeBookingCreation(input, key, { skipConfirmationEmail: true })` calls concurrently with `Promise.all`.
- Flash Surge uses unique keys per attempt and a synthetic capacity smaller than demand (explicit `capacity` or bounded derived default); returns `{ simulationId, scenario, attempts, succeeded, conflicted, failed, capacity, palletCount, allocatedPallets, oversold, durationMs }` where `allocatedPallets` is measured from the truck's active allocations and `oversold = allocatedPallets > capacity`. Conflict codes: `INSUFFICIENT_CAPACITY`, `CAPACITY_CHANGED_RETRY`, `IDEMPOTENCY_KEY_REUSED`, `SHIPMENT_ALREADY_BOOKED`, `BOOKING_NOT_EDITABLE`.
- Retry Storm fires all attempts with one identical key + payload at capacity `min(100, max(palletCount, palletCount * 4))`; returns `{ simulationId, scenario, attempts, created, replayed, conflicted, failed, distinctBookingIds, allocatedPallets, idempotencyHeld, durationMs }` where `idempotencyHeld` requires `created === 1`, `replayed === attempts - 1`, one distinct booking id and allocated pallets equal to `palletCount`.
- Synthetic truck cleanup runs in `finally` via `deleteTruck` (full cascade; failures logged); no confirmation emails are sent; `SIMULATION_FLASH_SURGE_COMPLETED` / `SIMULATION_RETRY_STORM_COMPLETED` audit events store the result metadata. Results come from real PostgreSQL concurrency, never fabricated.

### Audit (`audit/`)

- `GET /api/v1/audit-logs` filters `entityType`, `entityId`, `action`, `from`, `to`, page/limit.
- Append-only writes for truck changes/deletes, booking create/edit/cancel/rollback, allocation changes, emergency/disruption changes/deletes, telemetry recordings, rescue plan generate/approve/reserve/reject/execute/dispatch/delete/conflict and simulation completions. Metadata structured, no secrets/personal data. Audit entries are never deleted by any cascade operation.
- Actor label from `system` or dispatcher input.

### Dashboard (`dashboard/`)

- `GET /api/v1/dashboard/overview` returns `totalTrucks`, `availableTrucks`, `activeBookings`, `activeEmergencies`, `pendingRescuePlans`, `totalPalletCapacity`, `allocatedPallets`, `availablePallets`; all derived from database state, never hardcoded.

### Health (`health/`)

- `GET /health` returns `{ data: { status: "ok", service: "rajtech-api" } }`.
- `GET /health/ready` checks PostgreSQL; on failure returns 503 `DATABASE_UNAVAILABLE`; on success includes `redis: "up" | "down"` without failing when Redis is unavailable (cache bypass).

### Router wiring and caching (`app.ts`)

- The `/api/v1` router mounts trucks, telemetry at `/trucks/:truckId/telemetry`, `/bookings`, `/audit-logs`, `/dashboard`, `/search`, `/simulations`, and disruptions/rescue at `/`.
- The cache middleware matches `/api/v1/` GET responses and caches them in Redis with `X-Cache`, and successful mutations invalidate the cache version; `/api/v1` responses send `Cache-Control: no-store`.

## 13. Error Handling, Logging, Validation, Security

- One typed `AppError` and one error middleware; stable envelopes and documented codes/statuses (see `skills/api-spec-writer/API.md`). `TRUCK_VERSION_CONFLICT` maps to 409; `RESCUE_PLAN_ALREADY_PROCESSED` covers stale `expectedRevision`/version and already-processed plans; `BOOKING_NOT_EDITABLE` also covers cancel blocked by active rescue allocations.
- Never return raw DB errors/SQL/stack traces/secrets; log and return `INTERNAL_ERROR` 500 for unexpected errors.
- Validate every external input at HTTP boundary with Zod; reject unknown fields where practical; UUID params, positive int palletCount, finite temperatures `min <= max`, bounded pagination (default 20, max 100), supported enums, non-empty length-limited strings, strict telemetry body, bounded simulation inputs, mutually exclusive `deliveryBy`/`spoilageDeadline`; normalize strings and aliases before hashing.
- Log request ID/method/URL/status/duration and structured errors; don't log credentials/full sensitive payloads. Log transaction conflict retries and simulation cleanup failures as warnings.
- Never trust client-supplied capacity, totals, scores, eligibility, allocations, slot maps or idempotency response; recompute server-side.
- No auth in this prototype by assignment scope.

## 14. Scalability and Performance Considerations

MVP keeps one PostgreSQL service plus Redis Stack for non-authoritative read-response caching; use indexed lookups, grouped capacity aggregation, bounded pagination, select only required fields and avoid N+1 queries. Use transactions around capacity/rescue/telemetry writes; lock ordered truck rows. Keep allocation selection efficient (eligible fleet is small in prototype). The slots endpoint reads one truck and its active booking/rescue allocations (indexed by `truckId, status`) and projects in memory without persistence. Telemetry ingestion is bounded to one reading per request and reuses an open breach disruption instead of creating duplicates. Simulations are intentionally bounded (`attempts` 2–20) and use one synthetic truck per run cleaned up via the existing cascade delete path. Redis Stack caches `/api/v1` GET responses with TTL + version invalidation and is inspectable via RedisInsight (`http://localhost:8001`); do not add a message queue for the synchronous transactional core and never read authoritative capacity/rescue/idempotency state from cache. The only external side effects are the best-effort local MailHog booking-confirmation and rescue-dispatch emails (never retried, never fail the operation, never resent on replay, failed/duplicate requests or losing concurrent decisions; v1 approve sends no email, v1 execute sends one after commit). Future: partial indexes, read replicas, async dispatch outbox with idempotent external side effects (out of scope).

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
SEED_COUNT=20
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
pnpm format:check
pnpm test           # unit tests; integration requires real PostgreSQL
pnpm build
pnpm check
```

Integration tests must run against real PostgreSQL, never SQLite or mocks. `pnpm format:check` runs Prettier over the backend package (including its markdown files); `pnpm format:root-md` formats repository markdown outside `git-log.md`. See `skills/testing-writer/TESTING.md` and `skills/debugging-writer/DEBUGGING.md`.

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
