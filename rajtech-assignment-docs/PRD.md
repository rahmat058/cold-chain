# RajTech Cold-Chain Cargo Capacity & Emergency Re-allocation Platform

## 1. Product Overview

Build a working prototype of a B2B cold-chain logistics operations platform. The system allocates individual pallet slots across refrigerated trucks and coordinates emergency cargo rescue when a truck breaks down or its cooling conditions become unsafe.

The prototype focuses on reliable core logic, not authentication or production integrations.

### Product goals

1. Prevent truck capacity overselling during concurrent booking requests.
2. Make multi-truck shipment booking atomic. Either every required pallet is allocated or none is.
3. Return the original result for duplicate requests with the same idempotency key.
4. Identify temperature-compatible rescue trucks with sufficient available capacity.
5. Prevent two dispatchers from approving competing rescue plans for the same emergency.
6. Provide an operations console to exercise and inspect the workflows.
7. Start the complete application with one Docker Compose command.

### Out of scope

- Authentication, signup, login, JWT, RBAC, and user management.
- Real ERP integrations and actual IoT device connectivity.
- Paid LLM APIs or external AI services.
- Real GPS tracking, route optimization APIs, and live traffic.
- Payment, invoicing, customer portals, and notifications.
- Kubernetes, microservices, Redis, and message brokers.

## 2. Users and Operating Roles

Authentication is out of scope. The UI may provide a simple dispatcher-name text field or a fixed demo actor selector for audit attribution.

| Role                  | Prototype capability                                                                  |
| --------------------- | ------------------------------------------------------------------------------------- |
| Operations dispatcher | View trucks, bookings, emergencies, and rescue plans                                  |
| Dispatcher / approver | Approve or reject a pending rescue plan                                               |
| System                | Allocate capacity, detect conflicts, generate recommendations, and write audit events |

The system must not treat the UI as a security boundary. All business invariants must be enforced by the backend and database.

## 3. Domain Definitions

- **Truck:** A refrigerated vehicle with a capacity, current location, status, and one or more supported temperature ranges.
- **Temperature zone:** A minimum and maximum temperature range, in Celsius, that a truck can maintain.
- **Shipment:** Cargo requiring a number of pallets and a permitted temperature range.
- **Booking:** A request to transport a shipment. A booking may contain multiple truck allocations.
- **Allocation:** A quantity of shipment pallets reserved on one truck.
- **Emergency:** A disruption affecting a truck or shipment, such as cooling failure or temperature breach.
- **Rescue plan:** A proposed transfer of affected cargo to one or more compatible trucks.
- **Idempotency key:** A caller-provided key identifying one logical request.
- **Audit event:** An append-only record of a significant business action.

## 4. Functional Requirements

### FR-01: Truck management

The operator can:

- List trucks and view their status, route, capacity, location, and temperature capability.
- Create and edit truck details.
- Change a truck's operational status.
- View allocated and remaining pallet capacity.

Rules:

- `truckNumber` is unique.
- Capacity is a positive integer.
- A truck cannot receive new allocations when its status is not `AVAILABLE`.
- Temperature ranges must be valid and expressed in Celsius.
- A truck may support multiple temperature zones.

### FR-02: Shipment booking

The operator or partner client can submit a shipment booking with:

- External shipment reference.
- Pallet count.
- Required minimum and maximum temperature.
- Origin and destination.
- Optional urgency / delivery deadline.

The booking engine:

1. Validates the request.
2. Finds eligible trucks for the route and temperature requirement.
3. Locks candidate truck rows in a stable order.
4. Recalculates remaining capacity inside the transaction.
5. Allocates the complete pallet quantity across one or more trucks.
6. Persists the booking and all allocations in one transaction.

Acceptance criteria:

- A successful booking has allocations whose pallet sum exactly equals the shipment pallet count.
- A failed booking leaves no booking allocations behind.
- No truck's active allocated pallets can exceed its capacity.
- A multi-truck split is allowed.
- A partial shipment booking is never returned as successful.

Allocation strategy for the prototype:

- Filter by operational status and temperature compatibility.
- Prefer route-compatible trucks.
- Sort candidates by best route fit, then by remaining capacity descending, then stable truck ID.
- Allocate until all pallets are covered.
- If total eligible capacity is insufficient, reject the whole booking.

The algorithm and tie-break rules must be deterministic.

### FR-03: Idempotent booking requests

`POST /api/bookings` requires an `Idempotency-Key` header.

Rules:

- A new key creates and stores one request result.
- A repeated key with the same normalized request body returns the stored result and does not create another booking.
- A repeated key with a different request body returns `409 IDEMPOTENCY_KEY_REUSED`.
- Concurrent requests using the same key must not create duplicate bookings.
- Idempotency record creation, booking creation, allocations, and stored response must be coordinated transactionally.

The request hash should be computed from a stable canonical representation of the validated payload, not raw JSON property order.

### FR-04: Emergency creation

An operator can create an emergency with:

- Affected truck.
- Emergency type: `COOLING_FAILURE` or `TEMPERATURE_BREACH`.
- Severity: `LOW`, `MEDIUM`, `HIGH`, or `CRITICAL`.
- Description and observed temperature (when relevant).

On emergency creation:

- Persist the emergency.
- Mark the affected truck `OUT_OF_SERVICE` for a cooling failure. For a temperature breach, use an explicit operational policy and do not silently assume the truck is safe.
- Find active allocations on the affected truck.
- Identify affected shipments and pallet quantities.
- Create audit events.
- Make the emergency available for rescue planning.

A truck with an unresolved cooling failure must not be considered a rescue candidate.

### FR-05: Rescue planning

The operator can request a rescue plan for an emergency.

The local planner must use two stages.

**Stage A: deterministic eligibility filters**

- Candidate truck is `AVAILABLE`.
- Candidate is not the affected truck.
- Candidate has a compatible temperature zone for the shipment.
- Candidate has sufficient remaining capacity for the proposed transfer.
- Candidate satisfies the prototype route policy.
- Candidate is not already committed to an incompatible operation.

**Stage B: deterministic scoring**
Score only eligible candidates. Example weights:

- Distance / proximity: 40%.
- Estimated arrival time: 30%.
- Available capacity fit: 20%.
- Route compatibility: 10%.

Normalize each factor to a documented 0–100 range. Keep weights configurable in one module. If location or ETA data is missing, use a documented neutral/default policy and expose the missing-data limitation in the response. Do not invent real-world route ETAs.

A rescue plan must include:

- Candidate trucks and proposed pallet quantities.
- Eligibility / rejection explanations.
- Score and score breakdown.
- Planner version.
- Creation timestamp.

The planner is a local heuristic engine, not a trained AI model or autonomous dispatch agent. It recommends; it does not dispatch or reserve capacity until an authorized approval operation succeeds.

### FR-06: Rescue approval and rejection

A dispatcher can approve or reject a pending rescue plan.

Approval must:

1. Start a database transaction.
2. Conditionally transition the plan from `PENDING_APPROVAL` to `APPROVED` using status and version.
3. Lock the selected candidate trucks in stable ID order.
4. Revalidate temperature, status, and available capacity inside the transaction.
5. Create rescue allocations / transfer records.
6. Mark the plan `DISPATCHED` or record an explicit approved state followed by dispatch state, consistently with the chosen state machine.
7. Write audit events.
8. Commit all changes atomically.

If another dispatcher has already approved/rejected the plan, or capacity is no longer available, return a conflict and do not create allocations.

Reject operation:

- Only a pending plan can be rejected.
- Rejection records dispatcher label, reason, timestamp, and audit event.
- Rejected plans cannot be approved later.

### FR-07: Audit trail

Record significant actions:

- Truck created/updated/status changed.
- Booking created/cancelled.
- Allocation created/released.
- Emergency created/status changed.
- Rescue plan generated/approved/rejected/dispatched.
- Idempotency conflict and relevant failed operation where appropriate.

Audit entries should be append-only through application code. Include actor label (e.g. `dispatcher-demo` or `system`), action, entity type/id, structured metadata, and timestamp.

Do not store secrets or unnecessary personal data in audit metadata.

### FR-08: Operations console

Required screens:

1. Dashboard overview.
2. Trucks list and create/edit form.
3. Bookings list and booking form.
4. Emergency list and emergency creation form.
5. Emergency detail with affected shipments and rescue plan generation.
6. Rescue plan detail with candidate explanations and approve/reject actions.
7. Audit log list.

UI requirements:

- Display loading, empty, success, and error states.
- Disable action buttons while requests are pending.
- Show API conflict messages clearly.
- Refresh relevant TanStack Query data after mutations.
- Use accessible labels and keyboard-operable controls.
- Do not show fake success for failed backend operations.

## 5. Non-Functional Requirements

| Area          | Requirement                                                      |
| ------------- | ---------------------------------------------------------------- |
| Correctness   | Capacity, temperature, and state invariants enforced server-side |
| Concurrency   | Critical writes protected by PostgreSQL transactions and locks   |
| Idempotency   | Duplicate request protection survives process restart            |
| Reliability   | Failed multi-step operations roll back completely                |
| Type safety   | TypeScript strict mode in frontend and backend                   |
| Validation    | Zod validation at API boundaries                                 |
| Observability | Structured logs and consistent error responses                   |
| Testability   | Business logic and API integration tests                         |
| Deployment    | One Docker Compose command                                       |
| Portability   | No paid API keys or manual local DB setup                        |

## 6. Core State Models

### Truck status

- `AVAILABLE`
- `IN_TRANSIT`
- `OUT_OF_SERVICE`
- `MAINTENANCE`

A project may simplify this list, but all allocation rules must use a documented eligibility policy.

### Booking status

- `CONFIRMED`
- `CANCELLED`
- `DISRUPTED`
- `COMPLETED`

### Emergency status

- `DETECTED`
- `PLANNING`
- `PENDING_APPROVAL`
- `APPROVED`
- `DISPATCHED`
- `COMPLETED`
- `REJECTED`
- `CANCELLED`
- `FAILED`

Use a single consistent transition policy. If a plan and emergency need different lifecycles, model their statuses separately rather than overloading one enum.

### Rescue plan status

- `PENDING_APPROVAL`
- `APPROVED`
- `REJECTED`
- `DISPATCHED`
- `FAILED`
- `CANCELLED`

## 7. Demo Scenarios

### Scenario A: Successful split booking

Given two compatible trucks with 4 and 3 free pallet slots, when a shipment requests 6 pallets, then the booking allocates 4 + 2 and confirms successfully.

### Scenario B: Atomic rollback

Given eligible capacity that appears sufficient, force one allocation step to fail. Verify that no booking or allocation remains after rollback.

### Scenario C: Concurrent last-slot booking

Given one truck with exactly 2 free slots, send two concurrent booking requests for 2 pallets each. Exactly one succeeds; total active allocation never exceeds capacity.

### Scenario D: Idempotency replay

Submit the same booking payload twice with the same key. Both responses identify the same booking; only one booking exists.

### Scenario E: Idempotency key misuse

Submit different payloads with the same key. The second request returns `409`.

### Scenario F: Cooling failure and rescue

Create a cooling failure for a truck carrying active cargo. Generate a plan that only includes temperature-compatible trucks with sufficient capacity.

### Scenario G: Conflicting approvals

Send two concurrent approvals for the same pending plan. One succeeds; the other returns `409`; rescue allocation is created only once.

## 8. Success Criteria

The assignment is considered complete when:

- All seven demo scenarios can be demonstrated or automated in tests.
- The frontend exercises the real backend.
- The backend enforces all capacity and temperature invariants.
- A clean checkout can start using `docker compose up --build`.
- README explains setup, architecture, demo flow, limitations, and AI tools used.
- `git-log.md` contains the original, unmodified AI coding agent logs required by the assignment.

## 9. Assumptions and Limitations

- Capacity is measured in integer pallet slots.
- Temperature is represented in degrees Celsius.
- Location is represented by coordinates or a simplified regional identifier.
- The prototype uses deterministic distance calculations (e.g. Haversine for coordinates) and does not claim road distance or live ETA accuracy.
- No actual cargo movement occurs. Approval creates a dispatch/rescue record for demonstration.
- No authentication is implemented, as explicitly requested.
- The local planner is heuristic-based and must not be described as a trained AI model.
