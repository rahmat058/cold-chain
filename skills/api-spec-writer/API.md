# ColdChain Pro — API Specification (skills/api-spec-writer/API.md)

> Source of truth for the HTTP contract. Derived from `skills/prd-writer/PRD.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md`, and `backend/src/app.ts` / `backend/src/docs/openapi.ts`.
>
> Every feature route is versioned under `/api/v1`; no unversioned `/api` routes are mounted. Health stays at `/health` and `/health/ready`.

## Versioned API routes

### Trucks & Telemetry

- `GET /api/v1/trucks`
- `POST /api/v1/trucks`
- `GET /api/v1/trucks/:id/slots`
- `POST /api/v1/trucks/:id/telemetry`

### Bookings

- `POST /api/v1/bookings`
- `GET /api/v1/bookings/:id`
- `POST /api/v1/bookings/:id/cancel`

### Disruptions & Rescue Plans

- `POST /api/v1/disruptions`
- `GET /api/v1/disruptions`
- `POST /api/v1/disruptions/:id/rescue-plans/generate`
- `GET /api/v1/disruptions/:id/rescue-plans`
- `POST /api/v1/rescue-plans/:id/approve`
- `POST /api/v1/rescue-plans/:id/execute`

### Audit, Dashboard, Search & Simulations

- `GET /api/v1/audit-logs`
- `GET /api/v1/dashboard/overview`
- `GET /api/v1/search`
- `POST /api/v1/simulations/flash-surge`
- `POST /api/v1/simulations/retry-storm`

## 1. Conventions

- Base path: `/api/v1` for every feature route. Health is available at root `/health` and `/health/ready`.
- Content type: `application/json`.
- Dates: ISO 8601 UTC strings.
- Temperature: degrees Celsius.
- IDs: UUID strings.
- Pallet quantities: positive integers.
- Validation: Zod at the HTTP boundary; reject unknown fields where practical.
- Authentication: none. Authentication and authorization are explicitly out of scope for this prototype.
- Versioning: `/api/v1` is the single versioned API surface (hubs, `Truck.version`, derived slots, telemetry, bookings, disruptions, `RescuePlan.revision`, two-step approve/execute, audit logs, dashboard, global search and simulations). A future breaking change would introduce a new versioned segment and update this document first.
- Interactive documentation: Swagger UI is served at `GET /api-docs` and the OpenAPI 3.0.3 JSON document at `GET /api-docs.json`. The spec mirrors this contract for every `/api/v1` route.
- Caching/headers: every API response sends `Cache-Control: no-store`. Read-only GET responses under `/api/v1` are cached server-side in Redis (`X-Cache: HIT | MISS | BYPASS`, default TTL 60s) and invalidated on successful mutations; Redis never stores authoritative capacity/idempotency/rescue state.
- Envelopes: success is `{ data, meta? }`; errors are `{ error: { code, message, details } }`.

### Standard success envelope

```json
{
  "data": {},
  "meta": {}
}
```

`meta` is optional (used for pagination).

### Standard error envelope

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid.",
    "details": []
  }
}
```

Never expose stack traces, SQL, secrets or raw database errors to clients.

### Common status codes

| Code | Meaning                                     |
| ---- | ------------------------------------------- |
| 200  | Successful read or action                   |
| 201  | Resource created                            |
| 400  | Invalid request                             |
| 404  | Resource not found                          |
| 409  | Capacity, idempotency or state conflict     |
| 422  | Valid request that violates a business rule |
| 500  | Unexpected server error                     |
| 503  | Dependency unavailable                      |

### Error code catalogue

| Error code                        | HTTP | Meaning                                                                                                                                         |
| --------------------------------- | ---: | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`                |  400 | Invalid request shape or invalid values                                                                                                         |
| `IDEMPOTENCY_KEY_REQUIRED`        |  400 | Missing `Idempotency-Key` header (create bookings, disruptions, telemetry)                                                                      |
| `NOT_FOUND`                       |  404 | Resource not found                                                                                                                              |
| `IDEMPOTENCY_KEY_REUSED`          |  409 | Same key, different request payload (recorded with `IDEMPOTENCY_CONFLICT` audit for the operation scope)                                        |
| `INSUFFICIENT_CAPACITY`           |  409 | No complete allocation possible                                                                                                                 |
| `CAPACITY_CHANGED_RETRY`          |  409 | Transient capacity/idempotency change; retry the request safely                                                                                 |
| `SHIPMENT_ALREADY_BOOKED`         |  409 | Shipment already has an active booking                                                                                                          |
| `BOOKING_NOT_EDITABLE`            |  409 | Only active bookings (`CONFIRMED`/`DISRUPTED`) can be edited, or cancellation is blocked by active rescue allocations (`RESERVED`/`DISPATCHED`) |
| `TRUCK_VERSION_CONFLICT`          |  409 | Stale `expectedVersion` on truck update (`details: { expectedVersion, currentVersion }`)                                                        |
| `RESCUE_PLAN_ALREADY_PROCESSED`   |  409 | Plan is no longer pending/approved at the expected revision, stale `expectedRevision`, or disruption status disallows plan generation           |
| `RESCUE_CAPACITY_CHANGED`         |  409 | Capacity/eligibility/availability/temperature changed since planning                                                                            |
| `TRUCK_NOT_ELIGIBLE`              |  422 | Truck violates a business rule (including incomplete rescue plans that cannot be approved/executed)                                             |
| `NO_TEMPERATURE_COMPATIBLE_TRUCK` |  422 | No truck covers the shipment temperature range                                                                                                  |
| `INTERNAL_ERROR`                  |  500 | Unexpected server failure                                                                                                                       |
| `DATABASE_UNAVAILABLE`            |  503 | Database not ready or unavailable                                                                                                               |
| `NOT_IMPLEMENTED`                 |  501 | Scaffold-only response for routes not yet implemented; remove as each route is implemented                                                      |

## 2. Health

Health endpoints live at `/health` and `/health/ready`; they are not versioned under `/api/v1`.

### `GET /health`

Process health. Response `200`:

```json
{
  "data": {
    "status": "ok",
    "service": "rajtech-api"
  }
}
```

### `GET /health/ready`

Checks PostgreSQL connectivity and reports Redis cache availability. Response `200`:

```json
{
  "data": {
    "status": "ready",
    "database": "up",
    "redis": "up"
  }
}
```

`redis` is `"up"` or `"down"`; Redis being down does not fail readiness — read endpoints fall back to PostgreSQL with `X-Cache: BYPASS`. On PostgreSQL failure: `503 DATABASE_UNAVAILABLE`.

## 12. Dashboard and global search

### `GET /api/v1/dashboard/overview`

Response `200`:

```json
{
  "data": {
    "totalTrucks": 12,
    "availableTrucks": 8,
    "activeBookings": 24,
    "activeEmergencies": 2,
    "pendingRescuePlans": 1,
    "totalPalletCapacity": 120,
    "allocatedPallets": 76,
    "availablePallets": 44
  }
}
```

All values are derived from database state, never hardcoded.

### Global Search

#### `GET /api/v1/search?q=<term>`

Case-insensitive global search for the operations console.

- `q` is required, trimmed, 1-100 characters; unknown query parameters are rejected with `400 VALIDATION_ERROR`.
- Searches Trucks (`truckNumber`, `origin`, `destination`, `region`), Bookings/Shipments (`reference`, `origin`, `destination`), Emergencies (`truckNumber`, `description`), Rescue Plans (emergency truck number / allocation shipment reference), and deduplicated Locations.
- Each entity group is capped at 5 results with deterministic ordering.
- Response `200`:

```json
{
  "data": {
    "query": "Dhaka",
    "results": [
      {
        "id": "uuid",
        "entityType": "TRUCK",
        "title": "TRUCK-001",
        "subtitle": "Dhaka → Chattogram · AVAILABLE",
        "reference": "TRUCK-001",
        "matchedField": "origin"
      }
    ]
  }
}
```

`entityType` is one of `TRUCK`, `BOOKING`, `EMERGENCY`, `RESCUE_PLAN`, `LOCATION`. The frontend maps results to deep links with `highlight=<id>` / filter query parameters.

## 3. Trucks

#### `GET /api/v1/trucks`

Query parameters: `status` (optional `TruckStatus`), `search` (optional trimmed 1–100), `page` (default 1), `limit` (default 20, max 100). Response `200`:

```json
{
  "data": [
    {
      "id": "uuid",
      "truckNumber": "TRUCK-001",
      "status": "AVAILABLE",
      "version": 1,
      "totalCapacity": 10,
      "allocatedPallets": 4,
      "availablePallets": 6,
      "temperatureZones": [{ "minTemp": -25, "maxTemp": -15 }],
      "temperatureBounds": { "minTemp": -25, "maxTemp": -15 },
      "origin": "Dhaka",
      "destination": "Chattogram",
      "originHub": {
        "id": "uuid",
        "code": "HUB-DAC",
        "name": "Dhaka",
        "region": "Dhaka Division",
        "latitude": 23.8103,
        "longitude": 90.4125
      },
      "destinationHub": {
        "id": "uuid",
        "code": "HUB-CGP",
        "name": "Chattogram",
        "region": "Chattogram Division",
        "latitude": 22.3569,
        "longitude": 91.7832
      },
      "latitude": 23.8103,
      "longitude": 90.4125
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1 }
}
```

- `version`: optimistic integer >= 1; increments on `PATCH` and system status changes (emergency/disruption or telemetry), never on capacity-only allocation rows.
- `allocatedPallets` / `availablePallets`: derived from active booking allocations (`BOOKING` with booking `CONFIRMED`/`DISRUPTED`) plus active rescue allocations (`RESERVED`/`DISPATCHED`); never accepted from the client.
- `temperatureBounds`: overall min/max derived from `temperatureZones` (or `null`).
- `originHub` / `destinationHub`: optional Hub resolved from origin/destination text against hub `code`/`name` (case-insensitive) on create/update; unmatched values return `null`.

#### `POST /api/v1/trucks`

Request body (strict): `{ truckNumber (1–50), totalCapacity (positive int), status? (default AVAILABLE), origin? (1–100 | null), destination? (1–100 | null), latitude? (-90..90 | null), longitude? (-180..180 | null), temperatureZones: [{ minTemp, maxTemp }] (min 1, minTemp <= maxTemp) }`. Response `201` with the created truck (includes `version: 1`, resolved hubs, `temperatureBounds`, derived capacity). Unique `truckNumber` conflicts return `422 TRUCK_NOT_ELIGIBLE`; audit `TRUCK_CREATED`.

#### `GET /api/v1/trucks/:truckId`

Returns one truck DTO. Invalid UUID `400 VALIDATION_ERROR`; unknown `404 NOT_FOUND`.

#### `PATCH /api/v1/trucks/:truckId`

Request body: any subset of the create fields plus optional `expectedVersion` (positive int); at least one field other than `expectedVersion` is required. Sending `null` for optional route/coordinate fields clears them. Response `200` with updated truck (`version` incremented by 1).

- Inside a locked transaction (`SELECT ... FOR UPDATE` on the truck), if `expectedVersion` is supplied and differs from the current version -> `409 TRUCK_VERSION_CONFLICT` with `details: { expectedVersion, currentVersion }`; no fields change.
- Capacity cannot drop below currently allocated pallets -> `422 TRUCK_NOT_ELIGIBLE`.
- Duplicate `truckNumber` -> `422 TRUCK_NOT_ELIGIBLE`.
- Audits `TRUCK_UPDATED`, plus `TRUCK_STATUS_CHANGED` when status actually changes.
- Unknown ID `404 NOT_FOUND`; invalid body/UUID `400 VALIDATION_ERROR`.

#### `DELETE /api/v1/trucks/:truckId`

Full transactional cascade (zones, allocations, affected bookings/shipments, emergencies/rescue plans/allocations); append-only audit logs preserved; writes `TRUCK_DELETED`. Response `200`: `{ "data": { "id": "uuid" } }`.

## 4. Truck slots (derived projection)

#### `GET /api/v1/trucks/:truckId/slots`

Read-only projection; slots are never persisted and never used for capacity math. Response `200`:

```json
{
  "data": {
    "truckId": "uuid",
    "totalCapacity": 10,
    "allocatedPallets": 4,
    "availablePallets": 6,
    "slots": [
      {
        "id": "uuid:1",
        "slotNumber": 1,
        "status": "OCCUPIED",
        "shipmentId": "uuid",
        "shipmentReference": "SHIP-1001",
        "allocationId": "uuid",
        "allocationType": "BOOKING"
      },
      {
        "id": "uuid:5",
        "slotNumber": 5,
        "status": "RESERVED",
        "shipmentId": "uuid",
        "shipmentReference": "SHIP-1002",
        "allocationId": "uuid",
        "allocationType": "RESCUE"
      },
      {
        "id": "uuid:10",
        "slotNumber": 10,
        "status": "AVAILABLE",
        "shipmentId": null,
        "shipmentReference": null,
        "allocationId": null,
        "allocationType": null
      }
    ]
  }
}
```

Projection rules:

- Includes active booking allocations (`status = ACTIVE` and booking `CONFIRMED`/`DISRUPTED`) as `OCCUPIED` with `allocationType: "BOOKING"`, and active rescue allocations (`RESERVED`/`DISPATCHED`) as `RESERVED` with `allocationType: "RESCUE"`.
- Entries are sorted by allocation `createdAt` ascending, then stable `allocationId`, then `allocationType`; each allocation consumes `palletCount` consecutive slots starting at slot 1.
- Slot ids are `${truckId}:${slotNumber}`. Slots beyond allocations up to `totalCapacity` are `AVAILABLE` with null shipment/allocation fields. Output never exceeds `totalCapacity` slots.
- `allocatedPallets` is the sum of included allocation pallets; `availablePallets = max(0, totalCapacity - allocatedPallets)`.
- Invalid UUID `400 VALIDATION_ERROR`; unknown truck `404 NOT_FOUND`.

## 5. Telemetry ingestion

#### `POST /api/v1/trucks/:truckId/telemetry`

Required header `Idempotency-Key` (trimmed, 1–200 chars; missing -> `400 IDEMPOTENCY_KEY_REQUIRED`; durable scope `TELEMETRY`). Request body (strict):

```json
{
  "observedTemp": -20,
  "recordedAt": "2026-12-17T10:00:00.000Z",
  "source": "sensor-a"
}
```

- `observedTemp` required finite number; `recordedAt` optional ISO 8601 date-time (defaults to server time); `source` optional trimmed 1–100 chars (defaults to `manual`).
- Response `201` (new or idempotent replay):

```json
{
  "data": {
    "telemetryId": "uuid",
    "truckId": "uuid",
    "observedTemp": -20,
    "recordedAt": "2026-12-17T10:00:00.000Z",
    "breach": false,
    "severity": null,
    "truckStatus": "AVAILABLE",
    "disruption": null,
    "affectedShipments": []
  }
}
```

Behavior (single PostgreSQL transaction, truck row locked):

- Breach evaluation: `observedTemp` is bounded to the `Decimal(5,2)` range and normalized to 2 decimals before evaluation/storage; a reading breaches when `observedTemp` is outside any active affected shipment's required range or outside all truck zones (inclusive boundaries count as within range).
- Deterministic severity from absolute deviation (°C): `>= 5` `CRITICAL`, `>= 3` `HIGH`, `>= 1` `MEDIUM`, `> 0` `LOW`; non-breach returns `severity: null`.
- On breach: if an open `TEMPERATURE_BREACH` emergency/disruption exists for the truck (`DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `APPROVED` or `DISPATCHED`), reuse it, update its `observedTemp` and escalate its `severity` only when the new reading is at least as severe (never downgrade), and keep its stored affected-cargo snapshot; otherwise create one through the shared creation helper (`DETECTED`, `observedTemp`, computed severity). Set truck status to `MAINTENANCE` (incrementing `Truck.version`) only when it is not already `MAINTENANCE` or `OUT_OF_SERVICE`; `OUT_OF_SERVICE` always takes precedence. Response `disruption` is the full disruption record and `affectedShipments` is the snapshot for the reading.
- On non-breach: persists `TelemetryReading` and `TRUCK_TELEMETRY_RECORDED` audit only; truck status/version stay unchanged; `disruption` is `null` and `affectedShipments` is `[]`.
- Always writes `TRUCK_TELEMETRY_RECORDED`; on breach creation also `EMERGENCY_CREATED` and (when status changes) `TRUCK_STATUS_CHANGED`. Repeated breached readings reuse the open disruption and do not create duplicate open events.
- Idempotency: the canonical hash includes route `truckId` plus the normalized body (`{ truckId, input }`), so reusing a key on another truck is a conflict. Same key + same canonical payload replays the stored `201` response with no new reading/disruption/audit; same key + different payload returns `409 IDEMPOTENCY_KEY_REUSED` with an `IDEMPOTENCY_CONFLICT` audit (`scope: "TELEMETRY"`). Expired records (24h TTL) are reset for the new request; concurrent same-key requests serialize on the durable record and create one reading/disruption.
- Errors: `400 IDEMPOTENCY_KEY_REQUIRED` / `VALIDATION_ERROR`, `404 NOT_FOUND` (truck), `409 IDEMPOTENCY_KEY_REUSED`, `500 INTERNAL_ERROR`. Missing truck leaves no telemetry or idempotency row.

## 6. Bookings

#### `GET /api/v1/bookings`

Query parameters: `status`, `shipmentReference`, `page` (default 1), `limit` (default 20, max 100). Response `200` with `data: BookingRecord[]` and `meta`.

#### `POST /api/v1/bookings`

Required header `Idempotency-Key` (`scope: BOOKING`). Request body:

```json
{
  "shipment": {
    "reference": "SHIP-1001",
    "palletCount": 6,
    "requiredMinTemp": -22,
    "requiredMaxTemp": -18,
    "origin": "Dhaka",
    "destination": "Chattogram",
    "urgency": "HIGH",
    "spoilageDeadline": "2026-12-26T12:00:00.000Z"
  }
}
```

- `spoilageDeadline` is a v1 alias for `deliveryBy`; provide exactly one (`400 VALIDATION_ERROR` when both are supplied). Validation normalizes the alias to `deliveryBy` before canonical hashing, so both aliases replay the same key.
- `origin`/`destination` are matched to hubs by code/name (case-insensitive) and persisted on the shipment (`originHub`/`destinationHub`).
- Response `201`: `{ bookingId, shipmentId, status: "CONFIRMED", allocations: [{ truckId, truckNumber, palletCount }], totalAllocated }`.
- Best-effort booking-confirmation email only after a newly created `CONFIRMED` booking commits; replays, rollbacks, key reuse, update, cancel and simulations send no email.
- Business failures roll back completely; business-reason failures (`INSUFFICIENT_CAPACITY`, `NO_TEMPERATURE_COMPATIBLE_TRUCK`, `CAPACITY_CHANGED_RETRY`) also write a best-effort `BOOKING_ROLLED_BACK` audit outside the transaction.
- Errors: `400 IDEMPOTENCY_KEY_REQUIRED`/`VALIDATION_ERROR`, `409 IDEMPOTENCY_KEY_REUSED`/`INSUFFICIENT_CAPACITY`/`SHIPMENT_ALREADY_BOOKED`/`CAPACITY_CHANGED_RETRY`, `422 NO_TEMPERATURE_COMPATIBLE_TRUCK`.

#### `GET /api/v1/bookings/:bookingId`

Response `200` with `BookingRecord`:

```json
{
  "data": {
    "bookingId": "uuid",
    "shipmentId": "uuid",
    "status": "CONFIRMED",
    "createdAt": "2026-12-17T10:00:00.000Z",
    "updatedAt": "2026-12-17T10:00:00.000Z",
    "shipment": {
      "id": "uuid",
      "reference": "SHIP-1001",
      "palletCount": 6,
      "requiredMinTemp": -22,
      "requiredMaxTemp": -18,
      "origin": "Dhaka",
      "destination": "Chattogram",
      "originHub": null,
      "destinationHub": null,
      "urgency": "HIGH",
      "status": "BOOKED",
      "deliveryBy": "2026-12-26T12:00:00.000Z",
      "spoilageDeadline": "2026-12-26T12:00:00.000Z"
    },
    "allocations": [
      {
        "id": "uuid",
        "truckId": "uuid",
        "truckNumber": "TRUCK-003",
        "palletCount": 6,
        "status": "ACTIVE"
      }
    ],
    "totalAllocated": 6
  }
}
```

`originHub`/`destinationHub` are Hub objects or `null`. `deliveryBy` and `spoilageDeadline` are always equal (`null` when unset). Invalid/unknown ID -> `400`/`404`.

#### `PATCH /api/v1/bookings/:bookingId`

Same request body as create (no `Idempotency-Key`), accepts `spoilageDeadline` alias. Only `CONFIRMED`/`DISRUPTED` bookings are editable (`409 BOOKING_NOT_EDITABLE`); locks booking + trucks in sorted order, removes existing allocations inside the transaction, recomputes capacity and reallocates deterministically, updates shipment fields/hub links, audits `BOOKING_UPDATED`. Insufficient capacity rolls back (`409 INSUFFICIENT_CAPACITY`); duplicate reference `409 SHIPMENT_ALREADY_BOOKED`; temperature mismatch `422 NO_TEMPERATURE_COMPATIBLE_TRUCK`. Response `200` with full `BookingRecord`.

#### `POST /api/v1/bookings/:bookingId/cancel`

- One transaction: locks the booking row then active-allocation truck rows in sorted order.
- Already `CANCELLED` bookings return the current `BookingRecord` (`200`, idempotent).
- If any linked `RescueAllocation` whose `sourceAllocationId` references an allocation of this booking is `RESERVED` or `DISPATCHED` -> `409 BOOKING_NOT_EDITABLE` and nothing changes.
- Otherwise marks active booking allocations `RELEASED` with `releasedAt`, sets booking and shipment to `CANCELLED`, and writes `BOOKING_CANCELLED` plus one `ALLOCATION_RELEASED` audit per released allocation.
- Response `200` with `BookingRecord` (allocations show `RELEASED`). Unknown ID `404 NOT_FOUND`.

## 7. Disruptions

#### `GET /api/v1/disruptions`

Query parameters: `status`, `severity`, `type` (`COOLING_FAILURE | TEMPERATURE_BREACH | BREAKDOWN | DELAY`), `page` (default 1), `limit` (default 20, max 100). Response `200` with `data: DisruptionRecord[]` and `meta`.

#### `POST /api/v1/disruptions`

Required header `Idempotency-Key` (`scope: EMERGENCY`). Body: `{ truckId (uuid), type, severity, description (trimmed 1–1000), observedTemp? (finite number) }` — strict Zod.

- Truck status policy: `COOLING_FAILURE`/`BREAKDOWN` -> `OUT_OF_SERVICE`; `TEMPERATURE_BREACH` -> `MAINTENANCE`; `DELAY` leaves status unchanged. `Truck.version` increments only when status changes; `TRUCK_STATUS_CHANGED` audited only then.
- Snapshots active allocations on the truck into `affectedShipments`: `[{ shipmentId, shipmentReference, affectedPallets, requiredMinTemp, requiredMaxTemp }]`.
- Response `201` `DisruptionRecord` (the `EmergencyDto` shape): `{ id, truckId, truckNumber, type, severity, status: "DETECTED", description, observedTemp, createdAt, updatedAt, affectedShipments }`.
- Idempotency: same key + same payload replays stored `201`; different payload -> `409 IDEMPOTENCY_KEY_REUSED` + `IDEMPOTENCY_CONFLICT` (`scope: "EMERGENCY"`). Unknown truck `404 NOT_FOUND`; missing key `400 IDEMPOTENCY_KEY_REQUIRED`.

#### `GET /api/v1/disruptions/:disruptionId`

Returns `DisruptionDetail`: `DisruptionRecord` plus `rescuePlans` summaries:

```json
{
  "rescuePlans": [
    {
      "rescuePlanId": "uuid",
      "disruptionId": "uuid",
      "status": "PENDING_APPROVAL",
      "revision": 1,
      "plannerVersion": "heuristic-v1",
      "complete": true,
      "createdAt": "2026-12-17T10:00:00.000Z"
    }
  ]
}
```

Summaries expose `revision` and `disruptionId`. Unknown ID `404 NOT_FOUND`.

#### `PATCH /api/v1/disruptions/:disruptionId`

Editable report fields only: at least one of `severity`, `description`, `observedTemp` (`null` clears); strict Zod rejects unknown fields. Locks the row, writes `EMERGENCY_UPDATED` (`changedFields`, `from`, `to`) and returns `200` `DisruptionDetail`. Empty/invalid body `400 VALIDATION_ERROR`; unknown ID `404 NOT_FOUND`.

#### `DELETE /api/v1/disruptions/:disruptionId`

Deletes the disruption with its rescue plans/allocations in one locked transaction, preserves audit logs and writes `EMERGENCY_DELETED`. Rejects with `409 RESCUE_PLAN_ALREADY_PROCESSED` while any rescue plan is `APPROVED`/`DISPATCHED` or any rescue allocation is `RESERVED`/`DISPATCHED`. Response `200`: `{ "data": { "id": "uuid" } }`.

## 8. Rescue planning

#### `POST /api/v1/disruptions/:disruptionId/rescue-plans/generate`

Optional body `{ "strategy": "BALANCED" }` (default `BALANCED`; unknown fields rejected). Runs the deterministic two-stage planner and local `local-heuristic` / `local-triage-v1` assistant. Response `201`:

```json
{
  "data": {
    "rescuePlanId": "uuid",
    "disruptionId": "uuid",
    "revision": 1,
    "status": "PENDING_APPROVAL",
    "plannerVersion": "heuristic-v1",
    "createdAt": "2026-12-17T10:00:00.000Z",
    "complete": true,
    "candidates": [
      {
        "truckId": "uuid",
        "truckNumber": "TRUCK-003",
        "eligible": true,
        "proposedPallets": 4,
        "score": 91.5,
        "scoreBreakdown": {
          "distance": 95,
          "eta": 90,
          "capacityFit": 85,
          "routeCompatibility": 100
        },
        "reasons": ["Temperature range is compatible."]
      }
    ],
    "rejectedCandidates": [
      {
        "truckId": "uuid",
        "truckNumber": "TRUCK-004",
        "reasons": ["Temperature range is incompatible."]
      }
    ],
    "limitations": [],
    "assistant": {
      "provider": "local-heuristic",
      "version": "local-triage-v1",
      "summary": "…",
      "recommendation": "READY_FOR_REVIEW",
      "riskFlags": [],
      "candidateNotes": []
    }
  }
}
```

- Allowed only while the disruption is `DETECTED`, `PLANNING`, `PENDING_APPROVAL` or `REJECTED`; other statuses return `409 RESCUE_PLAN_ALREADY_PROCESSED` before any write. Unknown disruption `404 NOT_FOUND`.
- Moves the disruption to `PENDING_APPROVAL` only when not already there; generation is advisory only and reserves no capacity.
- Incomplete plans (`complete: false`) are marked and cannot be approved/executed as complete (`422 TRUCK_NOT_ELIGIBLE`).
- Audits `RESCUE_PLAN_GENERATED`; `EMERGENCY_STATUS_CHANGED` only on actual transition.

#### `GET /api/v1/disruptions/:disruptionId/rescue-plans`

Returns `data: RescuePlanDetail[]` for the disruption (newest first); unknown disruption `404 NOT_FOUND`.

#### `GET /api/v1/rescue-plans/:rescuePlanId`

Returns `RescuePlanDetail`:

```json
{
  "rescuePlanId": "uuid",
  "disruptionId": "uuid",
  "revision": 1,
  "status": "PENDING_APPROVAL",
  "plannerVersion": "heuristic-v1",
  "createdAt": "…",
  "updatedAt": "…",
  "approvedBy": null,
  "decisionReason": null,
  "complete": true,
  "totalAffectedPallets": 4,
  "coveredPallets": 4,
  "candidates": [],
  "rejectedCandidates": [],
  "limitations": [],
  "affectedShipments": [],
  "assistant": null,
  "allocations": [
    {
      "id": "uuid",
      "truckId": "uuid",
      "truckNumber": "TRUCK-003",
      "shipmentId": "uuid",
      "shipmentReference": "SHIP-1001",
      "palletCount": 4,
      "status": "PROPOSED",
      "sourceAllocationId": "uuid"
    }
  ]
}
```

Unknown ID `404 NOT_FOUND`.

#### `DELETE /api/v1/rescue-plans/:rescuePlanId`

Locks the emergency/disruption row, deletes the plan (FK cascade to rescue allocations), preserves audit history and writes `RESCUE_PLAN_DELETED`. Rejects with `409 RESCUE_PLAN_ALREADY_PROCESSED` when the plan is `APPROVED`/`DISPATCHED` or has `RESERVED`/`DISPATCHED` allocations. Response `200`: `{ "data": { "id": "uuid" } }`.

## 9. Rescue decisions (two-step)

All decision calls use `expectedRevision` (positive int) and `dispatcher` (trimmed 1–100 chars); reject also requires `reason` (trimmed 1–500 chars). Conflicts are audited with best-effort `RESCUE_PLAN_CONFLICT` events outside the rolled-back transaction.

#### `POST /api/v1/rescue-plans/:rescuePlanId/approve`

Request body: `{ "expectedRevision": 1, "dispatcher": "dispatcher-1" }`. Response `200`:

```json
{
  "data": {
    "rescuePlanId": "uuid",
    "disruptionId": "uuid",
    "revision": 2,
    "status": "APPROVED",
    "approvedBy": "dispatcher-1",
    "allocations": [
      {
        "truckId": "uuid",
        "truckNumber": "TRUCK-003",
        "shipmentId": "uuid",
        "palletCount": 4,
        "status": "RESERVED"
      }
    ]
  }
}
```

Rules:

- Locks the emergency/disruption row first, then conditionally transitions `PENDING_APPROVAL` at `revision = expectedRevision`: sets `APPROVED`, increments `revision` by 1 and records `approvedBy = dispatcher`.
- Incomplete plan -> `422 TRUCK_NOT_ELIGIBLE` (transaction rolls back).
- Locks candidate trucks in sorted ID order; revalidates candidate `AVAILABLE` status, temperature compatibility and derived capacity -> `409 RESCUE_CAPACITY_CHANGED` if changed.
- Validates source `BookingAllocation` rows (active, from `CONFIRMED`/`DISRUPTED` booking, matching shipment, total transfer <= source pallets); moves rescue allocations `PROPOSED -> RESERVED` and transfers/releases source allocations atomically without double counting.
- Moves the disruption to `APPROVED` unless already `APPROVED`/`DISPATCHED`; audits `ALLOCATION_TRANSFERRED`, `RESCUE_ALLOCATION_RESERVED`, `EMERGENCY_STATUS_CHANGED` (when changed) and `RESCUE_PLAN_APPROVED`.
- Sends **no email** for approval.
- Errors: `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `409 RESCUE_PLAN_ALREADY_PROCESSED` (stale revision/wrong status/competing decision), `409 RESCUE_CAPACITY_CHANGED`, `422 TRUCK_NOT_ELIGIBLE`.

#### `POST /api/v1/rescue-plans/:rescuePlanId/execute`

Request body: `{ "expectedRevision": 2, "dispatcher": "executor-1" }` (same schema as approve). Response `200`:

```json
{
  "data": {
    "rescuePlanId": "uuid",
    "disruptionId": "uuid",
    "revision": 3,
    "status": "DISPATCHED",
    "approvedBy": "dispatcher-1",
    "allocations": [
      {
        "truckId": "uuid",
        "truckNumber": "TRUCK-003",
        "shipmentId": "uuid",
        "palletCount": 4,
        "status": "DISPATCHED"
      }
    ]
  }
}
```

Rules:

- Locks the emergency/disruption row first, then conditionally transitions `APPROVED` at `revision = expectedRevision`: sets `DISPATCHED`, increments `revision` by 1. Wrong status/stale revision/duplicate execute -> `409 RESCUE_PLAN_ALREADY_PROCESSED`.
- Incomplete plan -> `422 TRUCK_NOT_ELIGIBLE`.
- Locks candidate trucks in sorted ID order and revalidates candidate `AVAILABLE` status and temperature compatibility -> `409 RESCUE_CAPACITY_CHANGED`; capacity is already held by `RESERVED` allocations and is not re-checked.
- Moves rescue allocations `RESERVED -> DISPATCHED`, moves the disruption to `DISPATCHED`, writes `RESCUE_ALLOCATION_DISPATCHED`, `EMERGENCY_STATUS_CHANGED` (when changed) and `RESCUE_PLAN_DISPATCHED`.
- Sends one best-effort dispatch email only after commit (approvedBy preserved); duplicate execute sends no email.
- Errors: `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `409 RESCUE_PLAN_ALREADY_PROCESSED`, `409 RESCUE_CAPACITY_CHANGED`, `422 TRUCK_NOT_ELIGIBLE`.

#### `POST /api/v1/rescue-plans/:rescuePlanId/reject`

Request body: `{ "expectedRevision": 1, "dispatcher": "dispatcher-2", "reason": "Alternative transport arranged." }`. Response `200`:

```json
{
  "data": {
    "rescuePlanId": "uuid",
    "disruptionId": "uuid",
    "revision": 2,
    "status": "REJECTED",
    "dispatcher": "dispatcher-2",
    "reason": "Alternative transport arranged.",
    "rejectedAt": "2026-12-17T10:05:00.000Z"
  }
}
```

- Only pending plans can be rejected; locks emergency/disruption row, conditionally transitions `PENDING_APPROVAL` at `expectedRevision`, sets `REJECTED`, increments `revision`, records `approvedBy = dispatcher` and `decisionReason = reason`.
- If no other pending plan remains and the disruption is in `DETECTED`/`PLANNING`/`PENDING_APPROVAL`/`APPROVED`, marks it `REJECTED`.
- Writes `RESCUE_PLAN_REJECTED` and status-change audit; rejected plans cannot be approved/executed later. Stale/duplicate reject -> `409 RESCUE_PLAN_ALREADY_PROCESSED` + `RESCUE_PLAN_CONFLICT` audit.

## 10. Audit logs

#### `GET /api/v1/audit-logs`

Query parameters: `entityType`, `entityId`, `action`, `from`, `to`, `page` (default 1), `limit` (default 20, max 100). Response `200` with `data: AuditLogEntry[]` and `meta`. `entityId` accepts a UUID or a bounded non-UUID key (1–200 chars, e.g. idempotency-conflict/rollback audit keys). Audit actions include `TRUCK_TELEMETRY_RECORDED`, `RESCUE_ALLOCATION_RESERVED`, `BOOKING_ROLLED_BACK`, `RESCUE_PLAN_CONFLICT`, `SIMULATION_FLASH_SURGE_COMPLETED` and `SIMULATION_RETRY_STORM_COMPLETED` alongside existing actions.

## 11. Simulations

Bounded in-process concurrency scenarios using real booking/idempotency services against PostgreSQL. Each run creates an isolated synthetic truck with a unique temperature range outside existing fleet zones, uses confirmation-email-disabled booking creation, derives results from database state, cleans up the synthetic truck via the cascade delete path in `finally`, and writes a `SIMULATION_*_COMPLETED` audit event. No external load generator or mock is used.

#### `POST /api/v1/simulations/flash-surge`

Request body (optional, strict):

```json
{ "attempts": 8, "palletCount": 1, "capacity": 3 }
```

- `attempts` integer 2–20 (default 8); `palletCount` integer 1–20 (default 1); `capacity` optional integer 1–100 and strictly smaller than `attempts * palletCount`.
- When `capacity` is omitted, the server derives a bounded capacity smaller than total demand.
- Fires all `attempts` unique-key bookings concurrently; response `200`:

```json
{
  "data": {
    "simulationId": "uuid",
    "scenario": "flash-surge",
    "attempts": 8,
    "succeeded": 3,
    "conflicted": 5,
    "failed": 0,
    "capacity": 3,
    "palletCount": 1,
    "allocatedPallets": 3,
    "oversold": false,
    "durationMs": 42
  }
}
```

- `conflicted` counts business conflicts (`INSUFFICIENT_CAPACITY`, `CAPACITY_CHANGED_RETRY`, `IDEMPOTENCY_KEY_REUSED`, `SHIPMENT_ALREADY_BOOKED`, `BOOKING_NOT_EDITABLE`); other errors count as `failed`. `oversold` is derived from actual allocated pallets on the synthetic truck vs `capacity`. `simulationId` is the audit entity id.

#### `POST /api/v1/simulations/retry-storm`

Request body (optional, strict): `{ "attempts": 8, "palletCount": 1 }` (`attempts` 2–20 default 8; `palletCount` 1–20 default 1; unknown fields rejected). Fires all `attempts` requests concurrently with one identical idempotency key and payload. Response `200`:

```json
{
  "data": {
    "simulationId": "uuid",
    "scenario": "retry-storm",
    "attempts": 8,
    "created": 1,
    "replayed": 7,
    "conflicted": 0,
    "failed": 0,
    "distinctBookingIds": 1,
    "allocatedPallets": 1,
    "idempotencyHeld": true,
    "durationMs": 55
  }
}
```

- `idempotencyHeld` is true only when `created === 1`, `replayed === attempts - 1`, `distinctBookingIds === 1` and `allocatedPallets === palletCount`.
- Errors for both simulations: `400 VALIDATION_ERROR` (bounds, capacity >= demand, unknown fields), `500 INTERNAL_ERROR`.

## 13. Pagination, Filtering and Sorting

- `page`: integer >= 1, default 1.
- `limit`: integer 1..100, default 20; values above 100 are rejected or clamped consistently.
- Pagination responses include `meta: { page, limit, total }`.
- Resource filters: trucks (`status`, `search`), bookings (`status`, `shipmentReference`), emergencies (`status`, `severity`, `type`), audit logs (`entityType`, `entityId`, `action`, `from`, `to`).
- Sorting is deterministic where exposed: trucks sorted by stable truck ID, rescue candidates by score with documented deterministic tie-breaks.

## 14. Validation Rules

- IDs must be valid UUIDs.
- Pallet counts must be positive integers.
- Temperature values must be finite numbers with `min <= max`.
- `truckNumber`, shipment reference and idempotency key must be non-empty and length-limited (`Idempotency-Key` maximum 200 characters). `Idempotency-Key` is required for `POST /api/v1/bookings` (`scope: BOOKING`), `POST /api/v1/disruptions` (`scope: EMERGENCY`), and `POST /api/v1/trucks/:truckId/telemetry` (`scope: TELEMETRY`); scopes are independent and records expire 24 hours after creation/completion.
- `Shipment` input accepts `deliveryBy` or the v1 alias `spoilageDeadline` (ISO 8601 date-time), never both (`400 VALIDATION_ERROR`). Validation normalizes `spoilageDeadline` to `deliveryBy` before canonical hashing, so both aliases replay the same key; responses include both fields with equal values.
- Truck `PATCH` accepts optional positive-integer `expectedVersion`; stale values return `409 TRUCK_VERSION_CONFLICT` with `{ expectedVersion, currentVersion }` details. `expectedVersion` alone does not satisfy the at-least-one-field update rule.
- Telemetry body is strict `{ observedTemp: finite number, recordedAt?: ISO 8601 date-time, source?: trimmed 1–100 chars }`; `recordedAt` defaults to server time and `source` defaults to `manual`.
- Simulation payloads are strict: `attempts` integer 2–20 (default 8), `palletCount` integer 1–20 (default 1), optional flash-surge `capacity` integer 1–100 and strictly smaller than `attempts * palletCount`.
- All `/api/v1` responses send `Cache-Control: no-store`. Read-only GET responses are cached server-side in Redis (default TTL 60s, versioned keys invalidated on successful mutations, `X-Cache: HIT|MISS|BYPASS`); Redis outage degrades to cache bypass. Redis never caches authoritative capacity/idempotency/rescue state and no message queue is used.
- Pagination must be bounded.
- Enum fields must use supported values (`EmergencyType` includes `BREAKDOWN` and `DELAY`; `IdempotencyScope` includes `TELEMETRY`).
- Reject unknown fields where practical to catch client mistakes.
- Normalize strings before computing idempotency request hashes.
- Never trust client-supplied capacity, totals, scores, eligibility, allocations, slot maps or idempotency responses.

## 15. Rate Limiting, Webhooks, File Transfer, External APIs

- **Rate limiting:** none implemented in the prototype (no auth/infra scope). If added later, document limits and `429` behavior here.
- **Webhooks:** none. Partner systems call `POST /api/v1/bookings` directly; retries are handled by durable idempotency.
- **File upload/download:** none.
- **External API integrations:** none. See `skills/integrations-writer/INTEGRATIONS.md`.

## 16. Security Considerations

- No authentication by assignment scope; the API is not internet-hardened.
- Validate every input at the HTTP boundary with Zod; reject malformed/unknown input.
- Keep payload size limited, enable helmet security headers, explicit CORS allowlist, disable `x-powered-by`.
- Enforce capacity, temperature, idempotency, eligibility and state invariants server-side inside PostgreSQL transactions with sorted row locks.
- Do not expose stack traces, SQL, secrets or raw database errors; use one error middleware.
- Audit entries are append-only and contain no secrets or unnecessary personal data.
- Never log credentials or full sensitive payloads.

## 17. Example Request/Response Flow (Booking)

```http
POST /api/v1/bookings
Content-Type: application/json
Idempotency-Key: partner-0001

{"shipment":{"reference":"SHIP-1001","palletCount":6,"requiredMinTemp":-22,"requiredMaxTemp":-18,"origin":"Dhaka","destination":"Chattogram","urgency":"HIGH","deliveryBy":"2026-12-26T12:00:00.000Z"}}
```

Same key + same payload -> original `201` body again, no new booking. Same key + different payload -> `409` `{"error":{"code":"IDEMPOTENCY_KEY_REUSED","message":"...","details":[]}}`.

## 18. Implementation Notes

- Keep controllers thin; business invariants live in services and transactions.
- Use one common error middleware; no raw database errors.
- Log request IDs and operation IDs (see logging conventions).
- Match frontend service types to these response contracts (`frontend/src/services/<domain>/`); `services/http` uses the `/api/v1` base URL and every service (trucks, bookings, disruptions, rescue, audit, simulations, telemetry, dashboard overview and global search) targets `/api/v1`.
- Recompute all critical values server-side during booking, telemetry, slots and approval/execute.
- Mount feature routers only under `/api/v1`: trucks (+ slots), telemetry, bookings, disruptions (+ rescue plans), rescue decisions (+ execute), audit logs, dashboard, search and simulations (`backend/src/app.ts`). Keep `/health` and `/health/ready` outside the versioned prefix.
- OpenAPI (`backend/src/docs/openapi.ts`) documents the `/api/v1` surface (+ health); keep request/response schemas and error responses aligned with this document.
- `TruckSlot` is a computed read projection (`trucks.slots.ts`) and must never be persisted or used for capacity math; capacity is always derived from active `BookingAllocation` and `RescueAllocation` rows.
- Idempotency records are claimed with `INSERT ... ON CONFLICT DO NOTHING` + `SELECT ... FOR UPDATE`, store `statusCode` and `expiresAt`, reset expired locked records for the new request and replay stored `statusCode` responses for unexpired matches.
- Rescue decisions lock the disruption row first, use conditional `status` + `revision` transitions, then lock trucks in sorted ID order; conflict audits are written best-effort outside rolled-back transactions.
