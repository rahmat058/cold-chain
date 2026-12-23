# Integration tests

Real PostgreSQL integration tests (transactions, locking, idempotency, rollback and concurrency) run with `NODE_ENV=test`, which loads the ignored `backend/.env.test` (falling back to validated defaults when absent). Do not use SQLite, in-memory state or mocks as a substitute for these tests.

Suites in this folder:

- `trucks.test.ts` — truck create/update/list/filter, nullable route and coordinate fields, derived capacity, dashboard totals, transactional truck deletion cascade and audit history.
- `bookings.test.ts` — deterministic split allocation, derived capacity, rollback on insufficient capacity and forced mid-transaction failure, durable idempotency replay/reuse, concurrent same-key and last-slot requests, booking edit reallocation and rollback, cancellation, and concurrent booking stress cases.
- `bookingMail.test.ts` — best-effort booking-confirmation email on newly committed `CONFIRMED` bookings, no mail on rollback/replay/key reuse, failure isolation and one send for concurrent same-key requests.
- `rescueMail.test.ts` — best-effort rescue-dispatch email only after a complete plan is approved and dispatched, no mail on retries, failed/incomplete approvals or rejections, failure isolation and one send for concurrent approvals.
- `emergencies.test.ts` — emergency deletion cascade (emergency with rescue plans and allocations) and rescue-plan deletion leaving the emergency intact.
- `rescue.test.ts` — emergency creation and truck-status policy, report editing, deterministic two-stage planning, approval/rejection, concurrent approvals, capacity revalidation, incomplete plans, affected-cargo snapshot preservation and duplicate-reservation prevention.
- `search.test.ts` — case-insensitive global search across trucks, bookings, emergencies, rescue plans and locations, query validation and deterministic per-group caps.
- `cache.test.ts` — Redis response-cache middleware with a fake cache client against real PostgreSQL: `X-Cache` HIT/MISS/BYPASS, version invalidation after successful mutations, validation errors never cached and failed mutations never invalidate, and bypass when no cache client is available.
- `helpers.ts` — shared database reset, truck/cargo fixtures, booking payload builder and audit query helpers.

Run them from `backend/` with `pnpm test` or `pnpm test:integration` against a running PostgreSQL instance.
