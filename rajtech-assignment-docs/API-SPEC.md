# API Specification

## 1. API Conventions

- Base path: `/api`
- Content type: `application/json`
- Dates: ISO 8601 UTC strings.
- Temperature: Celsius.
- IDs: UUID strings.
- Pallet quantities: positive integers.
- Validation: Zod at the HTTP boundary.
- No authentication is implemented for this assignment.

### Standard success response

```json
{
  "data": {},
  "meta": {}
}
```

### Standard error response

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

### Common status codes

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

## 2. Health

### `GET /health`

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

### `GET /api/health`

Optional API-prefixed alias. A database readiness endpoint may additionally check PostgreSQL connectivity.

## 3. Trucks

### `GET /api/trucks`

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

### `GET /api/trucks/:truckId`

Returns truck details and current capacity breakdown.

### `POST /api/trucks`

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

### `PATCH /api/trucks/:truckId`

Allows approved editable fields such as status, route, location, capacity, and temperature zones.

Business rule: capacity cannot be reduced below currently allocated capacity. A truck with active cargo cannot be changed to a status that makes the cargo allocation disappear; status changes must preserve allocation records.

## 4. Bookings

### `POST /api/bookings`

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

### `GET /api/bookings`

Optional filters:

- `status`
- `shipmentReference`
- `page`
- `limit`

### `GET /api/bookings/:bookingId`

Returns shipment details and all truck allocations.

### `POST /api/bookings/:bookingId/cancel`

Cancels a booking and releases active allocations in one transaction. Cancellation must be idempotent or return a clear already-cancelled result.

## 5. Emergencies

### `POST /api/emergencies`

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

### `GET /api/emergencies`

Filters:

- `status`
- `severity`
- `type`
- `page`
- `limit`

### `GET /api/emergencies/:emergencyId`

Returns emergency, affected cargo, and associated rescue plans.

## 6. Rescue Planning

### `POST /api/emergencies/:emergencyId/plan`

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

### `GET /api/emergencies/:emergencyId/plans`

Returns plan history.

### `GET /api/rescue-plans/:rescuePlanId`

Returns plan details, candidates, explanations, and status.

## 7. Dispatcher Decisions

### `POST /api/rescue-plans/:rescuePlanId/approve`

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

### `POST /api/rescue-plans/:rescuePlanId/reject`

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

## 8. Audit Logs

### `GET /api/audit-logs`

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

## 9. Dashboard

### `GET /api/dashboard/overview`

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

## 10. Validation Rules

- IDs must be valid UUIDs.
- Pallet counts must be positive integers.
- Temperature values must be finite and `min <= max`.
- `truckNumber`, shipment reference, and idempotency key must be non-empty and length-limited.
- Pagination must be bounded.
- Enum fields must use supported values.
- Reject unknown fields where practical to catch client mistakes.
- Normalize strings before computing idempotency request hashes.

## 11. Error Code Catalogue

| Error code                      | HTTP | Meaning                             |
| ------------------------------- | ---: | ----------------------------------- |
| `VALIDATION_ERROR`              |  400 | Invalid request shape               |
| `IDEMPOTENCY_KEY_REQUIRED`      |  400 | Missing idempotency header          |
| `NOT_FOUND`                     |  404 | Resource not found                  |
| `IDEMPOTENCY_KEY_REUSED`        |  409 | Same key, different request         |
| `INSUFFICIENT_CAPACITY`         |  409 | No complete allocation possible     |
| `SHIPMENT_ALREADY_BOOKED`       |  409 | Shipment already has active booking |
| `RESCUE_PLAN_ALREADY_PROCESSED` |  409 | Plan is no longer pending           |
| `RESCUE_CAPACITY_CHANGED`       |  409 | Capacity changed since planning     |
| `TRUCK_NOT_ELIGIBLE`            |  422 | Truck violates a business rule      |
| `INTERNAL_ERROR`                |  500 | Unexpected server failure           |
| `DATABASE_UNAVAILABLE`          |  503 | Database not ready / unavailable    |

## 12. API Implementation Notes

- Keep controllers thin.
- Put all business invariants in services.
- Use repositories for reusable database access, but do not build excessive abstraction.
- Use a single error middleware.
- Log request IDs and operation IDs.
- Never trust client-supplied capacity, score, eligibility, or allocation totals.
- Recompute all critical values on the server during approval and booking.
