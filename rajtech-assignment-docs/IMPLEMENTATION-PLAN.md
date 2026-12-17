# Implementation Plan

## 1. Goal

Deliver a working, demonstrable prototype within the assignment's 5–6 focused-hour estimate, using:

- Next.js + TypeScript frontend.
- Express.js + TypeScript backend.
- Prisma ORM.
- PostgreSQL.
- Docker Compose.
- Zod validation.
- Vitest and Supertest.
- Local deterministic rescue planner.

Prioritize correctness of booking, capacity, idempotency, and rescue approval over visual polish.

## 2. Architecture Decision

Use a modular monolith with two application services and one database:

```text
Browser
  |
  v
Next.js Operations Console
  |
  | HTTP / JSON
  v
Express API
  |
  v
Domain modules
  |-- Trucks
  |-- Bookings
  |-- Idempotency
  |-- Emergencies
  |-- Rescue Planner
  |-- Dispatcher Decisions
  |-- Audit
  |
  v
Prisma
  |
  v
PostgreSQL
```

Do not add Redis, BullMQ, microservices, or a paid AI API for this scope.

## 3. Repository Layout

```text
rajtech-cold-chain/
├── frontend/
│   ├── src/app/
│   ├── src/components/
│   ├── src/lib/
│   ├── src/hooks/
│   ├── src/types/
│   ├── Dockerfile
│   └── package.json
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/
│   │   ├── modules/
│   │   │   ├── trucks/
│   │   │   ├── bookings/
│   │   │   ├── emergencies/
│   │   │   ├── rescue/
│   │   │   └── audit/
│   │   ├── shared/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── README.md
├── git-log.md
├── .env.example
├── .gitignore
└── package.json
```

## 4. Build Phases

### Phase 0: Repository and tool setup

- Create a public GitHub repository.
- Initialize frontend and backend TypeScript projects.
- Add strict TypeScript settings.
- Add root scripts if useful.
- Create `.gitignore` and `.env.example`.
- Start capturing original AI coding agent logs immediately.

Exit criteria:

- Both apps compile.
- Repository structure is committed.
- No secrets are committed.

### Phase 1: Database and seed data

- Define Prisma enums and models.
- Add relations, indexes, and constraints.
- Generate and apply migrations.
- Create deterministic seed data for frozen and chilled trucks.
- Seed sample shipments and allocations.

Exit criteria:

- PostgreSQL starts.
- Migrations run from an empty database.
- Seed is safe to run repeatedly or is guarded against duplicates.
- Prisma client generation succeeds.

### Phase 2: Truck and capacity services

Implement:

- List truck details.
- Create/update truck.
- Temperature zone compatibility helper.
- Capacity aggregation helper.
- Operational eligibility helper.

Important:

- Do not store a mutable `availableCapacity` number as the source of truth.
- Calculate remaining capacity from active capacity-consuming allocations.
- Include rescue reservations in capacity accounting.
- Enforce positive integer pallet quantities.

Exit criteria:

- Capacity result matches seeded allocations.
- Temperature boundary behavior is covered by tests.

### Phase 3: Booking engine

Implement booking in this order:

1. Zod request schema.
2. Stable request canonicalization and hash.
3. Idempotency key handling.
4. Candidate truck selection.
5. Transaction and sorted row locks.
6. Capacity re-read inside transaction.
7. Deterministic split allocation.
8. Booking and allocation writes.
9. Idempotency response persistence.
10. Audit event.
11. Error mapping.

Concurrency strategy:

- Use a PostgreSQL transaction.
- Lock selected truck rows using `SELECT ... FOR UPDATE`.
- Always lock truck IDs in a stable sorted order.
- Recompute active allocations after acquiring locks.
- Use a consistent lock order in booking and rescue code.
- Handle known transient transaction conflicts with bounded retry only.
- Never retry a non-idempotent external side effect. This prototype has no external dispatch side effect.

Idempotency implementation note:

- A unique constraint on the idempotency key is mandatory.
- Concurrent same-key requests must be serialized by the database uniqueness mechanism.
- The request hash must be checked before returning a prior result.
- Persist the response in the same transaction as the booking.
- Consider PostgreSQL `INSERT ... ON CONFLICT` or handling the unique violation safely. Do not rely on an in-memory Map.

Exit criteria:

- Normal booking passes.
- Split booking passes.
- Insufficient capacity leaves no partial rows.
- Same key replays.
- Same key with different payload conflicts.
- Concurrent last-slot test proves no oversell.

### Phase 4: Emergency and rescue planner

Implement:

1. Create emergency.
2. Update affected truck status under a documented policy.
3. Query active cargo allocations on the truck.
4. Generate eligible rescue candidates.
5. Reject incompatible temperature candidates before scoring.
6. Score eligible candidates deterministically.
7. Store plan and explanation snapshot.
8. Expose plan details.

Planner rules:

- A candidate must be available.
- A candidate must not be the failed truck.
- Candidate temperature zone must fully contain the shipment's required range.
- Candidate must have sufficient remaining capacity for its proposed pallet quantity.
- Route policy must be explicit.
- Score must not override eligibility.
- If complete rescue is impossible, return a clearly marked incomplete result and do not allow it to be approved as a complete rescue.
- Use deterministic local calculations. Do not call a paid LLM.

Exit criteria:

- Temperature-incompatible truck is excluded.
- Insufficient-capacity truck is excluded.
- Eligible candidates include reasons and score breakdown.
- Same input data produces same plan ordering and scores.

### Phase 5: Dispatcher approval and audit

Implement:

- Conditional state transition using `status = PENDING_APPROVAL` and expected version.
- Candidate truck row locks.
- Capacity and temperature revalidation inside transaction.
- Source allocation transfer/release and destination reservation atomically.
- Audit log writes.
- Rejection with reason.
- Conflict responses for stale or already-processed plans.

Important:

- A plan generation is only a recommendation. It must not reserve capacity unless the product design explicitly introduces temporary holds with expiry.
- Approval is the point where capacity is committed.
- Two simultaneous approvals must not produce two dispatches.
- A rescue transfer must not double-count the same pallets on source and destination trucks.

Exit criteria:

- One of two concurrent approvals succeeds.
- The other receives a conflict.
- Exactly one set of rescue allocations exists.
- Rejected plan cannot be approved.

### Phase 6: Frontend operations console

Build a compact functional UI:

1. Dashboard metrics.
2. Truck list and create/edit form.
3. Booking form and booking results.
4. Emergency list and create form.
5. Emergency detail and rescue planner.
6. Rescue plan details with approve/reject.
7. Audit log table.

Frontend implementation:

- Use TanStack Query for server state.
- Use local component state for simple UI state.
- Use React Hook Form + Zod for forms if time allows.
- Keep API types aligned with backend response contracts.
- Invalidate/refetch affected queries after mutations.
- Display conflict errors in plain language.
- Do not fake live updates. Manual refresh or query refetch is acceptable.

Exit criteria:

- User can complete the core demo workflows through the UI.
- UI shows loading, empty, success, and error states.
- All mutations call the real backend.

### Phase 7: Docker and submission readiness

- Add Dockerfile for frontend and backend.
- Add PostgreSQL service and health check.
- Ensure backend waits for database readiness.
- Run `prisma migrate deploy` during backend startup.
- Seed deterministic demo data without duplicating it.
- Configure frontend-to-backend communication correctly.
- Test from a clean Docker volume.

Required command:

```bash
docker compose up --build
```

Test procedure:

1. Stop and remove previous containers.
2. Remove the test database volume if testing a fresh install.
3. Run the exact README command.
4. Wait for health checks.
5. Open the frontend.
6. Run all demo scenarios.
7. Restart containers and confirm persisted data remains.

Do not rely on host-installed Node.js, PostgreSQL, or Prisma.

## 5. Suggested Time Budget

| Phase                               |        Time |
| ----------------------------------- | ----------: |
| Repository and setup                |      25 min |
| Prisma schema, migrations, seed     |      40 min |
| Truck and booking engine            |      90 min |
| Emergency and rescue workflow       |      75 min |
| Frontend operations console         |      65 min |
| Docker, tests, README, final checks |      45 min |
| **Total**                           | **6 hours** |

This is a focused prototype estimate. If time is lost, reduce UI polish and optional CRUD rather than removing concurrency tests or atomicity.

## 6. Testing Plan

### Unit tests

- Temperature range compatibility.
- Capacity calculation.
- Allocation distribution.
- Rescue candidate eligibility.
- Score normalization and tie-breaking.
- Request canonicalization / hash.
- State transition rules.

### Integration tests with real PostgreSQL

- Create a booking.
- Split booking across trucks.
- Roll back failed split booking.
- Replay idempotent request.
- Reject key reuse with different payload.
- Run concurrent booking requests for the last slots.
- Create emergency and inspect affected cargo.
- Generate rescue plan.
- Approve rescue plan.
- Run two approvals concurrently.
- Verify no duplicate destination reservation.

Do not use SQLite as a substitute for PostgreSQL concurrency tests. Locking and transaction behavior must be tested against the database engine used by the application.

### Core concurrency test example

Initial state:

- Truck capacity: 10.
- Active allocations: 8.
- Remaining capacity: 2.

Run two independent requests concurrently, each asking for 2 pallets.

Expected:

- Exactly one booking succeeds.
- The other fails with insufficient capacity / conflict.
- Total active allocations equal 10, never 12.
- No partial allocations remain for the failed booking.

## 7. Seed Data

Suggested demo fleet:

| Truck     | Capacity | Temperature zone | Status      |
| --------- | -------: | ---------------- | ----------- |
| TRUCK-001 |       10 | -25 to -15°C     | AVAILABLE   |
| TRUCK-002 |        8 | 2 to 8°C         | AVAILABLE   |
| TRUCK-003 |       12 | -25 to -15°C     | AVAILABLE   |
| TRUCK-004 |       10 | 2 to 8°C         | AVAILABLE   |
| TRUCK-005 |        8 | -22 to -18°C     | MAINTENANCE |

Seed data should include:

- At least one frozen shipment.
- At least one chilled shipment.
- A shipment that requires split allocation.
- A truck with nearly full capacity for concurrency demonstration.
- A truck with active cargo for emergency demonstration.
- A temperature-incompatible candidate to prove filtering.

## 8. Error Handling and Observability

- Use one typed application error class.
- Use one Express error middleware.
- Return stable error codes.
- Log request ID, route, duration, and error code.
- Do not log credentials or full sensitive payloads.
- Log transaction conflict retries.
- Include health/readiness endpoints.
- Avoid swallowing transaction errors.

## 9. AI Coding Agent Workflow

Use an incremental workflow rather than asking an agent to generate the entire repository in one prompt.

Recommended prompt sequence:

1. Read PRD, database schema, API spec, and implementation plan. Summarize assumptions and identify conflicts before coding.
2. Create repository structure and project setup only.
3. Implement Prisma schema, migrations, and seed data.
4. Implement truck and temperature domain helpers with tests.
5. Implement booking transaction, locking, idempotency, and PostgreSQL integration tests.
6. Implement emergency and local rescue planner with tests.
7. Implement approval transaction and concurrency tests.
8. Implement frontend screens and API integration.
9. Implement Docker Compose and verify clean startup.
10. Review the entire repository against the acceptance criteria. Fix issues without weakening invariants.

Agent instructions:

- Do not invent requirements.
- Do not skip tests for concurrency-critical behavior.
- Do not use in-memory state for idempotency or capacity.
- Do not use mock data as the final backend.
- Do not claim a feature works unless it has been run and verified.
- Preserve original agent logs for `git-log.md`.
- Keep all repository content in English.

## 10. Submission Checklist

- [ ] Public GitHub repository.
- [ ] TypeScript used in frontend and backend.
- [ ] Express backend.
- [ ] Next.js frontend.
- [ ] Prisma + PostgreSQL.
- [ ] Atomic split booking.
- [ ] Concurrent oversell prevention.
- [ ] Durable idempotency.
- [ ] Emergency creation.
- [ ] Local rescue planner with deterministic hard filters.
- [ ] Concurrent dispatcher approval protection.
- [ ] Audit log.
- [ ] Functional operations console.
- [ ] Real PostgreSQL integration tests.
- [ ] Docker Compose starts full application.
- [ ] README puts `docker compose up --build` at the top.
- [ ] README lists actual AI coding agents used.
- [ ] `git-log.md` contains original unmodified agent logs.
- [ ] No secrets or local `.env` files committed.
- [ ] Clean-clone test completed before submission.

## 11. Known Prototype Limitations to Disclose

- No authentication or authorization, per assignment scope.
- No real IoT ingestion or ERP integration.
- No live GPS, road routing, or traffic-aware ETA.
- Rescue scoring is a deterministic heuristic, not a trained AI model.
- No real dispatch-provider integration; approval records the prototype dispatch state.
- Single PostgreSQL database and modular monolith deployment.
