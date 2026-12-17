# Database Schema and Data Model

## 1. Database

- Engine: PostgreSQL.
- ORM: Prisma.
- Primary identifiers: UUID.
- Time storage: PostgreSQL `timestamptz`, represented as JavaScript `Date`.
- Temperature: Celsius, stored as decimal values.
- Pallet capacity and pallet quantities: integers.
- Use foreign keys and database constraints wherever practical.

## 2. Entity Overview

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

## 3. Relationship Rules

- One truck has many temperature zones.
- One shipment may have multiple bookings over its lifecycle only if the product policy explicitly permits it. For this prototype, enforce one active booking per shipment.
- One booking has one or more booking allocations.
- One truck may receive many allocations.
- One emergency affects one truck and may concern multiple shipments through affected cargo records or derived active allocations.
- One emergency may have multiple rescue plans, but only one plan may be actively approved/dispatched at a time.
- One rescue plan has multiple proposed rescue allocations.
- Idempotency records are unique by key and store the request hash and response.
- Audit logs reference entities polymorphically using entity type and ID. Avoid pretending a polymorphic ID is a relational foreign key.

## 4. Capacity Accounting

Define active capacity-consuming allocation states explicitly.

For the prototype:

- Booking allocations consume capacity when their booking is `CONFIRMED` or `DISRUPTED` and the allocation has not been released.
- Cancelled or completed bookings do not consume capacity, subject to the chosen completion policy.
- Rescue allocation must not double-count the same cargo on both the distressed truck and the rescue truck. The approval transaction should atomically create the transfer and release/deactivate the corresponding source allocation quantity.
- Capacity calculations must happen inside the same transaction that locks the affected truck rows.

Prefer an explicit allocation status or `releasedAt` field so capacity queries do not rely on ambiguous parent state alone.

## 5. Prisma Schema Blueprint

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
  key         String            @unique
  requestHash String
  status      IdempotencyStatus @default(PROCESSING)
  response    Json?
  createdAt   DateTime          @default(now()) @db.Timestamptz(6)
  updatedAt   DateTime          @updatedAt @db.Timestamptz(6)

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

## 6. Important Schema Corrections Before Migration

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

## 7. Capacity Query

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

## 8. Required Indexes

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
- `IdempotencyRecord.key` unique.
- `AuditLog(entityType, entityId, createdAt)`.

## 9. Transaction and Locking Requirements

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
