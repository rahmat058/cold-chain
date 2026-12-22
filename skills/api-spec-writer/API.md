# ColdChain Pro — API Specification (skills/api-spec-writer/API.md)

> Source of truth for the HTTP contract. Derived from `skills/prd-writer/PRD.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md`, and `backend/src/app.ts`.

## 1. Conventions

- Base path: `/api` (health is also available at root `/health`).
- Content type: `application/json`.
- Dates: ISO 8601 UTC strings.
- Temperature: degrees Celsius.
- IDs: UUID strings.
- Pallet quantities: positive integers.
- Validation: Zod at the HTTP boundary; reject unknown fields where practical.
- Authentication: none. Authentication and authorization are explicitly out of scope for this prototype.
- Versioning: the prototype has no versioned URL segment; the contract below is the initial version. A future breaking change would introduce a versioned base path and update this document first.
- Interactive documentation: Swagger UI is served at `GET /api-docs` and the OpenAPI 3.0.3 JSON document at `GET /api-docs.json`. The spec mirrors this contract for every route below.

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

| Error code                        | HTTP | Meaning                                                                                    |
| --------------------------------- | ---: | ------------------------------------------------------------------------------------------ |
| `VALIDATION_ERROR`                |  400 | Invalid request shape or invalid values                                                    |
| `IDEMPOTENCY_KEY_REQUIRED`        |  400 | Missing `Idempotency-Key` header                                                           |
| `NOT_FOUND`                       |  404 | Resource not found                                                                         |
| `IDEMPOTENCY_KEY_REUSED`          |  409 | Same key, different request payload                                                        |
| `INSUFFICIENT_CAPACITY`           |  409 | No complete allocation possible                                                            |
| `CAPACITY_CHANGED_RETRY`          |  409 | Transient capacity change; retry the request safely                                        |
| `SHIPMENT_ALREADY_BOOKED`         |  409 | Shipment already has an active booking                                                     |
| `BOOKING_NOT_EDITABLE`            |  409 | Only active bookings (`CONFIRMED`/`DISRUPTED`) can be edited                               |
| `RESCUE_PLAN_ALREADY_PROCESSED`   |  409 | Plan is no longer pending, version mismatch, or emergency status disallows plan generation |
| `RESCUE_CAPACITY_CHANGED`         |  409 | Capacity/eligibility changed since planning                                                |
| `TRUCK_NOT_ELIGIBLE`              |  422 | Truck violates a business rule                                                             |
| `NO_TEMPERATURE_COMPATIBLE_TRUCK` |  422 | No truck covers the shipment temperature range                                             |
| `INTERNAL_ERROR`                  |  500 | Unexpected server failure                                                                  |
| `DATABASE_UNAVAILABLE`            |  503 | Database not ready or unavailable                                                          |
| `NOT_IMPLEMENTED`                 |  501 | Scaffold-only response for routes not yet implemented; remove as each route is implemented |

## 2. Health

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

### `DELETE /api/bookings/:bookingId`

Deletes the booking, its allocations, rescue plans/allocations referencing its shipment or source allocations, and its shipment when no other booking references it. Runs in one transaction with locks; preserves append-only audit logs and writes `BOOKING_DELETED`.

- Response `200`: `{ "data": { "id": "uuid" } }`.
- Invalid UUID -> `400 VALIDATION_ERROR`; unknown ID -> `404 NOT_FOUND`.

### `POST /api/bookings/:bookingId/cancel`

Cancels a booking and releases active allocations in one transaction. Must be idempotent or return a clear already-cancelled result. Writes audit event.

## 5. Emergencies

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

Creation atomically persists the emergency, applies the truck status policy (`COOLING_FAILURE` -> `OUT_OF_SERVICE`; explicit documented policy for `TEMPERATURE_BREACH`), finds affected active cargo and writes audit events. A truck with an unresolved cooling failure is never eligible as a rescue candidate. Same `Idempotency-Key` + same canonical payload replays the stored `201` response without creating another emergency, status change or audit entry; same key + different payload returns `409 IDEMPOTENCY_KEY_REUSED` and records an `IDEMPOTENCY_CONFLICT` audit with `scope: "EMERGENCY"`. Concurrent same-key requests serialize on the unique `(scope, key)` record and create at most one emergency.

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
- `truckNumber`, shipment reference and idempotency key must be non-empty and length-limited (`Idempotency-Key` maximum 200 characters). `Idempotency-Key` is required for `POST /api/bookings` (`scope: BOOKING`) and `POST /api/emergencies` (`scope: EMERGENCY`); the two scopes are independent.
- All `/api` responses send `Cache-Control: no-store`. Read-only `/api` GET responses are cached server-side in Redis (default TTL 60s, versioned keys invalidated on successful mutations, `X-Cache: HIT|MISS|BYPASS`); Redis outage degrades to cache bypass. Redis never caches authoritative capacity/idempotency/rescue state and no message queue is used.
- Pagination must be bounded.
- Enum fields must use supported values.
- Reject unknown fields where practical to catch client mistakes.
- Normalize strings before computing idempotency request hashes.
- Never trust client-supplied capacity, totals, scores, eligibility, allocations or idempotency responses.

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
- Match frontend service types to these response contracts (`frontend/src/services/<domain>/`).
- Recompute all critical values server-side during booking and approval.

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
