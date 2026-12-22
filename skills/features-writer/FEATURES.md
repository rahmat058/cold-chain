# ColdChain Pro — Feature Build Guide (skills/features-writer/FEATURES.md)

> Step-by-step feature guide derived from `skills/prd-writer/PRD.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, `skills/agents-writer/AGENTS.md`, `skills/plan-writer/PLAN.md`, and `skills/setup-guide-writer/SETUP.md`.
> No full implementation code here — only scope, structure, steps and checklists.
> Current status: backend feature APIs are implemented and verified against PostgreSQL; frontend domain services are aligned with the API contract. All FR-08 operations console screens are wired to the real backend, including the local triage assistant panel and editable emergency/booking Idempotency-Key inputs. Read-only `/api` GET responses are cached in Redis Stack with version invalidation and a RedisInsight dashboard; newly created bookings send a best-effort local MailHog confirmation email and approved complete rescue plans send a best-effort local MailHog dispatch email; the landing page and dashboard follow the root HTML mockups `landing.html` and `dashboard.html`, the dashboard chart uses Recharts, and the deterministic seed populates every table.

## 1. Feature Map and Dependencies

| ID   | Feature                                                                                              | Priority | Est. effort | Depends on                               | Backend module                                                                 | Frontend surface                                       |
| ---- | ---------------------------------------------------------------------------------------------------- | -------- | ----------- | ---------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------ |
| F-01 | Truck management and derived capacity                                                                | High     | 25 min      | F-02 shared primitives                   | `backend/src/features/trucks/`                                                 | Trucks list + create/edit                              |
| F-02 | Shared backend primitives (envelopes, errors, validation, pagination, idempotency hash, Redis cache) | High     | 15 min      | —                                        | `backend/src/shared/`, `bootstrap/`                                            | Error handling in services, cache hit/miss behavior    |
| F-03 | Atomic split booking engine                                                                          | High     | 40 min      | F-01, F-02                               | `backend/src/features/bookings/`                                               | Bookings list + booking form                           |
| F-04 | Durable idempotent booking and emergency requests                                                    | High     | 20 min      | F-02, F-03                               | `backend/src/features/bookings/`, `emergencies/`, `shared/idempotencyStore.ts` | Booking and emergency create forms/conflict handling   |
| F-05 | Emergency creation + affected cargo                                                                  | High     | 25 min      | F-01, F-03                               | `backend/src/features/emergencies/`                                            | Emergencies list + create + detail                     |
| F-06 | Deterministic rescue planner + local AI-assisted triage boundary                                     | High     | 30 min      | F-01, F-05                               | `backend/src/features/rescue/`                                                 | Emergency detail generation + plan detail triage panel |
| F-07 | Conflict-safe rescue approval/rejection                                                              | High     | 20 min      | F-04, F-06                               | `backend/src/features/rescue/`                                                 | Plan detail approve/reject                             |
| F-08 | Append-only audit trail                                                                              | High     | 10 min      | F-02                                     | `backend/src/features/audit/`                                                  | Audit log list                                         |
| F-09 | Dashboard overview KPIs                                                                              | Medium   | 10 min      | F-01, F-03, F-05, F-06                   | `backend/src/features/dashboard/`                                              | Dashboard overview                                     |
| F-10 | Operations console screens (all screens)                                                             | High     | 65 min      | F-01, F-03, F-05, F-06, F-07, F-08, F-09 | —                                                                              | All operations pages/shell                             |
| F-11 | Health and readiness                                                                                 | High     | 10 min      | F-02                                     | `backend/src/features/health/`                                                 | Service monitoring                                     |

Dependency order: F-02 -> F-01 -> F-03 -> F-04 -> F-05 -> F-06 -> F-07 -> F-08 -> F-09; F-10 wires screens as contracts stabilize; F-11 already scaffolded and must remain green.

## 2. F-01 Truck management and capacity

**Scope:** List trucks with status/route/capacity/location/temperature zones, create trucks, edit approved fields/status, and view derived allocated/remaining pallet capacity. Actions write audit events.

**Backend steps:**

1. Validation (`trucks.validation.ts`): Zod schemas; `truckNumber` non-empty length-limited unique, `totalCapacity` positive integer, status enum (`AVAILABLE | IN_TRANSIT | OUT_OF_SERVICE | MAINTENANCE`), origin/destination strings, latitude -90..90, longitude -180..180, `temperatureZones` array with finite `minTemp <= maxTemp`.
2. Model (`trucks.model.ts`): Prisma queries for list/detail/create/update with temperature zones; capacity aggregation query summing active `BookingAllocation` rows plus active rescue reservations.
3. Service (`trucks.service.ts`):
   - list/detail compute `allocatedPallets` and `availablePallets`;
   - create checks unique truck number and persists zones;
   - patch validates capacity cannot drop below allocated, preserves allocations on status changes, writes audit events;
   - consistent business-rule errors (`TRUCK_NOT_ELIGIBLE` etc.).
4. Controller/router: thin handlers calling service; bounded pagination (`page`, `limit`) and filters (`status`, `search`, `page`, `limit`); standard envelopes.

**API endpoints (from `skills/api-spec-writer/API.md`):** `GET /api/trucks`, `GET /api/trucks/:truckId`, `POST /api/trucks`, `PATCH /api/trucks/:truckId`.

**Database:** `Truck`, `TruckTemperatureZone`, active `BookingAllocation`/rescue reservations; indexes on `Truck.status`, `TruckTemperatureZone.truckId`.

**Frontend:**

- Trucks list screen with search/status filter, table (truck number, status, temp zones, origin -> destination, allocated/available capacity), loading/empty/error states, create action.
- Truck create/edit form with validation errors, pending disable state, success refresh (TanStack Query invalidation). Use service layer (`services/trucks/`) -> HTTP service; no direct HTTP in components. Use existing design tokens/components; register new components in `frontend/skill-docs/04-components.md`.

**UI reference:** `frontend/skill-docs/design-system-writer/DESIGN.md` — `8. Navigation and Page Layouts` (trucks table, forms, chips, status colors with labels/icons).

**Testing checklist:**

- Unit: unique truck number, positive capacity, temperature range validation, availability rules, capacity aggregation with active/released allocations and rescue reservations.
- Integration: create/update truck, capacity reduction below allocated rejected, status change preserves allocations, audit rows written.
- UI: loading/empty/error/form validation/pending states; keyboard focus; accessible labels.

**User flow:** Open Trucks -> list shows seeded fleet with TRUCK-001 at 8/10 allocated -> create TRUCK-006 -> edit status/route -> capacity remains derived from actual allocations.

## 3. F-02 Shared backend primitives

**Scope:** Shared error handling, success envelope, async wrapper, bounded pagination, idempotency canonical hash/helpers, Redis cache helper/middleware, best-effort mail client seam, request extraction, bootstrap env/logger/database/Redis/mailer/shutdown.

**Steps:** Keep `AppError` + `errorHandler` + `notFoundHandler` in `src/shared/error.ts`; success `{ data, meta? }` in `http.ts`; `asyncHandler`; pagination defaults 1/20 max 100; canonical request normalization/hash in `idempotency.ts` (stable key ordering, normalized strings); Redis cache helper in `src/shared/cache.ts` (TTL JSON cache, shared version key `coldchain:cache:version`, invalidation, ping/fallback) and `src/bootstrap/redis.ts` (client connect/disconnect/readiness, degrade to bypass when unavailable); mail client seam in `src/shared/mail.ts` and nodemailer transport in `src/bootstrap/mail.ts` (`MAIL_ENABLED`, `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`, `BOOKING_CONFIRMATION_TO`; errors logged and never thrown/retried); validation error mapping to `VALIDATION_ERROR`; never expose stack/SQL/DB errors.

**Caching behavior:** Read-only `/api` GET responses (except `/api/health*`) are cache-aside in Redis Stack: `X-Cache: HIT|MISS|BYPASS`, default TTL from `REDIS_CACHE_TTL_SECONDS=60`, versioned keys `coldchain:cache:v<version>:http:<url>`; successful mutations increment the version before responding; errors are never cached; `/api` responses still send `Cache-Control: no-store` so browsers don't locally cache. Redis never serves authoritative capacity/idempotency/rescue checks. RedisInsight provides a dashboard at `http://localhost:8001`.

**Testing checklist:** unit tests for error envelope shapes/status codes, pagination bounds, idempotency canonical hash stability (different property order -> same hash; different payload -> different hash), cache get/set/version/TTL/fallback; integration tests for cache HIT/MISS and mutation invalidation. Existing tests under `backend/tests/unit/` cover health, idempotency, pagination and cache — extend rather than duplicate.

## 4. F-03 Atomic split booking engine

**Scope:** `POST /api/bookings` validates shipment, selects eligible trucks, locks rows in stable sorted ID order, recomputes capacity, allocates all pallets deterministically across one or more trucks, persists booking + allocations in one transaction, or rejects with zero changes. After a newly created `CONFIRMED` booking commits, send a best-effort plain-text confirmation email through local MailHog (`bookings.mail.ts`); failures are logged, never retried, and replays never resend.

**Backend steps:**

1. Validation: `shipment.reference` non-empty length-limited, `palletCount` positive integer, finite temperatures `min <= max`, origin/destination non-empty, urgency enum, optional ISO delivery deadline; reject unknown fields.
2. Eligibility/candidate selection: trucks `AVAILABLE`, temperature zone fully contains shipment required range, route preference (route-compatible first; deterministic tie-break by remaining capacity descending then stable truck ID). Route policy must be documented and consistent.
3. Transaction service: begin transaction; lock candidate truck rows in sorted ID order (`SELECT ... FOR UPDATE`); re-read status/temperature/capacity; compute deterministic split; ensure total covered exactly equals `palletCount`; create Shipment/Booking/BookingAllocation (status ACTIVE) rows; update shipment status; write audit event; commit. On insufficiency: rollback with no booking/allocation rows; error `409 INSUFFICIENT_CAPACITY` (and `422 NO_TEMPERATURE_COMPATIBLE_TRUCK` when no compatible truck exists; `409 SHIPMENT_ALREADY_BOOKED` if active booking exists).
4. Query endpoints: `GET /api/bookings` (filters `status`, `shipmentReference`, page/limit), `GET /api/bookings/:bookingId` (shipment + allocations), `POST /api/bookings/:bookingId/cancel` (one transaction releases active allocations; idempotent/clear already-cancelled; audit event).
5. Confirmation email hook: return `{ response, created }` from the booking transaction; only when `created` is true after commit, call `sendBookingConfirmationEmail(input, response)` (best-effort, ignored failure, no retry, response envelope unchanged). Idempotent replays, conflicts, rollbacks, `PATCH`, cancel, delete and seed paths never send mail.

**Database:** `Shipment`, `Booking`, `BookingAllocation` (active capacity ledger), `IdempotencyRecord`, `AuditLog`. No `availableCapacity` field. Indexes per `skills/backend-writer/DATABASE.md`.

**API endpoints:** `POST /api/bookings`, `GET /api/bookings`, `GET /api/bookings/:bookingId`, `POST /api/bookings/:bookingId/cancel`.

**Frontend:** Bookings list/filter, booking form with shipment fields + idempotency key, submit pending state, display allocations (truck numbers and pallet counts, `totalAllocated`), conflict alerts in plain language, cancel confirmation; refresh booking/truck capacity queries after mutation.

**UI reference:** `frontend/skill-docs/design-system-writer/DESIGN.md` — `8. Navigation and Page Layouts` for booking form/list, forms/alerts/tables.

**Testing checklist:**

- Unit: allocation distribution ordering/tie-break; temperature compatibility boundaries; capacity aggregation; canonical hash; booking confirmation message formatting and `sendMail` fallback/warning behavior.
- Integration (real PostgreSQL): normal booking; split booking (4+2 style); insufficient capacity rollback; concurrent last-slot booking; cancel releases correctly; no capacity exceeded; booking confirmation email sent once for new bookings, never on idempotent replay/rollback/conflict, mail failure still returns `201` without retry.
- UI: loading/empty/error/pending/conflict/success; no fake success; keyboard/accessible controls.

**User flow:** Book `SHIP-SEED-1003` (6 frozen pallets, -22..-18°C, Dhaka -> Khulna) -> get split allocations -> cancel -> capacity restored.

## 5. F-04 Durable idempotent booking requests

**Scope:** `POST /api/bookings` requires `Idempotency-Key`; durable DB idempotency protects retries and concurrent duplicate requests.

**Steps:**

1. Require non-empty length-limited `Idempotency-Key`; missing -> `400 IDEMPOTENCY_KEY_REQUIRED`.
2. Validate payload and compute canonical request hash (stable normalized representation; no raw JSON property order; normalize strings).
3. Inside the booking transaction, insert/check `IdempotencyRecord` (scoped `(scope, key)` unique; emergency creation uses the same store with `scope = EMERGENCY`):
   - same key + same hash: replay stored response/status, create no new booking;
   - same key + different hash: `409 IDEMPOTENCY_KEY_REUSED` and audit conflict;
   - concurrent same key: database unique constraint/serialization ensures one logical operation, never two bookings; other waits/replays or receives documented retryable conflict;
   - persist stored response in the same transaction as booking/allocation creation; never in-memory map; durable across process restart.
4. Handle unique violation safely without leaking DB errors.

**Database:** `IdempotencyRecord` (`scope` + `key` unique, `requestHash`, `status`, `response` JSON). Unique constraint mandatory. Booking requests use `scope = BOOKING`; emergency creation uses `scope = EMERGENCY`.

**Testing checklist:**

- Unit: canonical hash same hash for reordered fields, different hash for changed values.
- Integration (real PostgreSQL): replay returns original result with one booking row; key reuse with different payload returns `409`; concurrent same-key requests create one booking; restart persistence; idempotency conflict audit event.
- UI: same form re-submission doesn't duplicate booking display; conflict message plain language.

## 6. F-05 Emergency creation and affected cargo

**Scope:** `POST /api/emergencies` creates a disruption record for a truck, applies documented status policy, identifies affected active cargo, writes audit events, and requires `Idempotency-Key` (`scope = EMERGENCY`) so retried IoT/alert requests replay the stored response or return `409 IDEMPOTENCY_KEY_REUSED`.

**Backend steps:**

1. Zod validation: `truckId` UUID, `type` (`COOLING_FAILURE | TEMPERATURE_BREACH`), `severity` (`LOW | MEDIUM | HIGH | CRITICAL`), `description` non-empty length-limited, `observedTemp` optional finite Celsius; truck must exist (`404`). Missing/too-long `Idempotency-Key` -> `400`.
2. Transaction: claim scoped `IdempotencyRecord` (`EMERGENCY`) — replay same key+hash/stored response; different hash -> `409 IDEMPOTENCY_KEY_REUSED` + conflict audit; concurrent same-key requests create one emergency. For a new claim persist `Emergency` (`DETECTED`); apply truck status policy — `COOLING_FAILURE` -> `OUT_OF_SERVICE`; `TEMPERATURE_BREACH` uses explicit documented policy; find active allocations on truck -> affected shipments and pallet quantities; write audit events; store response; commit.
3. Response includes emergency and `affectedShipments` (shipmentId, reference, affectedPallets, requiredMinTemp, requiredMaxTemp).
4. Queries: `GET /api/emergencies` filters status/severity/type + pagination; `GET /api/emergencies/:emergencyId` returns emergency, affected cargo and rescue plans; `PATCH /api/emergencies/:emergencyId` updates editable report fields (`severity`, `description`, `observedTemp`, `null` clears reading) under a row lock with an `EMERGENCY_UPDATED` audit event — truck, type and status stay fixed.
5. Hard rule: truck with unresolved cooling failure is never a rescue candidate.

**Database:** `Emergency`, `Truck`, `BookingAllocation`, `Shipment`, `AuditLog`.

**API endpoints:** `POST /api/emergencies`, `GET /api/emergencies`, `GET /api/emergencies/:emergencyId`, `PATCH /api/emergencies/:emergencyId`.

**Frontend:** Emergencies list with filters; create form (truck selector, type, severity, description, observedTemp) and edit form (editable severity, observed temperature, description with truck/type read-only); pending state; success shows affected cargo; emergency detail shows report details, affected shipments, rescue planning panel and plan history; loading/empty/error states.

**UI reference:** `frontend/skill-docs/design-system-writer/DESIGN.md` alerts/severity, tables, forms, emergency detail layout.

**Testing checklist:**

- Unit: policy mapping for emergency types, severity/type validation, input rejection.
- Integration (real PostgreSQL): creation atomicity, truck status change, affected shipments matched to active allocations, audit entries; truck out-of-service excluded from rescue candidates.
- UI: validation and error states; no success on failure.

**User flow:** Choose TRUCK-001 (carrying SHIP-SEED-1001) -> create `COOLING_FAILURE` CRITICAL -> truck becomes OUT_OF_SERVICE -> detail shows affected pallets.

## 7. F-06 Deterministic rescue planner

**Scope:** `POST /api/emergencies/:emergencyId/plan` generates a local deterministic recommendation (`heuristic-v1`; no capacity reservation, no dispatch) plus a local offline rule-based AI-assisted triage summary (`rescue.triage.ts`, `local-heuristic` / `local-triage-v1`). The assistant is advisory only and cannot override deterministic eligibility, capacity, weights, ordering, proposed pallets or completeness; no LLM/paid API is used.

**Backend steps:**

1. Keep weights/version in one module: `backend/src/features/rescue/rescue.planner.ts` — `PLANNER_VERSION = "heuristic-v1"`, `PLANNER_WEIGHTS = { distance: 40, eta: 30, capacityFit: 20, routeCompatibility: 10 }`.
2. Stage A hard filters (in order; record rejection reasons): candidate `AVAILABLE`; candidate != affected truck; temperature zone fully covers shipment required range; sufficient remaining capacity for proposed transfer; explicit route policy; not already committed to an incompatible operation.
3. Stage B scoring only on eligible candidates: normalize distance/eta/capacityFit/routeCompatibility factors to 0–100; weighted sum; deterministic tie-breaks; missing location/ETA uses documented neutral policy and exposes limitation in response.
4. Allocate proposed pallets per affected shipment; compute completeness (`complete` flag); if full cargo cannot be covered mark incomplete and block approval as complete.
5. Persist `RescuePlan` (`PENDING_APPROVAL`, version, `plannerVersion`, explanation JSON with candidates/rejected/score breakdowns/limitations/completeness) and `RescueAllocation` rows (`PROPOSED`, linked `shipmentId`, optional `sourceAllocationId`); no capacity reserved at planning.
6. Endpoints: `POST /api/emergencies/:emergencyId/plan`, `GET /api/emergencies/:emergencyId/plans`, `GET /api/rescue-plans/:rescuePlanId`. Strategy input defaults to `BALANCED`; do not accept arbitrary weights from caller.
7. Audit event for plan generation; deterministic same input -> same ordering/scores.

**Database:** `RescuePlan`, `RescueAllocation`, `Emergency`, `Truck`, `Shipment`, `BookingAllocation`.

**Frontend:** Emergency detail generate-plan action; rescue plan detail screen showing plan status/version/plannerVersion, completeness warning, local AI-assisted triage assistant panel (provider/version, recommendation badge, summary, risk flags, candidate notes, deterministic guardrail), eligible candidates (proposed pallets, score, breakdown, reasons, recommended/eligible visual state), rejected candidates with reasons, limitations; loading/empty/error states; generate pending state.

**UI reference:** `frontend/skill-docs/design-system-writer/DESIGN.md` rescue planner distinction (recommended/eligible/requires approval/blocked) and plan detail layout.

**Testing checklist:**

- Unit: temperature containment boundaries, status exclusions, failed-truck exclusion, capacity insufficiency, score normalization/weights, deterministic tie-break order, missing-data neutral policy, incomplete detection.
- Integration (real PostgreSQL): emergency with active cargo -> plan includes only compatible sufficient-capacity trucks; plan persistence and explanation snapshot; same seed -> same ordering/scores; no capacity changes during planning.
- UI: reasons/limitations/completeness clearly displayed with label+icon.

**User flow:** Create cooling failure -> emergency detail -> generate plan -> plan detail shows eligible/rejected candidates with rationale and score breakdown.

## 8. F-07 Conflict-safe rescue approval and rejection

**Scope:** Dispatcher approves or rejects a pending plan; one concurrent decision wins; no duplicate dispatch or double-counted pallets. After a complete plan transitions to `DISPATCHED` and commits, send a best-effort plain-text dispatch email through local MailHog (`rescue.mail.ts`); failures are logged, never retried, and rejected/failed/duplicate requests send no email.

**Backend steps:**

1. Approval request validation: `expectedVersion` positive integer, `dispatcher` non-empty label.
2. Transaction:
   - conditional transition where `status = PENDING_APPROVAL` and `version = expectedVersion`; if affected rows != 1 -> `409 RESCUE_PLAN_ALREADY_PROCESSED`;
   - reject approval of incomplete plan;
   - lock all candidate trucks in sorted ID order (`SELECT ... FOR UPDATE`);
   - revalidate candidate status/temperature/capacity inside transaction; changed capacity -> `409 RESCUE_CAPACITY_CHANGED`;
   - atomically create destination rescue reservations (`RESERVED`/`DISPATCHED` per state machine) and transfer/release matching source `BookingAllocation` quantity without double counting; link `sourceAllocationId`;
   - update plan/emergency state consistently (`PENDING_APPROVAL` -> `APPROVED` -> `DISPATCHED`);
   - write audit events; commit.
   - After commit, call `sendRescueDispatchEmail` for the dispatched plan (best-effort; failures never fail or retry approval; rejected/failed/duplicate requests send none).
   - Approval retry/replay must not create duplicate dispatch or duplicate reservations.
3. Rejection: validate `expectedVersion`, `dispatcher`, required `reason`; only pending plan; conditional transition to `REJECTED`; record dispatcher label/reason/timestamp; write audit event; rejected plans cannot later be approved.
4. Conflict responses documented: `409 RESCUE_PLAN_ALREADY_PROCESSED`, `409 RESCUE_CAPACITY_CHANGED`.

**Database:** `RescuePlan` (`version`, `approvedBy`, `decisionReason`), `RescueAllocation` (`sourceAllocationId`, status), `BookingAllocation` transfer/release, `Emergency` state, `AuditLog`; consistent lock order shared with booking.

**API endpoints:** `POST /api/rescue-plans/:rescuePlanId/approve`, `POST /api/rescue-plans/:rescuePlanId/reject`.

**Frontend:** Rescue plan detail approve/reject actions with confirmation, pending disable state, required reject reason, plain-language conflict alerts, refresh plan/emergency/trucks queries after decision; reserve does not fake success.

**Testing checklist:**

- Unit: state transition rules, incomplete plan block, version check mapping.
- Integration (real PostgreSQL): approval creates destination reservations and releases/transfers source once; two concurrent approvals -> one success + one `409 RESCUE_PLAN_ALREADY_PROCESSED`; approval retry no duplicate dispatch and no duplicate rescue-dispatch email; capacity change conflict; rejected/incomplete approval sends no mail; rescue dispatch email sent once on committed dispatch, failure isolation without retry, and one send for concurrent approvals; rejected plan cannot be approved; audit entries; total active allocations never double count.
- UI: pending/reject reason/conflict/success states; accessible controls.

**User flow:** Open pending plan -> approve -> plan becomes `DISPATCHED`, capacity updated, audit event written. Second concurrent dispatcher receives `409 RESCUE_PLAN_ALREADY_PROCESSED`.

## 9. F-08 Append-only audit trail

**Scope:** Record significant business actions with actor, action, entity type/id, structured metadata, timestamp; never secrets/personal data.

**Events:** truck created/updated/status changed; booking created/cancelled; allocation created/released; emergency created/status changed; rescue plan generated/approved/rejected/dispatched; idempotency conflict where appropriate.

**Backend steps:** `audit.model.ts` insert/list queries; `audit.service.ts` append-only write helper; `audit.controller.ts`/`audit.validation.ts` filters (`entityType`, `entityId`, `action`, `from`, `to`, `page`, `limit`) and response; ensure no update/delete endpoint; application code only appends. Actor label `system` or dispatcher input.

**API:** `GET /api/audit-logs`.

**Frontend:** Audit log list with filter bar and paginated table (actor, action, entityType/entityId, metadata summary, createdAt); loading/empty/error/filled states.

**Testing checklist:** integration checks each feature writes expected audit action; filters/pagination work; metadata contains no secrets; append-only behavior (no update/delete API).

## 10. F-09 Dashboard overview

**Scope:** `GET /api/dashboard/overview` returns `totalTrucks`, `availableTrucks`, `activeBookings`, `activeEmergencies`, `pendingRescuePlans`, `totalPalletCapacity`, `allocatedPallets`, `availablePallets`; all derived from database state, never hardcoded.

**Backend steps:** `dashboard.model.ts` aggregate queries; `dashboard.service.ts` compose metrics using capacity helper; controller/router thin. Ensure numbers match truck capacity endpoint ledger.

**Frontend:** Dashboard overview page with KPI cards (label/value/units) from `services/dashboard`, loading/empty/error/filled states, links/nav to sections. Existing operations dashboard service/component are the starting point; keep real API in final state.

**Testing checklist:** metrics match seeded DB; reflect booking/emergency mutations; capacity totals consistent; no hardcoded values.

## 11. F-10 Frontend operations console (integration across features)

**Scope:** All required screens per `skills/prd-writer/PRD.md` FR-08 and `frontend/skill-docs/design-system-writer/DESIGN.md` — `8. Navigation and Page Layouts`, wired to the real backend.

**Screens and route/section mapping:**

1. Dashboard overview.
2. Trucks list + create/edit form.
3. Bookings list + booking form.
4. Emergencies list + create form (Idempotency-Key).
5. Emergency detail with affected cargo + rescue plan generation.
6. Rescue plan detail with candidates, local triage assistant + approve/reject actions.
7. Audit log list.
   No login/signup/auth screens.

**Implementation steps (frontend conventions):**

- Follow `frontend/skill-docs/01-architecture.md`: layer direction `styles/tokens -> atoms -> molecules -> organisms -> templates -> pages`; lowercase layer folders; PascalCase component folders; barrels and `@/` alias.
- Components/pages never call HTTP; use page `X.Services.ts` -> `services/<domain>/<domain>.service.ts` -> `services/http/http.service.ts`; keep API types aligned with backend contracts.
- Use TanStack Query for server state; invalidate/refetch affected queries after mutations; local state for form input.
- Use Tailwind CSS v4 token utilities only (no `*.module.css` files, no arbitrary hex/spacing); 4px spacing scale; `cn()` for conditional classes; reusable components; register new components/services/pages in `frontend/skill-docs/04-components.md`, `06-services.md`, `11-roadmap.md` in same change.
- Handle loading/empty/error/pending/conflict/success states on every screen; disable buttons while pending; show conflict messages plainly; never fake success.
- Accessibility: semantic markup, visible focus, labels, `alt`, accessible names on icon-only buttons, status label/icon not color alone, reduced motion.
- Ensure each screen is lazy-loadable/isolated; no page imports another page; no React in services/utils/store.

**UI refs:** `frontend/skill-docs/design-system-writer/DESIGN.md` — `7. Reusable UI Components` through `10. Accessibility Requirements`; `frontend/skill-docs/04-components.md` existing registry; `frontend/skill-docs/06-services.md`.

**Testing checklist per screen:** render loading/empty/error/filled; form validation and pending disable; mutation success refreshes data; conflict error displayed; keyboard navigation/focus; responsive breakpoints; no color-only status; review `frontend/skill-docs/13-review-checklist.md`; `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`.

**User flows:** End-to-end demo flows A–G from `skills/prd-writer/PRD.md` — `12. Demo Scenarios (Acceptance)` — exercised through the UI against the real APIs and backend integration/stress tests.

## 12. F-11 Health and readiness

**Scope:** `GET /health`, `GET /api/health`, `GET /health/ready` remain working throughout. Ready checks PostgreSQL connectivity via bootstrap database helper and reports `redis: "up" | "down"`; returns `503 DATABASE_UNAVAILABLE` when DB unavailable. Redis unavailability does not fail readiness — reads bypass the cache to PostgreSQL. Verify after every backend change.

## 13. Cross-Feature Testing and Done Criteria

- Unit tests for temperature compatibility, capacity calculation, allocation distribution, planner eligibility/scoring/tie-breaks, local triage assistant, Redis cache helper, bounded retry helper, booking and rescue dispatch mail formatting/send/fallback, canonical hashing, state transitions.
- Integration tests against real PostgreSQL for booking/split/rollback/idempotency/concurrency/booking confirmation email delivery and failure isolation/emergency/emergency-idempotency/planning/triage/approvals/rescue dispatch email delivery and failure isolation/competing plans/duplicate reservation prevention, high-contention stress cases, and cache middleware HIT/MISS + mutation invalidation + Redis-unavailable bypass. Never SQLite or mocks for concurrency/transaction behavior.
- Seed deterministic and idempotent; demo scenarios A–G demonstrable.
- Every feature includes audit events where specified and uses documented error codes/statuses/envelopes.
- UI mutations call real backend; refresh server state; show conflicts; no fake success.
- Update docs/registries and status notes in the same change; run all checks; report actual commands/results.
- Out of scope features must not be added: auth, ERP/IoT, GPS, payments, external notification providers beyond the best-effort local MailHog booking-confirmation and rescue-dispatch emails, Kafka/message queues/BullMQ, microservices, paid LLM APIs or authoritative Redis caches for capacity/idempotency/rescue state. Redis is allowed only as the read-response cache implemented in F-02.
