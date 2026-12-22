# Backend feature checklist

Use this before considering any API feature done. Read `backend/skill-docs/README.md`, `rules/scoped/backend.md`, and the feature sections in `skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md` first.

## API contract

- [ ] Endpoint paths/methods match `skills/api-spec-writer/API.md` and router mounted under `/api` (health at root too).
- [ ] Success response uses `{ data, meta? }` via `sendSuccess`; errors use `{ error: { code, message, details } }` via one error middleware.
- [ ] Correct HTTP status (200 read/action, 201 create, 400 validation, 404 not found, 409 conflict, 422 business rule, 500 internal, 503 dependency unavailable).
- [ ] Only documented error codes used (`VALIDATION_ERROR`, `IDEMPOTENCY_KEY_REQUIRED`, `NOT_FOUND`, `IDEMPOTENCY_KEY_REUSED`, `INSUFFICIENT_CAPACITY`, `CAPACITY_CHANGED_RETRY`, `SHIPMENT_ALREADY_BOOKED`, `RESCUE_PLAN_ALREADY_PROCESSED`, `RESCUE_CAPACITY_CHANGED`, `TRUCK_NOT_ELIGIBLE`, `NO_TEMPERATURE_COMPATIBLE_TRUCK`, `INTERNAL_ERROR`, `DATABASE_UNAVAILABLE`; `NOT_IMPLEMENTED` scaffold-only).
- [ ] Controller thin: Zod parse → service call → envelope; no business logic/Prisma in controller.
- [ ] Zod schemas strict; UUID params; positive integer pallets; finite temps `min <= max`; bounded pagination max 100; non-empty length-limited strings; reject unknown fields where practical.

## Data and invariants

- [ ] Capacity derived from active `BookingAllocation` rows + active rescue reservations inside transaction; no stored `availableCapacity`.
- [ ] Booking: candidate selection deterministic; all-or-nothing allocation; transaction + sorted truck ID locks `FOR UPDATE`; re-read status/temp/capacity after locks; no partial booking rows on rollback.
- [ ] Idempotency: required header; unique key + canonical request hash in DB; same key+same payload replays stored result; different payload `409 IDEMPOTENCY_KEY_REUSED`; concurrent same-key never duplicates; response stored in same transaction.
- [ ] Booking confirmation email: sent only after a newly created `CONFIRMED` booking commits; best-effort, no retry, no resend on idempotent replay, no email on rollback/PATCH/cancel/delete/seed.
- [ ] Rescue dispatch email: sent only after a complete plan transitions to `DISPATCHED` and commits; best-effort, no retry, no email on rejected/incomplete/failed/duplicate/concurrent-losing requests or retries.
- [ ] Emergency: atomic emergency + truck status policy + affected cargo lookup + audit; cooling failure -> `OUT_OF_SERVICE`; breach policy explicit; failed truck never rescue candidate.
- [ ] Rescue planner: stage A eligibility filters first; stage B deterministic scoring (distance 40, eta 30, capacity fit 20, route compatibility 10); weights centralized; missing location/ETA documented neutral policy + limitation; rejected reasons; incomplete plan marked and not approvable as complete.
- [ ] Approval: conditional `PENDING_APPROVAL` + `version = expectedVersion`; sorted locks; revalidate status/temp/capacity inside transaction; release/transfer source and create destination reservations without double-counting; concurrent approvals one success + one `409`; no duplicate dispatch on retry.
- [ ] Rejection only pending plan; reason/dispatcher/timestamp/audit recorded.
- [ ] Audit append-only for all required mutations; no secrets/personal data.
- [ ] No auth added; no payments/Kafka/message queue/microservices/paid AI; no external notification provider beyond the best-effort local MailHog booking-confirmation and rescue-dispatch emails.

## Security and errors

- [ ] Never expose stack traces, SQL, secrets or raw DB errors; structured logging with `LOG_LEVEL`; no credentials/sensitive payload logs.
- [ ] Never trust client-supplied capacity, totals, scores, eligibility or allocations; recompute server-side.
- [ ] Parameterized Prisma queries; `.env` ignored (never committed/pushed); `.env.example` only safe placeholders.
- [ ] Health endpoints working; database unavailable -> `503 DATABASE_UNAVAILABLE`; transactions rollback cleanly.

## Tests and verification

- [ ] Unit tests added for domain helpers/validation/planner/allocation/hashing/state transitions and booking/rescue dispatch mail formatting/send/fallback.
- [ ] Integration tests against real PostgreSQL for split booking, rollback, idempotency replay/reuse, concurrent last-slot, booking confirmation email delivery/failure/dedup, emergency, rescue planning, concurrent approvals, rescue dispatch email delivery/failure/dedup, duplicate reservation prevention.
- [ ] `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm build` pass in `backend/` (`pnpm check` covers typecheck + format:check + test, not build).
- [ ] Seed deterministic/idempotent; migration applies from empty DB.
- [ ] Updated docs/status/checklists where contract/behavior changed; report actual commands/results.
- [ ] Debugging follow-up uses `skills/debugging-writer/DEBUGGING.md` playbook and `skills/testing-writer/TESTING.md`; never bypass checks.
