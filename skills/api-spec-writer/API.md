# ColdChain Pro — API Specification (skills/api-spec-writer/API.md)

> Source of truth for the HTTP contract. Derived from `skills/prd-writer/PRD.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md`, and `backend/src/app.ts` / `backend/src/docs/openapi.ts`.
>
> Two surfaces are mounted: the canonical PRD v1 surface under `/api/v1` (section 16) and the legacy `/api` compatibility surface (sections 2–9). Shared handlers mean some additive fields appear on both; legacy emergency/rescue responses keep `version`/`emergencyId` and one-step approval through adapters.

## 1. Conventions

- Base paths: `/api/v1` is the canonical PRD v1 surface; `/api` remains a compatibility surface for existing clients and screens. Health is also available at root `/health`.
- Content type: `application/json`.
- Dates: ISO 8601 UTC strings.
- Temperature: degrees Celsius.
- IDs: UUID strings.
- Pallet quantities: positive integers.
- Validation: Zod at the HTTP boundary; reject unknown fields where practical.
- Authentication: none. Authentication and authorization are explicitly out of scope for this prototype.
- Versioning: additive `/api/v1` URL segment carries the PRD v1 contract (hubs, `Truck.version`, derived slots, telemetry, disruptions, `RescuePlan.revision`, two-step approve/execute and simulations). Existing `/api` routes stay mounted as a compatibility surface; a future breaking change would introduce a new versioned segment and update this document first.
- Interactive documentation: Swagger UI is served at `GET /api-docs` and the OpenAPI 3.0.3 JSON document at `GET /api-docs.json`. The spec mirrors this contract for every route on both surfaces.
- Caching/headers: every API response sends `Cache-Control: no-store`. Read-only GET responses under both `/api` and `/api/v1` are cached server-side in Redis (`X-Cache: HIT | MISS | BYPASS`, default TTL 60s) and invalidated on successful mutations; Redis never stores authoritative capacity/idempotency/rescue state.
- Envelopes: success is `{ data, meta? }`; errors are `{ error: { code, message, details } }` on both surfaces.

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

| Error code                        | HTTP | Meaning                                                                                                                                                           |
| --------------------------------- | ---: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`                |  400 | Invalid request shape or invalid values                                                                                                                           |
| `IDEMPOTENCY_KEY_REQUIRED`        |  400 | Missing `Idempotency-Key` header (create bookings, emergencies/disruptions, telemetry)                                                                            |
| `NOT_FOUND`                       |  404 | Resource not found                                                                                                                                                |
| `IDEMPOTENCY_KEY_REUSED`          |  409 | Same key, different request payload (recorded with `IDEMPOTENCY_CONFLICT` audit for the operation scope)                                                          |
| `INSUFFICIENT_CAPACITY`           |  409 | No complete allocation possible                                                                                                                                   |
| `CAPACITY_CHANGED_RETRY`          |  409 | Transient capacity/idempotency change; retry the request safely                                                                                                   |
| `SHIPMENT_ALREADY_BOOKED`         |  409 | Shipment already has an active booking                                                                                                                            |
| `BOOKING_NOT_EDITABLE`            |  409 | Only active bookings (`CONFIRMED`/`DISRUPTED`) can be edited, or cancellation is blocked by active rescue allocations (`RESERVED`/`DISPATCHED`)                   |
| `TRUCK_VERSION_CONFLICT`          |  409 | Stale `expectedVersion` on truck update (`details: { expectedVersion, currentVersion }`)                                                                          |
| `RESCUE_PLAN_ALREADY_PROCESSED`   |  409 | Plan is no longer pending/approved at the expected revision, stale `expectedRevision`/`expectedVersion`, or emergency/disruption status disallows plan generation |
| `RESCUE_CAPACITY_CHANGED`         |  409 | Capacity/eligibility/availability/temperature changed since planning                                                                                              |
| `TRUCK_NOT_ELIGIBLE`              |  422 | Truck violates a business rule (including incomplete rescue plans that cannot be approved/executed)                                                               |
| `NO_TEMPERATURE_COMPATIBLE_TRUCK` |  422 | No truck covers the shipment temperature range                                                                                                                    |
| `INTERNAL_ERROR`                  |  500 | Unexpected server failure                                                                                                                                         |
| `DATABASE_UNAVAILABLE`            |  503 | Database not ready or unavailable                                                                                                                                 |
| `NOT_IMPLEMENTED`                 |  501 | Scaffold-only response for routes not yet implemented; remove as each route is implemented                                                                        |

## 2. Health

Health endpoints are shared (`/health`, `/api/health`, `/health/ready`); there is no `/api/v1/health` mount.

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

### `GET /api/health`

Alias of `GET /health`.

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

## 3. Trucks

> Legacy compatibility note: `/api/trucks` uses the same handlers and DTO mapper as `/api/v1/trucks`, so responses include the additive `version`, `temperatureBounds`, `originHub` and `destinationHub` fields and `PATCH` accepts optional `expectedVersion`. The full v1 contract, including `GET /api/v1/trucks/:truckId/slots`, is in section 16.

### `GET /api/trucks`

Query parameters:

- `status`: optional `AVAILABLE | IN_TRANSIT | OUT_OF_SERVICE | MAINTENANCE`
- `search`: optional truck number / route search
- `page`: default 1
- `limit`: default 20, maximum 100

Response `200`:

```json
{
  "data": [
    {
      "id": "uuid",
      "truckNumber": "TRUCK-001",
      "status": "AVAILABLE",
      "totalCapacity": 10,
      "allocatedPallets": 7,
      "availablePallets": 3,
      "temperatureZones": [{ "minTemp": -25, "maxTemp": -15 }],
      "origin": "Dhaka",
      "destination": "Chattogram"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1 }
}
```

`allocatedPallets` and `availablePallets` must be derived from active allocations and active rescue reservations; they are never accepted from the client.

### `GET /api/trucks/:truckId`

Returns truck details with the current capacity breakdown. Invalid UUID -> `400 VALIDATION_ERROR`; unknown ID -> `404 NOT_FOUND`.

### `POST /api/trucks`

Request body:

```json
{
  "truckNumber": "TRUCK-006",
  "totalCapacity": 10,
  "status": "AVAILABLE",
  "origin": "Dhaka",
  "destination": "Chattogram",
  "latitude": 23.8103,
  "longitude": 90.4125,
  "temperatureZones": [{ "minTemp": -25, "maxTemp": -15 }]
}
```

Response `201` with the created truck. Validation: unique `truckNumber`, positive integer `totalCapacity`, valid temperatures with `minTemp <= maxTemp`, latitude in -90..90, longitude in -180..180, supported status enum. Writes an audit event.

### `PATCH /api/trucks/:truckId`

Allows approved editable fields such as status, route, location, capacity and temperature zones. Sending `null` for `origin`, `destination`, `latitude` or `longitude` clears those optional route/coordinate fields; omitted fields stay unchanged. Response `200` with updated truck.

Business rules:

- Capacity cannot be reduced below currently allocated pallets (`409`/`422` per documented business-rule choice; use `TRUCK_NOT_ELIGIBLE` for business-rule violations).
- A truck with active cargo cannot be changed to a status that makes the allocation disappear; status changes preserve allocation records.
- Writes an audit event.

### `DELETE /api/trucks/:truckId`

Deletes a truck and its dependent data with a full transactional cascade:
temperature zones, booking allocations, affected bookings and shipments left without bookings, rescue allocations/plans referencing the truck or removed allocations/shipments, and emergencies on the truck with their rescue plans. Unrelated data remains.

- Runs in one PostgreSQL transaction with sorted row locks.
- Audit logs are append-only and are never deleted; writes a `TRUCK_DELETED` audit event with removed counts.
- Response `200`: `{ "data": { "id": "uuid" } }`.
- Invalid UUID -> `400 VALIDATION_ERROR`; unknown ID -> `404 NOT_FOUND`.

## 4. Bookings

> Legacy compatibility note: `/api/bookings` uses the same handlers as `/api/v1/bookings` and accepts the additive `spoilageDeadline` alias. Responses include `deliveryBy` and `spoilageDeadline` (equal) plus resolved `originHub`/`destinationHub`, and cancel rejects with `409 BOOKING_NOT_EDITABLE` while linked rescue allocations are `RESERVED`/`DISPATCHED`. Full v1 contract: section 16.

### `POST /api/bookings`

Required header:

```http
Idempotency-Key: partner-system-unique-request-id
```

Missing header -> `400 IDEMPOTENCY_KEY_REQUIRED`.

Request body:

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
    "deliveryBy": "2026-12-26T12:00:00.000Z"
  }
}
```

Success response `201`:

```json
{
  "data": {
    "bookingId": "uuid",
    "shipmentId": "uuid",
    "status": "CONFIRMED",
    "allocations": [
      { "truckId": "uuid-a", "truckNumber": "TRUCK-001", "palletCount": 4 },
      { "truckId": "uuid-b", "truckNumber": "TRUCK-003", "palletCount": 2 }
    ],
    "totalAllocated": 6
  }
}
```

Idempotency behavior:

- Same key + same canonical request hash: replay the stored original status/body; do not create another booking.
- Same key + different request hash: `409 IDEMPOTENCY_KEY_REUSED`.
- Concurrent same-key requests: exactly one logical operation; the other waits/replays or receives a documented retryable conflict; never two bookings.
- Idempotency record, booking, allocations and stored response commit in one transaction.

Booking confirmation email (local MailHog side effect):

- After a newly created `CONFIRMED` booking commits, the backend sends a plain-text confirmation email through local MailHog SMTP to `BOOKING_CONFIRMATION_TO` from `MAIL_FROM`.
- Delivery is best-effort: SMTP failures are logged as warnings and never change the `201` response or retry the request; idempotent replays, conflicts, rolled-back requests, `PATCH`, cancel, delete and seed paths send no email.
- The response body and status contract are unchanged by email delivery.

Business errors:

- `409 INSUFFICIENT_CAPACITY` — no complete allocation possible.
- `409 SHIPMENT_ALREADY_BOOKED` — shipment already has an active booking.
- `422 NO_TEMPERATURE_COMPATIBLE_TRUCK` — no truck covers the required temperature range.
- `409 CAPACITY_CHANGED_RETRY` — retryable conflict on a transient capacity change.
- `400 IDEMPOTENCY_KEY_REQUIRED` — missing key.

Allocation must be all-or-nothing; a partial booking is never returned as success.

### `GET /api/bookings`

Optional filters:

- `status`
- `shipmentReference`

Query parameters: `page` (default 1), `limit` (default 20, max 100).

### `GET /api/bookings/:bookingId`

Returns shipment details and all truck allocations. Invalid/unknown ID -> `400`/`404`.

### `PATCH /api/bookings/:bookingId`

Edits an active booking and deterministically reallocates pallets in one locked transaction.

Request body: same `{ "shipment": { ... } }` shape as `POST /api/bookings` (no `Idempotency-Key` required).

Behavior:

- Only bookings in `CONFIRMED` or `DISRUPTED` status are editable; otherwise `409 BOOKING_NOT_EDITABLE`.
- Lock the booking row, then all truck rows in sorted order; remove the booking's existing allocations inside the transaction and recompute capacity from active allocations/rescue reservations.
- Reallocate using the same deterministic eligibility (AVAILABLE + temperature-compatible) and ordering rules as booking creation.
- On insufficient capacity the transaction rolls back and the original booking, shipment fields and allocations remain unchanged (`409 INSUFFICIENT_CAPACITY`).
- Reference conflicts -> `409 SHIPMENT_ALREADY_BOOKED`; temperature incompatibility -> `422 NO_TEMPERATURE_COMPATIBLE_TRUCK`.
- Updates shipment fields, creates fresh ACTIVE allocations and writes `BOOKING_UPDATED` audit metadata (changed fields, previous/new allocations).
- Response `200` with the full booking record (same shape as `GET /api/bookings/:bookingId`).

### `POST /api/bookings/:bookingId/cancel`

Cancels a booking and releases active allocations in one transaction. Must be idempotent or return a clear already-cancelled result. Writes audit event.

## 5. Emergencies

> Legacy compatibility note: `POST /api/emergencies` accepts the expanded types `COOLING_FAILURE | TEMPERATURE_BREACH | BREAKDOWN | DELAY`; status policy is `COOLING_FAILURE`/`BREAKDOWN -> OUT_OF_SERVICE`, `TEMPERATURE_BREACH -> MAINTENANCE`, `DELAY -> unchanged`. Legacy detail responses keep `version` in `rescuePlans` summaries. The v1 equivalent is `/api/v1/disruptions` (section 16.6), which returns `revision` and `disruptionId` and shares the same service and `EMERGENCY` idempotency scope.

### `POST /api/emergencies`

Headers:

- `Idempotency-Key` (required; trimmed, 1–200 characters). Durable records are scoped to `EMERGENCY`, so booking keys cannot collide. Missing -> `400 IDEMPOTENCY_KEY_REQUIRED`.

Request body:

```json
{
  "truckId": "uuid",
  "type": "COOLING_FAILURE",
  "severity": "CRITICAL",
  "description": "Cooling unit stopped responding.",
  "observedTemp": -5
}
```

Response `201`:

```json
{
  "data": {
    "id": "uuid",
    "truckId": "uuid",
    "type": "COOLING_FAILURE",
    "severity": "CRITICAL",
    "status": "DETECTED",
    "affectedShipments": [
      {
        "shipmentId": "uuid",
        "shipmentReference": "SHIP-1001",
        "affectedPallets": 4,
        "requiredMinTemp": -22,
        "requiredMaxTemp": -18
      }
    ]
  }
}
```

Creation atomically persists the emergency, applies the truck status policy (`COOLING_FAILURE`/`BREAKDOWN` -> `OUT_OF_SERVICE`; `TEMPERATURE_BREACH` -> `MAINTENANCE`; `DELAY` leaves status unchanged), finds affected active cargo and writes audit events. A truck with an unresolved cooling failure/breakdown is never eligible as a rescue candidate. Same `Idempotency-Key` + same canonical payload replays the stored `201` response without creating another emergency, status change or audit entry; same key + different payload returns `409 IDEMPOTENCY_KEY_REUSED` and records an `IDEMPOTENCY_CONFLICT` audit with `scope: "EMERGENCY"`. Concurrent same-key requests serialize on the unique `(scope, key)` record and create at most one emergency. Idempotency records expire after 24 hours and an expired locked record is reset for the new request.

### `GET /api/emergencies`

Filters: `status`, `severity`, `type`, `page`, `limit` (bounded).

### `GET /api/emergencies/:emergencyId`

Returns emergency, affected cargo and associated rescue plans.

### `PATCH /api/emergencies/:emergencyId`

Updates editable report fields on an existing emergency.

Request body (at least one field):

```json
{
  "severity": "HIGH",
  "description": "Cooling unit stopped responding; temperature rising.",
  "observedTemp": -4.5
}
```

- Editable fields: `severity`, `description`, `observedTemp` (`null` clears the reading).
- Reject unknown fields; `truckId`, `type` and `status` stay fixed after reporting.
- Locks the emergency row, writes an `EMERGENCY_UPDATED` audit event with `changedFields`/`from`/`to`, and returns `200` with the updated emergency detail (affected cargo and rescue plans included).
- Unknown ID -> `404 NOT_FOUND`; empty or invalid body -> `400 VALIDATION_ERROR`.

### `DELETE /api/emergencies/:emergencyId`

Deletes the emergency and all its rescue plans/rescue allocations in one locked transaction. Audit logs are preserved and `EMERGENCY_DELETED` is recorded.

- Response `200`: `{ "data": { "id": "uuid" } }`.
- Invalid UUID -> `400 VALIDATION_ERROR`; unknown ID -> `404 NOT_FOUND`.

## 6. Rescue Planning

> Legacy compatibility note: `/api` plan generation/list/detail responses are adapted back to `version` and (for detail) `emergencyId`; v1 responses use `revision` and `disruptionId` (section 16.7).

### `POST /api/emergencies/:emergencyId/plan`

Request body (optional):

```json
{
  "strategy": "BALANCED"
}
```

The strategy may be omitted and defaults to `BALANCED`. Do not accept arbitrary weights from an untrusted caller.

Response `201`:

```json
{
  "data": {
    "rescuePlanId": "uuid",
    "version": 1,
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
        "reasons": ["Temperature range is compatible.", "Four pallet slots are available."]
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
      "summary": "All 4 affected pallets can be covered by 1 eligible truck; top candidate TRUCK-003 proposes 4 pallets at score 91.5. Deterministic eligibility and capacity checks remain authoritative; dispatcher approval is required.",
      "recommendation": "READY_FOR_REVIEW",
      "riskFlags": ["Emergency severity is CRITICAL; prioritize dispatcher review."],
      "candidateNotes": [
        {
          "truckId": "uuid",
          "truckNumber": "TRUCK-003",
          "note": "4 pallets proposed at score 91.5 (distance 95, ETA 90, capacity fit 85, route 100)."
        }
      ]
    }
  }
}
```

Response rules:

- Ineligible candidates are listed separately and cannot be selected.
- Eligible candidates are scored only after hard eligibility filters pass.
- The response states whether the full affected cargo can be rescued (`complete`); a partial recommendation is marked incomplete and must not be presented or approved as a complete rescue. Missing-data and fallback notices are exposed in `limitations`.
- Planner version is `heuristic-v1`. The prototype fixes the guardrail weights in one module: distance 40, eta 30, capacity fit 20, route compatibility 10. Missing location/ETA uses the documented neutral policy and exposes the limitation.
- `assistant` is a local, offline, rule-based AI-assisted triage summary (`local-heuristic` / `local-triage-v1`; legacy plans may return `null`). Its `recommendation` is `READY_FOR_REVIEW`, `INCOMPLETE_RESCUE` or `NO_AFFECTED_CARGO`; it includes `summary`, `riskFlags` and `candidateNotes`. It is advisory only and cannot override deterministic eligibility, capacity, scoring, ordering, proposed pallets or completeness, and requires no paid API key or external model.
- Plan generation is advisory only and does not reserve capacity or dispatch.
- Plan generation is only allowed while the emergency status is `DETECTED`, `PLANNING`, `PENDING_APPROVAL` or `REJECTED`. Generating after the emergency moved to `APPROVED`, `DISPATCHED`, `COMPLETED`, `CANCELLED` or `FAILED` returns `409 RESCUE_PLAN_ALREADY_PROCESSED` and leaves the emergency and existing plans unchanged.
- On success the emergency moves to `PENDING_APPROVAL` only when it was not already there.

### `GET /api/emergencies/:emergencyId/plans`

Returns plan history for the emergency.

### `GET /api/rescue-plans/:rescuePlanId`

Returns plan details, candidates, explanations, local triage `assistant` summary and status.

### `DELETE /api/rescue-plans/:rescuePlanId`

Deletes a rescue plan and its rescue allocations via FK cascade. Locks the emergency row, preserves audit history and records `RESCUE_PLAN_DELETED`.

- Response `200`: `{ "data": { "id": "uuid" } }`.
- Invalid UUID -> `400 VALIDATION_ERROR`; unknown ID -> `404 NOT_FOUND`.

## 7. Dispatcher Decisions

> Legacy compatibility note: legacy `/api/rescue-plans/:rescuePlanId/approve` remains one-step `PENDING_APPROVAL -> DISPATCHED` with `expectedVersion` and a best-effort dispatch email after commit. The v1 two-step approve/execute lifecycle (`expectedRevision`) is in section 16.8.

### `POST /api/rescue-plans/:rescuePlanId/approve`

Request body:

```json
{
  "expectedVersion": 1,
  "dispatcher": "dispatcher-1"
}
```

Response `200`:

```json
{
  "data": {
    "rescuePlanId": "uuid",
    "status": "DISPATCHED",
    "approvedBy": "dispatcher-1",
    "allocations": [
      {
        "truckId": "uuid",
        "truckNumber": "TRUCK-003",
        "shipmentId": "uuid",
        "palletCount": 4
      }
    ]
  }
}
```

Rules:

- Plan must be pending and `version` must match `expectedVersion`.
- Candidate truck status, temperature and capacity are revalidated inside the transaction.
- Plan transition, destination reservations and source allocation transfer/release occur in one transaction without double-counting pallets.
- Another decision won or stale version: `409 RESCUE_PLAN_ALREADY_PROCESSED`.
- Capacity no longer available: `409 RESCUE_CAPACITY_CHANGED`.
- Approval retry must not create a duplicate dispatch.

### `POST /api/rescue-plans/:rescuePlanId/reject`

Request body:

```json
{
  "expectedVersion": 1,
  "dispatcher": "dispatcher-2",
  "reason": "Alternative transport arranged."
}
```

Response `200` with status `REJECTED`. Only pending plans can be rejected; records dispatcher label, reason, timestamp and audit event. Rejected plans cannot be approved later.

## 8. Audit Logs

> Legacy compatibility note: `GET /api/v1/audit-logs` (section 16.9) is an alias mounting the same handler and response shape as `GET /api/audit-logs`.

### `GET /api/audit-logs`

Query parameters: `entityType`, `entityId`, `action`, `from`, `to`, `page`, `limit`.

Response `200`:

```json
{
  "data": [
    {
      "id": "uuid",
      "actor": "system",
      "action": "BOOKING_CREATED",
      "entityType": "BOOKING",
      "entityId": "uuid",
      "metadata": { "allocationCount": 2 },
      "createdAt": "2026-12-17T10:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1 }
}
```

Audit entries are append-only through application code and must not contain secrets or unnecessary personal data.

## 9. Dashboard Overview

### `GET /api/dashboard/overview`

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

#### `GET /api/search?q=<term>`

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

## 10. Pagination, Filtering and Sorting

- `page`: integer >= 1, default 1.
- `limit`: integer 1..100, default 20; values above 100 are rejected or clamped consistently.
- Pagination responses include `meta: { page, limit, total }`.
- Resource filters: trucks (`status`, `search`), bookings (`status`, `shipmentReference`), emergencies (`status`, `severity`, `type`), audit logs (`entityType`, `entityId`, `action`, `from`, `to`).
- Sorting is deterministic where exposed: trucks sorted by stable truck ID, rescue candidates by score with documented deterministic tie-breaks.

## 11. Validation Rules

- IDs must be valid UUIDs.
- Pallet counts must be positive integers.
- Temperature values must be finite numbers with `min <= max`.
- `truckNumber`, shipment reference and idempotency key must be non-empty and length-limited (`Idempotency-Key` maximum 200 characters). `Idempotency-Key` is required for `POST /api/bookings` and `POST /api/v1/bookings` (`scope: BOOKING`), `POST /api/emergencies` and `POST /api/v1/disruptions` (`scope: EMERGENCY`), and `POST /api/v1/trucks/:truckId/telemetry` (`scope: TELEMETRY`); scopes are independent and records expire 24 hours after creation/completion.
- `Shipment` input accepts `deliveryBy` or the v1 alias `spoilageDeadline` (ISO 8601 date-time), never both (`400 VALIDATION_ERROR`). Validation normalizes `spoilageDeadline` to `deliveryBy` before canonical hashing, so both aliases replay the same key; responses include both fields with equal values.
- Truck `PATCH` accepts optional positive-integer `expectedVersion`; stale values return `409 TRUCK_VERSION_CONFLICT` with `{ expectedVersion, currentVersion }` details. `expectedVersion` alone does not satisfy the at-least-one-field update rule.
- Telemetry body is strict `{ observedTemp: finite number, recordedAt?: ISO 8601 date-time, source?: trimmed 1–100 chars }`; `recordedAt` defaults to server time and `source` defaults to `manual`.
- Simulation payloads are strict: `attempts` integer 2–20 (default 8), `palletCount` integer 1–20 (default 1), optional flash-surge `capacity` integer 1–100 and strictly smaller than `attempts * palletCount`.
- All `/api` and `/api/v1` responses send `Cache-Control: no-store`. Read-only GET responses on both surfaces are cached server-side in Redis (default TTL 60s, versioned keys invalidated on successful mutations, `X-Cache: HIT|MISS|BYPASS`); Redis outage degrades to cache bypass. Redis never caches authoritative capacity/idempotency/rescue state and no message queue is used.
- Pagination must be bounded.
- Enum fields must use supported values (`EmergencyType` includes `BREAKDOWN` and `DELAY`; `IdempotencyScope` includes `TELEMETRY`).
- Reject unknown fields where practical to catch client mistakes.
- Normalize strings before computing idempotency request hashes.
- Never trust client-supplied capacity, totals, scores, eligibility, allocations, slot maps or idempotency responses.

## 12. Rate Limiting, Webhooks, File Transfer, External APIs

- **Rate limiting:** none implemented in the prototype (no auth/infra scope). If added later, document limits and `429` behavior here.
- **Webhooks:** none. Partner systems call `POST /api/bookings` directly; retries are handled by durable idempotency.
- **File upload/download:** none.
- **External API integrations:** none. See `skills/integrations-writer/INTEGRATIONS.md`.

## 13. Security Considerations

- No authentication by assignment scope; the API is not internet-hardened.
- Validate every input at the HTTP boundary with Zod; reject malformed/unknown input.
- Keep payload size limited, enable helmet security headers, explicit CORS allowlist, disable `x-powered-by`.
- Enforce capacity, temperature, idempotency, eligibility and state invariants server-side inside PostgreSQL transactions with sorted row locks.
- Do not expose stack traces, SQL, secrets or raw database errors; use one error middleware.
- Audit entries are append-only and contain no secrets or unnecessary personal data.
- Never log credentials or full sensitive payloads.

## 14. Example Request/Response Flow (Booking)

```http
POST /api/bookings
Content-Type: application/json
Idempotency-Key: partner-0001

{"shipment":{"reference":"SHIP-1001","palletCount":6,"requiredMinTemp":-22,"requiredMaxTemp":-18,"origin":"Dhaka","destination":"Chattogram","urgency":"HIGH","deliveryBy":"2026-12-26T12:00:00.000Z"}}
```

Same key + same payload -> original `201` body again, no new booking. Same key + different payload -> `409` `{"error":{"code":"IDEMPOTENCY_KEY_REUSED","message":"...","details":[]}}`.

## 15. Implementation Notes

- Keep controllers thin; business invariants live in services and transactions.
- Use one common error middleware; no raw database errors.
- Log request IDs and operation IDs (see logging conventions).
- Match frontend service types to these response contracts (`frontend/src/services/<domain>/`); the frontend services target `/api/v1` for trucks, bookings, disruptions, rescue, audit, simulations and telemetry, while global search (`GET /api/search`) and dashboard overview (`GET /api/dashboard/overview`) remain legacy `/api` routes.
- Recompute all critical values server-side during booking, telemetry, slots and approval/execute.
- Mount legacy `/api` routers unchanged; mount `/api/v1` with trucks (+ slots), telemetry, bookings, disruptions (+ rescue plans), rescue decisions (+ execute), audit alias and simulations (`backend/src/app.ts`). Shared handlers avoid duplicating logic; adapters in `emergencies.adapters.ts` and `rescue.adapters.ts` map v1 `revision`/`disruptionId` back to legacy `version`/`emergencyId`.
- OpenAPI (`backend/src/docs/openapi.ts`) documents both surfaces; keep request/response schemas and error responses aligned with this section.
- `TruckSlot` is a computed read projection (`trucks.slots.ts`) and must never be persisted or used for capacity math; capacity is always derived from active `BookingAllocation` and `RescueAllocation` rows.
- Idempotency records are claimed with `INSERT ... ON CONFLICT DO NOTHING` + `SELECT ... FOR UPDATE`, store `statusCode` and `expiresAt`, reset expired locked records for the new request and replay stored `statusCode` responses for unexpired matches.
- v1 rescue decisions lock the emergency/disruption row first, use conditional `status` + `revision` transitions, then lock trucks in sorted ID order; conflict audits are written best-effort outside rolled-back transactions.

## 16. PRD v1 API (`/api/v1`)

The additive v1 surface is mounted under `/api/v1` with the same envelopes (`{ data, meta? }` / `{ error: { code, message, details } }`), strict Zod validation, server-side recomputation, `Cache-Control: no-store`, Redis GET caching and error-code catalogue as `/api`. Legacy routes remain available (sections 2–9). All v1 endpoints are also documented in OpenAPI (`GET /api-docs`).

### 16.1 Trucks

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

### 16.2 Truck slots (derived projection)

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

### 16.3 Telemetry ingestion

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

### 16.4 Bookings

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
- Response `201` (same creation DTO as legacy): `{ bookingId, shipmentId, status: "CONFIRMED", allocations: [{ truckId, truckNumber, palletCount }], totalAllocated }`.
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

### 16.5 Disruptions

#### `GET /api/v1/disruptions`

Query parameters: `status`, `severity`, `type` (`COOLING_FAILURE | TEMPERATURE_BREACH | BREAKDOWN | DELAY`), `page` (default 1), `limit` (default 20, max 100). Response `200` with `data: DisruptionRecord[]` and `meta`.

#### `POST /api/v1/disruptions`

Required header `Idempotency-Key` (`scope: EMERGENCY`, shared with legacy `/api/emergencies`). Body: `{ truckId (uuid), type, severity, description (trimmed 1–1000), observedTemp? (finite number) }` — strict Zod.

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

V1 summaries expose `revision` and `disruptionId` (no `version`/`emergencyId`). Unknown ID `404 NOT_FOUND`.

#### `PATCH /api/v1/disruptions/:disruptionId`

Editable report fields only: at least one of `severity`, `description`, `observedTemp` (`null` clears); strict Zod rejects unknown fields. Locks the row, writes `EMERGENCY_UPDATED` (`changedFields`, `from`, `to`) and returns `200` `DisruptionDetail`. Empty/invalid body `400 VALIDATION_ERROR`; unknown ID `404 NOT_FOUND`.

#### `DELETE /api/v1/disruptions/:disruptionId`

Deletes the disruption with its rescue plans/allocations in one locked transaction, preserves audit logs and writes `EMERGENCY_DELETED`. Rejects with `409 RESCUE_PLAN_ALREADY_PROCESSED` while any rescue plan is `APPROVED`/`DISPATCHED` or any rescue allocation is `RESERVED`/`DISPATCHED`. Response `200`: `{ "data": { "id": "uuid" } }`.

### 16.6 Rescue planning (v1)

#### `POST /api/v1/disruptions/:disruptionId/rescue-plans/generate`

Optional body `{ "strategy": "BALANCED" }` (default `BALANCED`; unknown fields rejected). Runs the same deterministic two-stage planner and local `local-heuristic` / `local-triage-v1` assistant as legacy `/api/emergencies/:emergencyId/plan`. Response `201`:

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

### 16.7 Rescue decisions (v1 two-step)

All v1 decision calls use `expectedRevision` (positive int) and `dispatcher` (trimmed 1–100 chars); reject also requires `reason` (trimmed 1–500 chars). Conflicts are audited with best-effort `RESCUE_PLAN_CONFLICT` events outside the rolled-back transaction.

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

### 16.8 Audit logs (v1 alias)

#### `GET /api/v1/audit-logs`

Same query parameters (`entityType`, `entityId`, `action`, `from`, `to`, `page`, `limit`) and response envelope (`data: AuditLogEntry[]`, `meta`) as `GET /api/audit-logs` (section 8). `entityId` accepts a UUID or a bounded non-UUID key (1–200 chars, e.g. idempotency-conflict/rollback audit keys). New v1 audit actions include `TRUCK_TELEMETRY_RECORDED`, `RESCUE_ALLOCATION_RESERVED`, `BOOKING_ROLLED_BACK`, `RESCUE_PLAN_CONFLICT`, `SIMULATION_FLASH_SURGE_COMPLETED` and `SIMULATION_RETRY_STORM_COMPLETED` alongside existing actions.

### 16.9 Simulations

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

### 16.10 v1 ↔ legacy compatibility mapping

| Concept / field               | v1 `/api/v1`                                                           | Legacy `/api` compatibility                                                                  |
| ----------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Truck                         | `/api/v1/trucks` DTO with `version`, hubs, `temperatureBounds`         | Same handlers/DTO fields; `PATCH` also accepts `expectedVersion`                             |
| Truck slots                   | `GET /api/v1/trucks/:truckId/slots` derived projection                 | Not mounted on `/api`                                                                        |
| Telemetry                     | `POST /api/v1/trucks/:truckId/telemetry` (`TELEMETRY` scope)           | Not mounted on `/api`                                                                        |
| Bookings / `spoilageDeadline` | `/api/v1/bookings` accepts alias, returns both deadline fields         | Same handlers/fields; alias also accepted                                                    |
| DisruptionEvent / Emergency   | `/api/v1/disruptions` uses `disruptionId`, `revision`                  | `/api/emergencies` keeps emergency naming; detail plan summaries expose `version`            |
| Rescue plan generation/detail | Returns `disruptionId` + `revision`                                    | Returns `emergencyId` (detail) + `version`                                                   |
| Rescue decision               | Two-step `approve` (`APPROVED`, `RESERVED`, no email) + `execute`      | One-step `approve` (`PENDING_APPROVAL -> DISPATCHED`, email after commit), `expectedVersion` |
| Rescue reject                 | `expectedRevision` + `dispatcher` + `reason`                           | `expectedVersion` + `dispatcher` + `reason`                                                  |
| Audit logs                    | `GET /api/v1/audit-logs`                                               | `GET /api/audit-logs` (same handler/shape)                                                   |
| Simulations                   | `POST /api/v1/simulations/flash-surge`, `/retry-storm`                 | Not mounted on `/api`                                                                        |
| Idempotency scope             | `BOOKING`, `EMERGENCY`, `TELEMETRY`; 24h `expiresAt`                   | Same durable records/scopes and missing-key/conflict error behavior                          |
| Health / dashboard / search   | Health shared (`/health`, `/api/health`); dashboard/search stay `/api` | `/api/dashboard/overview`, `/api/search` remain canonical                                    |

---

## Reference: API Specification

> Archival migrated requirement content so this skill stays self-contained. The primary sections above are authoritative if they differ.

### API Specification

#### 1. API Conventions

- Base path: `/api`
- Content type: `application/json`
- Dates: ISO 8601 UTC strings.
- Temperature: Celsius.
- IDs: UUID strings.
- Pallet quantities: positive integers.
- Validation: Zod at the HTTP boundary.
- No authentication is implemented for this assignment.

##### Standard success response

```json
{
  "data": {},
  "meta": {}
}
```

##### Standard error response

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid.",
    "details": []
  }
}
```

Do not expose stack traces, SQL, secrets, or raw database errors to clients.

##### Common status codes

| Code | Meaning                                     |
| ---- | ------------------------------------------- |
| 200  | Successful read or action                   |
| 201  | Resource created                            |
| 400  | Invalid request                             |
| 404  | Resource not found                          |
| 409  | Capacity, idempotency, or state conflict    |
| 422  | Valid request that violates a business rule |
| 500  | Unexpected server error                     |
| 503  | Dependency unavailable                      |

#### 2. Health

##### `GET /health`

Returns process health.

Response:

```json
{
  "data": {
    "status": "ok",
    "service": "rajtech-api"
  }
}
```

##### `GET /api/health`

Optional API-prefixed alias. A database readiness endpoint may additionally check PostgreSQL connectivity.

#### 3. Trucks

##### `GET /api/trucks`

Query parameters:

- `status`: optional `AVAILABLE | IN_TRANSIT | OUT_OF_SERVICE | MAINTENANCE`
- `search`: optional truck number / route search
- `page`: default 1
- `limit`: default 20, maximum 100

Response:

```json
{
  "data": [
    {
      "id": "uuid",
      "truckNumber": "TRUCK-001",
      "status": "AVAILABLE",
      "totalCapacity": 10,
      "allocatedPallets": 7,
      "availablePallets": 3,
      "temperatureZones": [{ "minTemp": -25, "maxTemp": -15 }],
      "origin": "Dhaka",
      "destination": "Chattogram"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1 }
}
```

##### `GET /api/trucks/:truckId`

Returns truck details and current capacity breakdown.

##### `POST /api/trucks`

Request:

```json
{
  "truckNumber": "TRUCK-006",
  "totalCapacity": 10,
  "status": "AVAILABLE",
  "origin": "Dhaka",
  "destination": "Chattogram",
  "latitude": 23.8103,
  "longitude": 90.4125,
  "temperatureZones": [{ "minTemp": -25, "maxTemp": -15 }]
}
```

Response: `201` with created truck.

##### `PATCH /api/trucks/:truckId`

Allows approved editable fields such as status, route, location, capacity, and temperature zones. Sending `null` for `origin`, `destination`, `latitude` or `longitude` clears those optional route/coordinate fields; omitted fields stay unchanged.

Business rule: capacity cannot be reduced below currently allocated capacity. A truck with active cargo cannot be changed to a status that makes the cargo allocation disappear; status changes must preserve allocation records.

#### 4. Bookings

##### `POST /api/bookings`

Required header:

```http
Idempotency-Key: partner-system-unique-request-id
```

Request:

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
    "deliveryBy": "2026-12-26T12:00:00.000Z"
  }
}
```

Success response: `201`

```json
{
  "data": {
    "bookingId": "uuid",
    "shipmentId": "uuid",
    "status": "CONFIRMED",
    "allocations": [
      { "truckId": "uuid-a", "truckNumber": "TRUCK-001", "palletCount": 4 },
      { "truckId": "uuid-b", "truckNumber": "TRUCK-003", "palletCount": 2 }
    ],
    "totalAllocated": 6
  }
}
```

Idempotency behavior:

- Same key + same request hash: return stored original status/body. Do not create a new booking.
- Same key + different request hash: `409 IDEMPOTENCY_KEY_REUSED`.
- Concurrent same-key requests: one logical operation. The other waits/replays or receives a documented retryable conflict; it must never create a second booking.
- Insufficient compatible capacity: `409 INSUFFICIENT_CAPACITY` or `422` according to the documented API policy. Use one choice consistently.

Other business errors:

- `409 SHIPMENT_ALREADY_BOOKED`
- `422 NO_TEMPERATURE_COMPATIBLE_TRUCK`
- `409 CAPACITY_CHANGED_RETRY`
- `400 IDEMPOTENCY_KEY_REQUIRED`

##### `GET /api/bookings`

Optional filters:

- `status`
- `shipmentReference`
- `page`
- `limit`

##### `GET /api/bookings/:bookingId`

Returns shipment details and all truck allocations.

##### `POST /api/bookings/:bookingId/cancel`

Cancels a booking and releases active allocations in one transaction. Cancellation must be idempotent or return a clear already-cancelled result.

#### 5. Emergencies

##### `POST /api/emergencies`

Request:

```json
{
  "truckId": "uuid",
  "type": "COOLING_FAILURE",
  "severity": "CRITICAL",
  "description": "Cooling unit stopped responding.",
  "observedTemp": -5
}
```

Response: `201`

```json
{
  "data": {
    "id": "uuid",
    "truckId": "uuid",
    "type": "COOLING_FAILURE",
    "severity": "CRITICAL",
    "status": "DETECTED",
    "affectedShipments": [
      {
        "shipmentId": "uuid",
        "shipmentReference": "SHIP-1001",
        "affectedPallets": 4,
        "requiredMinTemp": -22,
        "requiredMaxTemp": -18
      }
    ]
  }
}
```

Creation must atomically persist the emergency, update truck status according to the emergency policy, and write audit events.

##### `GET /api/emergencies`

Filters:

- `status`
- `severity`
- `type`
- `page`
- `limit`

##### `GET /api/emergencies/:emergencyId`

Returns emergency, affected cargo, and associated rescue plans.

##### `PATCH /api/emergencies/:emergencyId`

Updates editable report fields (`severity`, `description`, `observedTemp`) with audit logging. Truck, type and status stay fixed.

#### 6. Rescue Planning

##### `POST /api/emergencies/:emergencyId/plan`

Request:

```json
{
  "strategy": "BALANCED"
}
```

The strategy may be omitted and default to `BALANCED`. Do not accept arbitrary weights from an untrusted caller in the prototype.

Response: `201`

```json
{
  "data": {
    "rescuePlanId": "uuid",
    "status": "PENDING_APPROVAL",
    "plannerVersion": "heuristic-v1",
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
        "reasons": ["Temperature range is compatible.", "Four pallet slots are available."]
      }
    ],
    "rejectedCandidates": [
      {
        "truckId": "uuid",
        "truckNumber": "TRUCK-004",
        "reasons": ["Temperature range is incompatible."]
      }
    ]
  }
}
```

The response must distinguish:

- Ineligible candidates, which cannot be selected.
- Eligible candidates, which may be scored.
- Whether the full affected cargo quantity can be rescued. A partial recommendation must not be presented as a complete rescue.

Generation is only allowed while the emergency status is `DETECTED`, `PLANNING`, `PENDING_APPROVAL` or `REJECTED`. Any other status (`APPROVED`, `DISPATCHED`, `COMPLETED`, `CANCELLED`, `FAILED`) returns `409 RESCUE_PLAN_ALREADY_PROCESSED` without creating a plan. On success the emergency moves to `PENDING_APPROVAL` only when it was not already there.

##### `GET /api/emergencies/:emergencyId/plans`

Returns plan history.

##### `GET /api/rescue-plans/:rescuePlanId`

Returns plan details, candidates, explanations, and status.

#### 7. Dispatcher Decisions

##### `POST /api/rescue-plans/:rescuePlanId/approve`

Request:

```json
{
  "expectedVersion": 1,
  "dispatcher": "dispatcher-1"
}
```

Response: `200`

```json
{
  "data": {
    "rescuePlanId": "uuid",
    "status": "DISPATCHED",
    "approvedBy": "dispatcher-1",
    "allocations": [
      {
        "truckId": "uuid",
        "truckNumber": "TRUCK-003",
        "shipmentId": "uuid",
        "palletCount": 4
      }
    ]
  }
}
```

Rules:

- Plan must be pending.
- Version must match.
- Candidate truck status, temperature, and capacity must be revalidated.
- Plan transition and all transfer/allocation changes must be in one transaction.
- If another decision wins the race, return `409 RESCUE_PLAN_ALREADY_PROCESSED`.
- If capacity is no longer available, return `409 RESCUE_CAPACITY_CHANGED`.
- Approval must not create a duplicate dispatch on retry.

Rescue dispatch email (local MailHog side effect):

- After a complete plan transitions to `DISPATCHED` and the transaction commits, the backend sends a plain-text dispatch email through local MailHog SMTP to `RESCUE_DISPATCH_TO` from `MAIL_FROM`.
- Delivery is best-effort: SMTP failures are logged as warnings and never change the `200` response, fail the approval or retry the request; rejected, incomplete, failed, concurrent-losing and duplicate requests send no email.
- The response body and status contract are unchanged by email delivery.

##### `POST /api/rescue-plans/:rescuePlanId/reject`

Request:

```json
{
  "expectedVersion": 1,
  "dispatcher": "dispatcher-2",
  "reason": "Alternative transport arranged."
}
```

Response: `200` with status `REJECTED`.

Only pending plans can be rejected.

#### 8. Audit Logs

##### `GET /api/audit-logs`

Query parameters:

- `entityType`
- `entityId`
- `action`
- `from`
- `to`
- `page`
- `limit`

Response:

```json
{
  "data": [
    {
      "id": "uuid",
      "actor": "system",
      "action": "BOOKING_CREATED",
      "entityType": "BOOKING",
      "entityId": "uuid",
      "metadata": { "allocationCount": 2 },
      "createdAt": "2026-12-17T10:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1 }
}
```

#### 9. Dashboard

##### `GET /api/dashboard/overview`

Response:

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

All values must be derived from database state, not hardcoded.

#### 10. Validation Rules

- IDs must be valid UUIDs.
- Pallet counts must be positive integers.
- Temperature values must be finite and `min <= max`.
- `truckNumber`, shipment reference, and idempotency key must be non-empty and length-limited.
- Pagination must be bounded.
- Enum fields must use supported values.
- Reject unknown fields where practical to catch client mistakes.
- Normalize strings before computing idempotency request hashes.

#### 11. Error Code Catalogue

| Error code                      | HTTP | Meaning                                                                                 |
| ------------------------------- | ---: | --------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`              |  400 | Invalid request shape                                                                   |
| `IDEMPOTENCY_KEY_REQUIRED`      |  400 | Missing idempotency header                                                              |
| `NOT_FOUND`                     |  404 | Resource not found                                                                      |
| `IDEMPOTENCY_KEY_REUSED`        |  409 | Same key, different request                                                             |
| `INSUFFICIENT_CAPACITY`         |  409 | No complete allocation possible                                                         |
| `SHIPMENT_ALREADY_BOOKED`       |  409 | Shipment already has active booking                                                     |
| `BOOKING_NOT_EDITABLE`          |  409 | Only active bookings can be edited                                                      |
| `RESCUE_PLAN_ALREADY_PROCESSED` |  409 | Plan no longer pending, version mismatch, or emergency status disallows plan generation |
| `RESCUE_CAPACITY_CHANGED`       |  409 | Capacity changed since planning                                                         |
| `TRUCK_NOT_ELIGIBLE`            |  422 | Truck violates a business rule                                                          |
| `INTERNAL_ERROR`                |  500 | Unexpected server failure                                                               |
| `DATABASE_UNAVAILABLE`          |  503 | Database not ready / unavailable                                                        |

#### 12. API Implementation Notes

- Keep controllers thin.
- Put all business invariants in services.
- Use repositories for reusable database access, but do not build excessive abstraction.
- Use a single error middleware.
- Log request IDs and operation IDs.
- Never trust client-supplied capacity, score, eligibility, or allocation totals.
- Recompute all critical values on the server during approval and booking.
