# Template: backend tests

Place unit tests in `backend/tests/unit/` and real PostgreSQL integration tests in `backend/tests/integration/`.

## Unit test skeleton

```ts
import { describe, expect, it } from "vitest";
import { temperatureFits } from "../src/features/trucks/trucks.service.js";

describe("truck temperature compatibility", () => {
  it("accepts a zone that contains the required range", () => {
    expect(temperatureFits({ minTemp: -25, maxTemp: -15 }, { minTemp: -22, maxTemp: -18 })).toBe(true);
  });

  it.todo("rejects an incompatible zone");
});
```

Cover unit logic for: temperature compatibility, capacity calculation, allocation distribution, planner eligibility/scoring/tie-breaks, canonical request hashing, state transitions, error/pagination/idempotency helpers.

## Integration test skeleton (real PostgreSQL)

```ts
import { describe, expect, it } from "vitest";
import { prisma } from "../src/bootstrap/database.js";

describe("booking concurrency", () => {
  it.todo("allows exactly one of two concurrent last-slot bookings");

  it("connects to the test PostgreSQL database", async () => {
    const result = await prisma.$queryRaw`SELECT 1 as ok`;
    expect(result).toBeDefined();
  });
});
```

Integration tests must run against the real PostgreSQL test database configured for the backend (never SQLite, never mocks for concurrency/locking/transaction behavior). Reset or isolate test data deterministically; clean up in `afterEach`/`afterAll`; do not rely on production seed side effects without arrangement.

Required integration coverage:

- Create booking; split booking across trucks; insufficient capacity rollback leaves no booking/allocation.
- Idempotency replay same key+payload; key reuse with different payload `409 IDEMPOTENCY_KEY_REUSED`; concurrent same-key creates one booking.
- Concurrent last-slot booking: one succeeds, other conflict, total active allocations never exceeds capacity.
- Emergency creation + affected cargo; rescue eligibility filters exclude incompatible/insufficient/failed trucks; same input -> same ordering/scores; incomplete plan marked incomplete.
- Two concurrent approvals for same `PENDING_APPROVAL` plan: one success, one `409 RESCUE_PLAN_ALREADY_PROCESSED`, exactly one rescue allocation/dispatch; retry does not duplicate dispatch.
- Rejection only pending plan; audit rows written; database constraints/indexes hold.

## Commands and rules

```bash
cd backend
pnpm typecheck
pnpm test
pnpm test:unit
pnpm test:integration
pnpm build
```

- Test files match existing patterns (`*.test.ts` in `backend/tests/...`); keep tests readable, one behavior per test.
- Avoid network/external calls; mock external side effects only where they do not cover DB transactions; concurrency tests must hit PostgreSQL.
- Use typed fixtures matching `skills/api-spec-writer/API.md`; no `any`.
- Do not claim feature works unless tests/build actually ran and passed; record commands/results in handoff.
- For debugging failing tests, use `skills/debugging-writer/DEBUGGING.md`; never bypass typecheck/tests with destructive shortcuts.
