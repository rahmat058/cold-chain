# Template: service

Path: `backend/src/features/<feature>/<feature>.service.ts`

Services own business invariants, transactions, locks, audit writes and mapper/error translation. Controllers never bypass services; models only talk to Prisma. Keep functions explicit and typed — no `any`.

```ts
import { appError } from '../../shared/error.js'
import * as model from './<feature>.model.js'

export const list = async (filters: QueryFilters) => {
  const [rows, total] = await Promise.all([model.listRecords(filters), model.countRecords(filters)])
  return { items: rows.map(toDto), total }
}

export const create = async (input: CreateInput) => {
  // 1) validate business invariants; 2) transaction + sorted locks where capacity/state changes
  // 3) write allocations/audit; 4) recompute derived values; 5) return typed DTO
  throw appError('NOT_IMPLEMENTED', 'Scaffold only; implement per assignment phase.')
}
```

## Mandatory invariants

### Capacity and truck service

- Capacity = active `BookingAllocation` pallets + active rescue reservations; recompute inside the transaction after locking truck rows; never store/return an unverified `availableCapacity` field.
- Reductions below allocated capacity rejected; truck status changes preserve allocation records; cooling-failed truck never becomes a rescue candidate.
- Audit writes for truck create/update/status changes.

### Booking (`POST /api/v1/bookings`)

- Require `Idempotency-Key`; durable `IdempotencyRecord` with unique key + canonical request hash (use `hashRequest` from `shared/idempotency.ts`) + stored response.
- Same key + same normalized payload -> replay stored result without creating another booking.
- Same key + different payload -> `409 IDEMPOTENCY_KEY_REUSED`.
- Concurrent same-key requests -> one logical booking; never two bookings.
- Start PostgreSQL transaction; find candidate trucks (`AVAILABLE`, temperature range fully covers shipment range); lock selected truck rows in sorted id order with `SELECT ... FOR UPDATE`; re-read status/temperature/capacity; deterministic split allocation (route fit, remaining capacity descending, stable truck ID); all-or-nothing persistence of booking + allocations + idempotency response + audit; rollback on any failure (`409 INSUFFICIENT_CAPACITY`, `422 NO_TEMPERATURE_COMPATIBLE_TRUCK`, `409 SHIPMENT_ALREADY_BOOKED`).
- Never return partial booking as success; cancellation releases active allocations atomically and writes audit.

### Emergency and rescue planner

- Emergency creation atomically persists emergency, applies truck status policy (`COOLING_FAILURE` -> `OUT_OF_SERVICE`; explicit documented policy for `TEMPERATURE_BREACH`), discovers affected active cargo, writes audit, makes emergency available for planning.
- Planner stage A (eligibility): available, not affected failed truck, temperature zone covers shipment required range, sufficient remaining capacity, route policy, not committed incompatible operation. Stage B: score only eligible candidates using one weights module (distance 40, eta 30, capacity fit 20, route compatibility 10); normalize 0–100; deterministic tie-breaks; missing location/ETA uses documented neutral policy and exposes limitation.
- Store plan explanations (eligible/rejected reasons, score breakdown, planner version `heuristic-v1`, completeness); incomplete rescue marked incomplete and cannot be approved as complete.

### Rescue approval/rejection

- Conditional transition where `status = PENDING_APPROVAL` and `version = expectedVersion`; otherwise `409 RESCUE_PLAN_ALREADY_PROCESSED`.
- Lock selected candidate trucks in sorted order; revalidate status, temperature, capacity inside transaction.
- Atomically release/transfer source allocation quantity and create destination reservations without double-counting pallets.
- Write audit events; update emergency/plan states consistently; commit.
- Concurrent approvals: exactly one succeeds; one receives conflict; retry must not duplicate dispatch.
- Reject only pending plan; record dispatcher label, reason, timestamp, audit.

### Audit

Append-only through application code for truck changes, booking create/cancel, allocation changes, emergency changes, rescue plan generate/approve/reject/dispatch, idempotency conflicts where appropriate. Never store secrets or unnecessary personal data.

## Error and transaction rules

- Use `appError(code, message, details?)` only with codes in `skills/api-spec-writer/API.md` — `1. Conventions` (Error code catalogue). `NOT_IMPLEMENTED` is scaffold-only; remove as features land.
- Never expose raw DB/SQL errors; log structured errors in shared middleware.
- Bounded retries only for safe transient conflicts; never retry the best-effort MailHog booking-confirmation or rescue-dispatch emails (or any future external side effect). Mail failures are logged and never fail or roll back the committed operation.
- No in-memory idempotency/capacity; no SQLite/mocks for transaction/concurrency behavior.
- Services return typed DTOs; controllers wrap with envelope; never rewrap envelopes in services.
