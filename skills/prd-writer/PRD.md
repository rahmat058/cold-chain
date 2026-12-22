# ColdChain Pro — Product Requirements Document (skills/prd-writer/PRD.md)

> Product source of truth for the ColdChain Pro prototype.
> Source documents: `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md`, and `frontend/skill-docs/design-system-writer/DESIGN.md`.

## 1. Product Overview

ColdChain Pro is a B2B cold-chain cargo capacity and emergency re-allocation platform. It lets pharmaceutical distributors, seafood exporters and perishable food suppliers book individual temperature-controlled pallet slots on refrigerated trucks moving between regional hubs, instead of renting whole trucks. When a truck breaks down or loses cooling mid-route, the platform identifies affected cargo and proposes compatible rescue trucks for dispatcher approval.

The prototype is an operations console backed by a real API and PostgreSQL database. It focuses on core allocation correctness, concurrency safety, durable idempotency and deterministic rescue planning, not authentication or production integrations.

### Problem, value proposition and target users

| Area                | Description                                                                                                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Problem             | Concurrent bookings oversell truck capacity or leave split shipments half-booked; retried partner requests double-book cargo; cooling failures create slow manual triage; competing dispatcher approvals duplicate rescue dispatches. |
| Value proposition   | Zero-spoilage, automated slot allocation, atomic split booking with rollback, durable idempotency, and deterministic, explainable rescue planning with a single winning approval.                                                     |
| Target users        | Operations dispatchers and approvers at cold-chain logistics operators; partner warehouse/ERP systems submitting bookings via API.                                                                                                    |
| Product positioning | B2B cold-chain operations tool, not a general freight marketplace and not a full TMS.                                                                                                                                                 |

## 2. Users and Operating Roles

Authentication, signup, login, JWT, RBAC and user management are explicitly out of scope. The UI may provide a simple dispatcher-name text field or fixed demo actor selector for audit attribution. The UI is not a security boundary; the backend and database enforce every invariant.

| Role                  | Prototype capability                                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Operations dispatcher | View trucks, bookings, emergencies, rescue plans and audit logs; create/update trucks, bookings and emergencies; request rescue plans. |
| Dispatcher / approver | Approve or reject a pending rescue plan with an actor label.                                                                           |
| System                | Allocate capacity, detect conflicts, generate deterministic recommendations and write audit events.                                    |

## 3. Domain Definitions

- **Truck:** refrigerator vehicle with a unique `truckNumber`, capacity, location, status and one or more supported temperature zones.
- **Temperature zone:** minimum and maximum Celsius range a truck can maintain (`minTemp <= maxTemp`).
- **Shipment:** cargo requiring an integer pallet count and permitted temperature range.
- **Booking:** a request to transport a shipment; may contain multiple truck allocations.
- **Allocation:** a quantity of shipment pallets reserved on one truck.
- **Emergency:** a disruption affecting a truck or shipment, such as `COOLING_FAILURE` or `TEMPERATURE_BREACH`.
- **Rescue plan:** a proposed transfer of affected cargo to one or more compatible trucks.
- **Idempotency key:** caller-provided key identifying one logical booking request.
- **Audit event:** append-only record of a significant business action.

## 4. Core User Journeys and User Stories

### Dispatcher journeys

1. **Inspect fleet capacity:** view all trucks with status, route, total capacity, allocated and available pallet slots, and temperature zones.
2. **Manage trucks:** create or update a truck, change its status, and see capacity recomputed from active allocations.
3. **Book a shipment:** submit a shipment with pallet count, required temperature range, origin, destination and optional urgency/deadline; receive either a complete confirmed allocation (single or split truck) or no booking at all.
4. **Handle partner retries:** partner resubmits the same `Idempotency-Key` and payload and receives the original booking; key reuse with a different payload returns `409 IDEMPOTENCY_KEY_REUSED`.
5. **Report an emergency:** create an emergency for a truck, see affected active shipments/pallets, and let the system apply the truck-status policy.
6. **Plan rescue:** request a rescue plan and review eligible candidates, rejected candidates with reasons, score breakdowns, proposed pallets and any incomplete-coverage limitation.
7. **Decide rescue:** approve or reject a pending plan; on conflict, receive a clear conflict response and refreshed plan state.
8. **Review audit trail:** filter audit events by entity, action and time window.

### User stories

- As a dispatcher, I want to see real-time remaining pallet capacity per truck so I can avoid overselling.
- As a dispatcher, I want a multi-truck booking to succeed only when every pallet is allocated so no cargo is stranded.
- As a partner system, I want safe retries with an idempotency key so double bookings never consume capacity twice.
- As a dispatcher, I want cooling failures to remove the truck from service and show affected cargo immediately.
- As a dispatcher, I want rescue recommendations to explain eligibility and score deterministically so I can trust them.
- As an approver, I want only one concurrent approval of the same plan to win so rescue capacity is never double-committed.
- As an auditor, I want an append-only action log so every capacity-affecting change is traceable.

## 5. Features and Functional Requirements

Detailed build guidance for each requirement lives in `skills/features-writer/FEATURES.md`; contracts live in `skills/api-spec-writer/API.md`.

### FR-01: Truck management

The operator can list trucks (status, route, capacity, location, temperature capability), create trucks, edit approved fields and change operational status, and view allocated/remaining pallet capacity.

Rules:

- `truckNumber` is unique.
- `totalCapacity` is a positive integer.
- A truck cannot receive new allocations unless status is `AVAILABLE`.
- Temperature zones are valid Celsius ranges; a truck may support multiple zones.
- Capacity cannot be reduced below currently allocated capacity; status changes must preserve allocation records.

Acceptance criteria:

- Trucks list surfaces stored location (coordinates and/or origin/destination route) alongside status, capacity and temperature zones.
- Truck form lets the operator edit coordinates and route; the dashboard fleet map reflects stored location.

### FR-02: Shipment booking (atomic split allocation)

`POST /api/bookings` accepts a shipment (external reference, pallet count, required min/max temperature, origin, destination, optional urgency/deadline). The booking engine:

1. Validates the request.
2. Finds eligible trucks for route and temperature.
3. Locks candidate truck rows in stable sorted ID order.
4. Recalculates remaining capacity inside the transaction.
5. Allocates the full pallet count across one or more trucks.
6. Persists booking and all allocations in one transaction; failed operations leave no allocations.

Prototype allocation strategy:

- Filter by `AVAILABLE` status and full temperature-range containment.
- Prefer route-compatible trucks.
- Sort candidates by best route fit, then remaining capacity descending, then stable truck ID.
- Allocate until all pallets are covered; if eligible capacity is insufficient, reject the whole booking.

Acceptance criteria:

- Successful booking allocations sum exactly to `palletCount`.
- Failed booking leaves zero booking/allocation rows.
- Active allocated pallets never exceed truck capacity.
- Multi-truck split allocation is supported and deterministic.
- A partial booking is never returned as successful.

Booking confirmation email:

- After a new booking commits as `CONFIRMED`, send a plain-text confirmation email through local MailHog SMTP to `BOOKING_CONFIRMATION_TO` from `MAIL_FROM`.
- Delivery is best-effort: SMTP failures are logged and never fail or retry the booking; idempotent replays, rolled-back requests, `PATCH`/cancel/delete and seed-created bookings send no email.

### FR-03: Idempotent booking requests

`POST /api/bookings` requires the `Idempotency-Key` header.

Rules:

- New key creates and stores one request result.
- Repeated key with same normalized payload returns the stored result and creates no new booking.
- Repeated key with different payload returns `409 IDEMPOTENCY_KEY_REUSED`.
- Concurrent same-key requests create at most one booking.
- Idempotency record, booking, allocations and stored response commit transactionally.
- Request hash is computed from a canonical representation of the validated payload, not raw JSON property order.
- `Idempotency-Key` is trimmed, non-empty and length-limited (maximum 200 characters) at the HTTP boundary.
- Durable idempotency is scoped by operation (`IdempotencyRecord.scope` + `key` unique): bookings use `BOOKING`; emergency/IoT alert creation uses `EMERGENCY` so retry storms on either endpoint are safe and keys cannot collide across operations.

### FR-04: Emergency creation

`POST /api/emergencies` requires an `Idempotency-Key` header (retried IoT/ERP temperature alerts must not create duplicate emergencies). Same key + same canonical payload replays the stored emergency response with no duplicate status change/audit; same key + different payload returns `409 IDEMPOTENCY_KEY_REUSED` and an `IDEMPOTENCY_CONFLICT` audit (`scope: EMERGENCY`).

On creation, in one transaction:

- Persist emergency.
- Apply truck status policy (`COOLING_FAILURE` -> `OUT_OF_SERVICE`; `TEMPERATURE_BREACH` uses an explicit, documented policy and never silently assumes the truck is safe).
- Find active allocations on the affected truck and identify affected shipments and pallet quantities.
- Write audit events.
- Make the emergency available for rescue planning.

A truck with an unresolved cooling failure is never a rescue candidate.

Acceptance criteria:

- Affected shipments and pallet quantities captured at emergency creation remain consistent between list and detail responses even after a rescue approval transfers or releases the source allocations (use the stored plan/emergency snapshot rather than recomputing solely from current active allocations).

### FR-05: Rescue planning

`POST /api/emergencies/:emergencyId/plan` runs a local deterministic two-stage planner.

Stage A — eligibility filters (hard, deterministic):

- Candidate truck is `AVAILABLE`.
- Candidate is not the affected truck.
- Candidate temperature zone fully covers the shipment range.
- Candidate has enough remaining capacity for the proposed transfer.
- Candidate satisfies the prototype route policy.
- Candidate is not already committed to an incompatible operation.

Stage B — scoring (only on eligible candidates):

- Distance/proximity: 40%.
- Estimated arrival time: 30%.
- Available capacity fit: 20%.
- Route compatibility: 10%.
- Each factor normalized to 0–100; weights live in one module (`rescue.planner.ts` as `PLANNER_WEIGHTS`).
- Missing location/ETA uses a documented neutral policy and exposes the limitation in the response.
- No invented road ETAs or external routing.

Plan output includes candidate trucks with proposed pallets, eligibility/rejection explanations, score and breakdown, planner version (`heuristic-v1`), creation timestamp, and whether the full affected cargo can be covered. Incomplete rescue is clearly marked and cannot be approved as complete. The planner recommends only; it does not reserve or dispatch capacity.

The deterministic local `heuristic-v1` planner satisfies the assignment's local AI-assisted triage requirement: it runs offline with no paid API key or external AI call and is documented as an explainable local decision-support heuristic, not a trained model.

An explicit AI-assistance boundary is provided by `backend/src/features/rescue/rescue.triage.ts` (`local-heuristic` / `local-triage-v1`). It derives an advisory summary, recommendation (`READY_FOR_REVIEW | INCOMPLETE_RESCUE | NO_AFFECTED_CARGO`), risk flags and candidate notes from the deterministic planner draft, persisted under `explanation.assistant` and returned in plan generation/detail responses. It never alters eligibility, weights, ordering, proposed pallets or completeness and is replaceable by another local provider without changing those guarantees.

### FR-06: Rescue approval and rejection

`POST /api/rescue-plans/:rescuePlanId/approve` must:

1. Start a database transaction.
2. Conditionally transition the plan from `PENDING_APPROVAL` using status and `version = expectedVersion`.
3. Lock selected candidate trucks in stable ID order.
4. Revalidate temperature, status and available capacity inside the transaction.
5. Create destination rescue reservations and transfer/release matching source allocation quantity without double-counting pallets.
6. Record approved/dispatched state consistently with the state machine.
7. Write audit events.
8. Commit atomically.

Conflicts:

- Another decision won, stale version or already processed: `409 RESCUE_PLAN_ALREADY_PROCESSED`.
- Capacity/eligibility changed since planning: `409 RESCUE_CAPACITY_CHANGED`.
- Approval retry must never create a duplicate dispatch.

Rejection:

- Only pending plans can be rejected.
- Records dispatcher label, reason, timestamp and audit event.
- Rejected plans cannot be approved later.

Rescue dispatch email:

- After a complete plan transitions to `DISPATCHED` and commits, send a plain-text dispatch email through local MailHog SMTP to `RESCUE_DISPATCH_TO` from `MAIL_FROM`.
- Delivery is best-effort: SMTP failures are logged and never fail or retry the approval; rejected, incomplete, failed, duplicate and concurrent-losing requests send no email.

### FR-07: Audit trail

Record significant actions: truck created/updated/status changed, booking created/cancelled, allocation created/released, emergency created/status changed, rescue plan generated/approved/rejected/dispatched, and idempotency conflicts/failed operations where appropriate.

Append-only through application code. Each entry includes actor label, action, entity type/id, structured metadata and timestamp. Never store secrets or unnecessary personal data.

### FR-08: Operations console

Required screens:

1. Dashboard overview with database-derived KPIs.
2. Trucks list and create/edit form.
3. Bookings list and booking form (editable `Idempotency-Key` for manual retry testing).
4. Emergency list and creation form (create-mode `Idempotency-Key`).
5. Emergency detail with affected cargo and rescue plan generation.
6. Rescue plan detail with candidate explanations, local AI-assisted triage summary and approve/reject actions.
7. Audit log list.

UI requirements:

- Loading, empty, success and error states for every data view.
- Disable actions while requests are pending.
- Show API conflict messages in plain language.
- Refresh relevant server data after mutations.
- Accessible labels, keyboard-operable controls, visible focus, no status by color alone.
- No fake success for failed backend operations; all UI mutations call the real backend.

## 6. Non-Functional Requirements

| Area          | Requirement                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Correctness   | Capacity, temperature and state invariants enforced server-side and in PostgreSQL transactions.                                                                                                                                                                                                                                                                                                         |
| Concurrency   | Critical writes use PostgreSQL transactions with sorted `SELECT ... FOR UPDATE` locks; concurrent last-slot booking and concurrent approvals are safe; bounded retry only for known transient PostgreSQL conflicts.                                                                                                                                                                                     |
| Idempotency   | Durable in the database (scoped unique key + canonical request hash), surviving restart; never an in-memory map. Bookings and emergency/IoT alert creation are both idempotent.                                                                                                                                                                                                                         |
| Caching       | Redis Stack (`redis/redis-stack`) caches read-only `/api` GET responses (default TTL 60s, versioned keys invalidated on successful mutations, `X-Cache: HIT`/`MISS`/`BYPASS`). Capacity/idempotency/rescue state remains authoritative inside PostgreSQL locking transactions and is never read from cache; `/api` responses still send `Cache-Control: no-store`; TanStack Query is the UI cache only. |
| Queueing      | No BullMQ/Kafka/message queue for the synchronous transactional core; Redis is used only for read-response caching. The only external side effects are the best-effort local MailHog booking-confirmation and rescue-dispatch emails, which are never retried. Durable idempotency + row locks handle contention and retries.                                                                           |
| Reliability   | Multi-step operations roll back completely; bounded retries only for safe transient conflicts.                                                                                                                                                                                                                                                                                                          |
| Type safety   | TypeScript strict mode across frontend and backend; no `any`.                                                                                                                                                                                                                                                                                                                                           |
| Validation    | Zod at HTTP boundaries; reject unknown fields where practical; UUIDs, positive integers, finite temperatures, bounded pagination.                                                                                                                                                                                                                                                                       |
| Observability | Structured logs, request duration logging, stable error envelope, append-only audit trail.                                                                                                                                                                                                                                                                                                              |
| Testability   | Unit tests plus real PostgreSQL integration tests for concurrency/transactions.                                                                                                                                                                                                                                                                                                                         |
| Deployment    | One command from a clean checkout: `docker compose up --build` from repo root.                                                                                                                                                                                                                                                                                                                          |
| Portability   | No paid API keys, no manual DB setup, no external SaaS dependencies.                                                                                                                                                                                                                                                                                                                                    |
| Accessibility | WCAG 2.1 AA contrast, keyboard focus, semantic markup, labeled controls, status text/icon pairing.                                                                                                                                                                                                                                                                                                      |

## 7. Pages and Screens

| #   | Screen                                     | Primary actions                                                                                                           | Required states                                                           |
| --- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1   | Dashboard overview                         | Review fleet/booking/emergency/rescue KPIs; navigate to sections                                                          | loading, error, empty, filled                                             |
| 2   | Trucks list and create/edit form           | Filter/search, view capacity breakdown, create/update truck/status/route/location/temperature zones                       | loading, empty, error, filled, submitting, validation/API errors, success |
| 3   | Bookings list and booking form             | Filter by status/shipment reference, cancel, submit shipment with idempotency key; display allocations or conflict errors | loading, empty, error, filled, pending, validation, conflict, success     |
| 4   | Emergency list and emergency creation form | Filter by status/severity/type, open detail, create emergency for truck; see affected cargo                               | loading, empty, error, filled, pending, validation, conflict, success     |
| 5   | Emergency detail                           | Review affected shipments; generate rescue plan                                                                           | loading, empty, error, complete/incomplete plan                           |
| 6   | Rescue plan detail                         | Review eligible/rejected candidates, scores, reasons; approve or reject                                                   | loading, pending action, conflict, success                                |
| 7   | Audit log list                             | Filter by entityType/entityId/action/time range; paginate                                                                 | loading, empty, error, filled                                             |

No login, signup or auth screens.

## 8. Data Requirements

Primary entities: `Truck`, `TruckTemperatureZone`, `Shipment`, `Booking`, `BookingAllocation`, `Emergency`, `RescuePlan`, `RescueAllocation`, `IdempotencyRecord`, `AuditLog`. Capacity is always derived from active allocation rows plus active rescue reservations; no mutable `availableCapacity` source-of-truth column. Fixed-size pallet quantities are positive integers; temperatures are decimals in Celsius; timestamps are timestamptz/ISO 8601 UTC; IDs are UUIDs. Details: `skills/backend-writer/DATABASE.md`.

### State models

The prototype uses the following state enums, aligned with `backend/prisma/schema.prisma`:

| Entity             | States / values                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Truck              | `AVAILABLE`, `IN_TRANSIT`, `OUT_OF_SERVICE`, `MAINTENANCE`                                                           |
| Shipment           | `DRAFT`, `BOOKED`, `DISRUPTED`, `COMPLETED`, `CANCELLED`                                                             |
| Booking            | `CONFIRMED`, `CANCELLED`, `DISRUPTED`, `COMPLETED`                                                                   |
| Booking allocation | `ACTIVE`, `RELEASED`, `TRANSFERRED`                                                                                  |
| Emergency type     | `COOLING_FAILURE`, `TEMPERATURE_BREACH`                                                                              |
| Emergency severity | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`                                                                                  |
| Emergency          | `DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `APPROVED`, `DISPATCHED`, `COMPLETED`, `REJECTED`, `CANCELLED`, `FAILED` |
| Rescue plan        | `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `DISPATCHED`, `FAILED`, `CANCELLED`                                      |
| Rescue allocation  | `PROPOSED`, `RESERVED`, `DISPATCHED`, `CANCELLED`                                                                    |

Use one consistent transition policy; if a plan and an emergency need different lifecycles, keep their statuses separate rather than overloading one enum. A truck with unresolved `COOLING_FAILURE` is set to `OUT_OF_SERVICE` and is never a rescue candidate. `TEMPERATURE_BREACH` follows the documented truck-status policy chosen during implementation.

## 9. Integrations

The prototype has **no external integrations**. No authentication, JWT, real ERP, IoT, GPS/live traffic, payments, external notification providers, cloud storage, analytics, Kafka, message brokers, microservices or paid LLM APIs. All visible integrations are local: browser -> HTTP API, API -> PostgreSQL, API -> Redis Stack read-response cache, MailHog booking-confirmation and rescue-dispatch emails, RedisInsight/pgAdmin dashboards, Docker Compose networking. Details: `skills/integrations-writer/INTEGRATIONS.md`.

## 10. Loading, Empty and Error States

- Every data view handles loading, empty, error and filled states.
- Pending mutations disable their controls and show progress.
- API errors parse `{ error: { code, message, details } }` and display human-readable messages.
- Conflicts (capacity change, idempotency reuse, already-processed plan, stale version) show plain-language status and refresh data.
- Capacity/temperature/eligibility failures never appear as success; UI never fabricates state.
- Server never returns stack traces, SQL, secrets or raw database errors.

## 11. MVP Scope, Out of Scope and Success Criteria

### MVP scope

- Truck management and derived capacity view.
- Atomic multi-truck booking with deterministic allocation.
- Durable idempotent booking endpoint.
- Emergency creation with affected-cargo discovery and truck status policy.
- Deterministic two-stage rescue planner with explanations and score breakdown.
- Concurrent-safe rescue approval/rejection.
- Append-only audit trail.
- Redis Stack-backed read-response caching with version invalidation and a RedisInsight web dashboard.
- Best-effort local MailHog booking-confirmation email for new `CONFIRMED` bookings and rescue-dispatch email for complete approved plans.
- Functional operations console wired to the real API.
- One-command Docker Compose startup with migrations and deterministic seed data.
- Unit and PostgreSQL integration tests covering the seven demo scenarios.

### Out of scope

- Authentication, signup, login, JWT, RBAC, user management.
- Real ERP integrations or IoT device connectivity.
- Paid LLM APIs, autonomous dispatch agents or external AI services.
- Live GPS tracking, route optimization APIs, live traffic/ETA.
- Payments, invoicing, customer portals, external notification providers beyond the local MailHog booking-confirmation and rescue-dispatch emails.
- Kubernetes, microservices and message brokers.

### Success criteria

- All seven demo scenarios are demonstrable or automated: split booking, atomic rollback, concurrent last-slot booking, idempotency replay, idempotency key misuse, cooling failure rescue, conflicting approvals.
- Frontend exercises the real backend with no fake success states.
- Backend enforces all capacity/temperature/state invariants against PostgreSQL.
- Clean checkout starts with `docker compose up --build`.
- `skills/readme-writer/README.md`/`README.md` explains setup, architecture, demo flow, limitations and AI tools used.
- `git-log.md` preserves original, unmodified AI coding agent logs.

### Assignment submission checklist

- `README.md` clearly states the single Docker build & run command (`docker compose up --build`) at the top and lists the AI coding agent(s) used.
- `git-log.md` keeps the original, unmodified AI coding agent logs showing the commands and prompts used.
- Manual submission steps outside the repository: publish the public GitHub repository link and email only that link to `assistant.hr@rajtechbd.com`.

## 12. Demo Scenarios (Acceptance)

| Scenario                  | Given                                         | When                                 | Then                                                                                                                                                            |
| ------------------------- | --------------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A: Split booking          | Two compatible trucks with 4 and 3 free slots | Shipment requests 6 pallets          | Allocation is 4 + 2; booking confirmed.                                                                                                                         |
| B: Atomic rollback        | Eligible capacity appears sufficient          | One allocation step fails            | No booking or allocation rows remain; automated coverage includes a forced mid-transaction failure/rollback test in addition to insufficient-capacity rollback. |
| C: Concurrent last slot   | One truck has exactly 2 free slots            | Two concurrent 2-pallet bookings     | Exactly one succeeds; active total never exceeds capacity.                                                                                                      |
| D: Idempotency replay     | Same booking payload and key submitted twice  | Second request arrives               | Both responses identify the same booking; only one booking exists.                                                                                              |
| E: Idempotency misuse     | Same key, different payload                   | Second request arrives               | Returns `409 IDEMPOTENCY_KEY_REUSED`.                                                                                                                           |
| F: Cooling failure rescue | Truck with active cargo loses cooling         | Emergency created and plan generated | Only temperature-compatible trucks with enough capacity are eligible.                                                                                           |
| G: Conflicting approvals  | Pending plan                                  | Two concurrent approvals             | One succeeds, one returns `409 RESCUE_PLAN_ALREADY_PROCESSED`; rescue allocation created once.                                                                  |

## 13. Assumptions and Open Decisions

- Capacity is measured in integer pallet slots; temperature in Celsius; location by coordinates or simplified regional identifier.
- Distance uses deterministic calculation (e.g., Haversine) with coordinates, or neutral documented fallback when coordinates are absent; road distance/live ETA is not claimed.
- No actual cargo movement or dispatch provider; approval records the prototype dispatch state.
- The local planner is heuristic-based and must not be described as a trained AI model.
- **Decided prototype policies:** `COOLING_FAILURE` sets the affected truck to `OUT_OF_SERVICE`; `TEMPERATURE_BREACH` sets it to `MAINTENANCE` until cleared. Rescue route policy requires the candidate truck's full origin/destination route to match the affected truck when both routes are present; missing route data uses a neutral score with a limitation exposed. Missing location or ETA uses neutral 50 scores with a limitation exposed.
- **Decided prototype policy:** a shipment has at most one active booking; the database enforces this with a partial unique index (`Booking_one_active_per_shipment_idx`).
- **Decided prototype policy:** idempotency keys are scoped per operation via `IdempotencyRecord.scope`; bookings use `BOOKING`, emergency creation uses `EMERGENCY`. Both endpoints require `Idempotency-Key`; replays are stored in the same transaction as creation.
- **Decided prototype scope:** "real-time" means capacity, emergency and rescue state is server-derived and refreshed through TanStack Query invalidation/refetch after mutations and on refetch; live WebSocket/SSE push is out of scope for this prototype.
- **Decided prototype scope:** Redis Stack caches read-only `/api` GET responses (TTL 60s by default, versioned key invalidation on successful mutations, RedisInsight dashboard on port 8001); no message queue/broker; MailHog captures best-effort booking-confirmation and rescue-dispatch emails locally (SMTP 1025, UI 8025) with no retry and no resend on idempotent replay or failed/duplicate/losing approval retries; the local AI-assisted triage assistant is rule-based/offline (`local-heuristic` / `local-triage-v1`), advisory only, and never overrides deterministic planner guarantees.
- **Documentation status note:** Backend API features FR-01 through FR-07 and the dashboard overview are implemented against PostgreSQL with unit and integration/stress tests, including scoped emergency idempotency, bounded transient retries, Redis Stack read-response caching, best-effort local MailHog booking-confirmation and rescue-dispatch emails and the local triage assistant. Frontend domain services are aligned with the API contract; all FR-08 operations screens are wired to the real backend (dashboard with Recharts temperature chart, trucks, bookings, emergencies, emergency detail with rescue-plan generation, rescue operations list, rescue plan detail with triage panel and approve/reject, and audit log), and the deterministic seed populates every table including emergencies, rescue plans/allocations, audit logs and one idempotency record.

---

## Reference: Client Requirement Brief (technical assignment brief)

> Archival migrated requirement content so this skill stays self-contained. The primary sections above are authoritative if they differ.

### rajtech

#### FIRST ROUND SCENARIO BASED ASSIGNMENT

##### CLIENT REQUIREMENT BRIEF

**Backend & Full-Stack System Design Challenge**

| Specification           | Details                                    |
| :---------------------- | :----------------------------------------- |
| **Submission Deadline** | December 25                                |
| **Expected Effort**     | 5-6 Focused Hours (using AI Coding Agents) |
| **Language Mandate**    | TypeScript Ecosystem (Frontend & Backend)  |
| **Execution Mandate**   | Single Docker Build & Run Command          |

**Instructions:** Below is a raw requirement directly from a client. We are intentionally not naming the product or prescribing which frameworks, databases, queues, or caching layers to use. Your job is to analyze the business problem, design the right architecture, and build a working prototype of the core logic.

---

##### 01. Client Business Idea

Our client is building a real-time **B2B Cold-Chain Cargo Capacity & Emergency Re-allocation Platform.** Pharmaceutical distributors, seafood exporters, and perishable food suppliers need to book temperature-controlled pallet slots (e.g., $-20^{\circ}\text{C}$ frozen, $2\text{--}8^{\circ}\text{C}$ chilled) on refrigerated trucks moving between regional hubs. Instead of static full-truck rentals, the platform dynamically allocates individual pallet slots across active trucks and automatically orchestrates emergency rescue transfers when a truck breaks down or loses cooling mid-route.

---

##### 02. Competitors

The client competes with traditional and digital freight marketplaces such as Uber Freight, Flexport, Convoy, and regional logistics platforms like Truck Lagbe. Unlike general freight brokers that focus on dry goods and manual phone-based dispatch, our client's competitive edge is zero-spoilage automated slot allocation and sub-minute disruption recovery.

---

##### 03. Business Problems the Client Is Facing

###### 1. Flash-Surge Overselling & Split-Shipment Deadlocks

During peak harvest windows or vaccine dispatch hours, hundreds of automated warehouse systems attempt to book the last few temperature-compatible pallet slots simultaneously. Currently, concurrent bookings either oversell a truck's capacity or partially book a multi-pallet shipment (e.g., 6 pallets on Truck A, but 4 pallets fail on Truck B), leaving cargo stranded without atomic rollback.

###### 2. Duplicate Webhook & Retry Storms

Partner ERP systems aggressively retry timed-out booking requests and IoT temperature alerts. Without strict idempotency, the same shipment gets double-booked and consumes scarce cold-storage capacity twice.

###### 3. Mid-Route Cooling Failures & Triage Bottlenecks

When a refrigerated truck's cooling unit fails or traffic delays push cargo toward its spoilage window, dispatchers receive a flood of alerts and must figure out which nearby trucks have compatible temperature zones and spare capacity to rescue the cargo. Manual triage is too slow, yet blindly trusting an AI to move high-value medical cargo without deterministic capacity/temperature guarantees is unacceptable.

###### 4. Conflicting Dispatcher Overrides

During an emergency, two operations managers often try to approve or override competing rescue plans for the same distressed cargo at the exact same second—causing double-dispatched rescue trucks and corrupted audit trails.

---

##### 04. Scope & Constraints

- **Core Logic Only (No Authentication):** Do not build login, signup, JWT, or RBAC. Focus 100% of your engineering depth on the core allocation engine, high-traffic concurrency handling, atomic split-booking/rollback, disruption triage (with an AI-assisted rescue planner that works locally without requiring a paid API key), and a functional frontend operations console to test and visualize these scenarios.
- **Your Architectural Freedom:** You must use the TypeScript ecosystem for both frontend and backend. Every other architectural decision—framework, database, caching, queueing, locking strategy, and AI integration boundary—is entirely up to you.
- **Single-Command Docker Execution:** After running `git pull`, the evaluator must be able to build and start the entire system (frontend, backend, and any supporting services/migrations/seed data) using one single Docker command with zero manual local setup.

---

##### 05. Submission Requirements (Due: December 25)

**How & What to Submit by December 25:**

1. **Submission Email:** Send your submission to `assistant.hr@rajtechbd.com`
2. **Public GitHub Repository Link Only:** Include only the public GitHub repository link in your email. Do not send ZIP files, compressed archives, or code attachments.
3. **`README.md`:** Clearly state the single Docker build & run command at the top of your `README.md` to start the entire application immediately after `git pull`, and list the AI coding agent(s) you used (e.g., Claude Code, Cursor, Codex, Windsurf, Gemini, etc.).
4. **`git-log.md` (Original AI Agent Log):** Include a `git-log.md` file in your repository containing the original, unmodified AI coding agent log file showing the exact commands and prompts you used to direct the agent and build the solution.

---

## Reference: Product Requirements (PRD)

> Archival migrated requirement content so this skill stays self-contained. The primary sections above are authoritative if they differ.

### RajTech Cold-Chain Cargo Capacity & Emergency Re-allocation Platform

#### 1. Product Overview

Build a working prototype of a B2B cold-chain logistics operations platform. The system allocates individual pallet slots across refrigerated trucks and coordinates emergency cargo rescue when a truck breaks down or its cooling conditions become unsafe.

The prototype focuses on reliable core logic, not authentication or production integrations.

##### Product goals

1. Prevent truck capacity overselling during concurrent booking requests.
2. Make multi-truck shipment booking atomic. Either every required pallet is allocated or none is.
3. Return the original result for duplicate requests with the same idempotency key.
4. Identify temperature-compatible rescue trucks with sufficient available capacity.
5. Prevent two dispatchers from approving competing rescue plans for the same emergency.
6. Provide an operations console to exercise and inspect the workflows.
7. Start the complete application with one Docker Compose command.

##### Out of scope

- Authentication, signup, login, JWT, RBAC, and user management.
- Real ERP integrations and actual IoT device connectivity.
- Paid LLM APIs or external AI services.
- Real GPS tracking, route optimization APIs, and live traffic.
- Payment, invoicing, customer portals, and notifications.
- Kubernetes, microservices, and message brokers; Redis 7 is used only for read-response caching with invalidation.

#### 2. Users and Operating Roles

Authentication is out of scope. The UI may provide a simple dispatcher-name text field or a fixed demo actor selector for audit attribution.

| Role                  | Prototype capability                                                                  |
| --------------------- | ------------------------------------------------------------------------------------- |
| Operations dispatcher | View trucks, bookings, emergencies, and rescue plans                                  |
| Dispatcher / approver | Approve or reject a pending rescue plan                                               |
| System                | Allocate capacity, detect conflicts, generate recommendations, and write audit events |

The system must not treat the UI as a security boundary. All business invariants must be enforced by the backend and database.

#### 3. Domain Definitions

- **Truck:** A refrigerated vehicle with a capacity, current location, status, and one or more supported temperature ranges.
- **Temperature zone:** A minimum and maximum temperature range, in Celsius, that a truck can maintain.
- **Shipment:** Cargo requiring a number of pallets and a permitted temperature range.
- **Booking:** A request to transport a shipment. A booking may contain multiple truck allocations.
- **Allocation:** A quantity of shipment pallets reserved on one truck.
- **Emergency:** A disruption affecting a truck or shipment, such as cooling failure or temperature breach.
- **Rescue plan:** A proposed transfer of affected cargo to one or more compatible trucks.
- **Idempotency key:** A caller-provided key identifying one logical request.
- **Audit event:** An append-only record of a significant business action.

#### 4. Functional Requirements

##### FR-01: Truck management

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

##### FR-02: Shipment booking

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

##### FR-03: Idempotent booking requests

`POST /api/bookings` requires an `Idempotency-Key` header.

Rules:

- A new key creates and stores one request result.
- A repeated key with the same normalized request body returns the stored result and does not create another booking.
- A repeated key with a different request body returns `409 IDEMPOTENCY_KEY_REUSED`.
- Concurrent requests using the same key must not create duplicate bookings.
- Idempotency record creation, booking creation, allocations, and stored response must be coordinated transactionally.

The request hash should be computed from a stable canonical representation of the validated payload, not raw JSON property order.

##### FR-04: Emergency creation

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

##### FR-05: Rescue planning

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

##### FR-06: Rescue approval and rejection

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

##### FR-07: Audit trail

Record significant actions:

- Truck created/updated/status changed.
- Booking created/cancelled.
- Allocation created/released.
- Emergency created/status changed.
- Rescue plan generated/approved/rejected/dispatched.
- Idempotency conflict and relevant failed operation where appropriate.

Audit entries should be append-only through application code. Include actor label (e.g. `dispatcher-demo` or `system`), action, entity type/id, structured metadata, and timestamp.

Do not store secrets or unnecessary personal data in audit metadata.

##### FR-08: Operations console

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

#### 5. Non-Functional Requirements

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

#### 6. Core State Models

##### Truck status

- `AVAILABLE`
- `IN_TRANSIT`
- `OUT_OF_SERVICE`
- `MAINTENANCE`

A project may simplify this list, but all allocation rules must use a documented eligibility policy.

##### Booking status

- `CONFIRMED`
- `CANCELLED`
- `DISRUPTED`
- `COMPLETED`

##### Emergency status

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

##### Rescue plan status

- `PENDING_APPROVAL`
- `APPROVED`
- `REJECTED`
- `DISPATCHED`
- `FAILED`
- `CANCELLED`

#### 7. Demo Scenarios

##### Scenario A: Successful split booking

Given two compatible trucks with 4 and 3 free pallet slots, when a shipment requests 6 pallets, then the booking allocates 4 + 2 and confirms successfully.

##### Scenario B: Atomic rollback

Given eligible capacity that appears sufficient, force one allocation step to fail. Verify that no booking or allocation remains after rollback.

##### Scenario C: Concurrent last-slot booking

Given one truck with exactly 2 free slots, send two concurrent booking requests for 2 pallets each. Exactly one succeeds; total active allocation never exceeds capacity.

##### Scenario D: Idempotency replay

Submit the same booking payload twice with the same key. Both responses identify the same booking; only one booking exists.

##### Scenario E: Idempotency key misuse

Submit different payloads with the same key. The second request returns `409`.

##### Scenario F: Cooling failure and rescue

Create a cooling failure for a truck carrying active cargo. Generate a plan that only includes temperature-compatible trucks with sufficient capacity.

##### Scenario G: Conflicting approvals

Send two concurrent approvals for the same pending plan. One succeeds; the other returns `409`; rescue allocation is created only once.

#### 8. Success Criteria

The assignment is considered complete when:

- All seven demo scenarios can be demonstrated or automated in tests.
- The frontend exercises the real backend.
- The backend enforces all capacity and temperature invariants.
- A clean checkout can start using `docker compose up --build`.
- README explains setup, architecture, demo flow, limitations, and AI tools used.
- `git-log.md` contains the original, unmodified AI coding agent logs required by the assignment.

#### 9. Assumptions and Limitations

- Capacity is measured in integer pallet slots.
- Temperature is represented in degrees Celsius.
- Location is represented by coordinates or a simplified regional identifier.
- The prototype uses deterministic distance calculations (e.g. Haversine for coordinates) and does not claim road distance or live ETA accuracy.
- No actual cargo movement occurs. Approval creates a dispatch/rescue record for demonstration.
- No authentication is implemented, as explicitly requested.
- The local planner is heuristic-based and must not be described as a trained AI model.
