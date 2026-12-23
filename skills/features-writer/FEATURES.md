# ColdChain Pro — Feature Build Guide (skills/features-writer/FEATURES.md)

> Step-by-step feature guide derived from `skills/prd-writer/PRD.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, `skills/agents-writer/AGENTS.md`, `skills/plan-writer/PLAN.md`, and `skills/setup-guide-writer/SETUP.md`.
> No full implementation code here — only scope, structure, steps and checklists.
> Current status: backend feature APIs are implemented and verified against PostgreSQL, including the additive PRD v1 `/api/v1` surface (hubs, `Truck.version`, derived truck slots, telemetry ingestion, disruptions with `BREAKDOWN`/`DELAY`, `RescuePlan.revision`, two-step rescue approve/execute, bounded simulations and audit alias) while legacy `/api` remains a compatibility surface; frontend domain services target `/api/v1` and all FR-08 operations console screens are wired to the real backend, including the local triage assistant panel, editable emergency/booking/telemetry Idempotency-Key inputs, truck detail slots/telemetry, rescue execute and the Load Tests screen. Read-only GET responses on both surfaces are cached in Redis Stack with version invalidation and a RedisInsight dashboard; newly created bookings send a best-effort local MailHog confirmation email and executed/legacy-approved complete rescue plans send a best-effort local MailHog dispatch email; the landing page and dashboard follow the root HTML mockups `landing.html` and `dashboard.html`, the dashboard chart uses Recharts, and the deterministic seed populates every table (4 hubs, 5 trucks, 3 shipments, 2 bookings, 2 emergencies, 1 rescue plan, 1 telemetry reading, 13 audit logs, 1 idempotency record).

## 1. Feature Map and Dependencies

| ID   | Feature                                                                                              | Priority | Est. effort | Depends on                               | Backend module                                                                           | Frontend surface                                       |
| ---- | ---------------------------------------------------------------------------------------------------- | -------- | ----------- | ---------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| F-01 | Truck management and derived capacity                                                                | High     | 25 min      | F-02 shared primitives                   | `backend/src/features/trucks/`                                                           | Trucks list + create/edit                              |
| F-02 | Shared backend primitives (envelopes, errors, validation, pagination, idempotency hash, Redis cache) | High     | 15 min      | —                                        | `backend/src/shared/`, `bootstrap/`                                                      | Error handling in services, cache hit/miss behavior    |
| F-03 | Atomic split booking engine                                                                          | High     | 40 min      | F-01, F-02                               | `backend/src/features/bookings/`                                                         | Bookings list + booking form                           |
| F-04 | Durable idempotent booking and emergency requests                                                    | High     | 20 min      | F-02, F-03                               | `backend/src/features/bookings/`, `emergencies/`, `shared/idempotencyStore.ts`           | Booking and emergency create forms/conflict handling   |
| F-05 | Emergency creation + affected cargo                                                                  | High     | 25 min      | F-01, F-03                               | `backend/src/features/emergencies/`                                                      | Emergencies list + create + detail                     |
| F-06 | Deterministic rescue planner + local AI-assisted triage boundary                                     | High     | 30 min      | F-01, F-05                               | `backend/src/features/rescue/`                                                           | Emergency detail generation + plan detail triage panel |
| F-07 | Conflict-safe rescue approval/rejection                                                              | High     | 20 min      | F-04, F-06                               | `backend/src/features/rescue/`                                                           | Plan detail approve/reject                             |
| F-08 | Append-only audit trail                                                                              | High     | 10 min      | F-02                                     | `backend/src/features/audit/`                                                            | Audit log list                                         |
| F-09 | Dashboard overview KPIs                                                                              | Medium   | 10 min      | F-01, F-03, F-05, F-06                   | `backend/src/features/dashboard/`                                                        | Dashboard overview                                     |
| F-10 | Operations console screens (all screens)                                                             | High     | 65 min      | F-01, F-03, F-05, F-06, F-07, F-08, F-09 | —                                                                                        | All operations pages/shell                             |
| F-11 | Health and readiness                                                                                 | High     | 10 min      | F-02                                     | `backend/src/features/health/`                                                           | Service monitoring                                     |
| F-12 | PRD v1 API surface + legacy compatibility adapters                                                   | High     | 20 min      | F-02                                     | `backend/src/app.ts`, `emergencies.adapters.ts`, `rescue.adapters.ts`, `docs/openapi.ts` | Services target `/api/v1`                              |
| F-13 | Hubs, `Truck.version` and derived `TruckSlot` projection                                             | High     | 25 min      | F-01                                     | `backend/src/features/hubs/`, `trucks/`                                                  | Truck detail slots, truck version fields               |
| F-14 | Telemetry ingestion, breach detection and audit                                                      | High     | 30 min      | F-04, F-05                               | `backend/src/features/telemetry/`                                                        | Truck detail telemetry form                            |
| F-15 | Disruptions v1 + expanded truck-status policy                                                        | High     | 15 min      | F-05                                     | `backend/src/features/disruptions/`, `emergencies/`                                      | Emergencies list/detail types                          |
| F-16 | Two-step rescue approve/execute + pending-only reject                                                | High     | 25 min      | F-06, F-07                               | `backend/src/features/rescue/`                                                           | RescuePlanDetail approve/execute/reject                |
| F-17 | Bounded concurrency simulations (Flash Surge / Retry Storm)                                          | Medium   | 20 min      | F-03, F-04                               | `backend/src/features/simulations/`                                                      | Load Tests screen                                      |
| F-18 | Frontend v1 additions (slots, telemetry, execute, Load Tests, nav)                                   | High     | 30 min      | F-10, F-13–F-17                          | —                                                                                        | TruckDetail, RescuePlanDetail, Simulations, MainLayout |

Dependency order: F-02 -> F-01 -> F-03 -> F-04 -> F-05 -> F-06 -> F-07 -> F-08 -> F-09; F-10 wires screens as contracts stabilize; F-11 already scaffolded and must remain green. F-12–F-17 are additive PRD v1 alignment work on top of F-01–F-11; F-18 wires the new UI surfaces.

## 2. F-01 Truck management and capacity

**Scope:** List trucks with status/route/capacity/location/temperature zones, create trucks, edit approved fields/status, and view derived allocated/remaining pallet capacity. Actions write audit events. PRD v1 adds hub references, `Truck.version` optimistic concurrency and the derived slot projection (see F-13).

**Backend steps:**

1. Validation (`trucks.validation.ts`): Zod schemas; `truckNumber` non-empty length-limited unique, `totalCapacity` positive integer, status enum (`AVAILABLE | IN_TRANSIT | OUT_OF_SERVICE | MAINTENANCE`), origin/destination strings, latitude -90..90, longitude -180..180, `temperatureZones` array with finite `minTemp <= maxTemp`.
2. Model (`trucks.model.ts`): Prisma queries for list/detail/create/update with temperature zones; capacity aggregation query summing active `BookingAllocation` rows plus active rescue reservations.
3. Service (`trucks.service.ts`):
   - list/detail compute `allocatedPallets` and `availablePallets`;
   - create checks unique truck number and persists zones;
   - patch validates capacity cannot drop below allocated, preserves allocations on status changes, writes audit events;
   - consistent business-rule errors (`TRUCK_NOT_ELIGIBLE` etc.).
4. Controller/router: thin handlers calling service; bounded pagination (`page`, `limit`) and filters (`status`, `search`, `page`, `limit`); standard envelopes.

**API endpoints (from `skills/api-spec-writer/API.md`):** `GET /api/trucks`, `GET /api/trucks/:truckId`, `POST /api/trucks`, `PATCH /api/trucks/:truckId`, plus v1 `/api/v1/trucks` and `/api/v1/trucks/:truckId/slots`.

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
5. Confirmation email hook: return `{ response, created }` from the booking transaction (`executeBookingCreation`); only when `created` is true after commit (and `skipConfirmationEmail` is not set), call `sendBookingConfirmationEmail(input, response)` (best-effort, ignored failure, no retry, response envelope unchanged). Idempotent replays, conflicts, rollbacks, `PATCH`, cancel, simulations and seed paths never send mail.
6. PRD v1 additions: accept `spoilageDeadline` as an alias for `deliveryBy` (reject both; normalize before canonical hashing so aliases share a hash), resolve shipment hub links, write best-effort `BOOKING_ROLLED_BACK` audit outside the rolled-back transaction for business failures, and reject cancel with `409 BOOKING_NOT_EDITABLE` while linked rescue allocations are `RESERVED`/`DISPATCHED`.

**Database:** `Shipment`, `Booking`, `BookingAllocation` (active capacity ledger), `IdempotencyRecord`, `AuditLog`. No `availableCapacity` field. Indexes per `skills/backend-writer/DATABASE.md`.

**API endpoints:** `POST /api/bookings`, `GET /api/bookings`, `GET /api/bookings/:bookingId`, `POST /api/bookings/:bookingId/cancel`, plus v1 aliases under `/api/v1/bookings`.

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
3. Inside the booking transaction, insert/check `IdempotencyRecord` (scoped `(scope, key)` unique; emergency/disruption creation uses the same store with `scope = EMERGENCY`, telemetry uses `scope = TELEMETRY`):
   - same key + same hash: replay stored response/status code, create no new booking;
   - same key + different hash: `409 IDEMPOTENCY_KEY_REUSED` and audit conflict;
   - concurrent same key: database unique constraint/serialization ensures one logical operation, never two bookings; other waits/replays or receives documented retryable conflict;
   - persist stored response in the same transaction as booking/allocation creation; never in-memory map; durable across process restart;
   - records store `statusCode` and `expiresAt` (24-hour TTL); a locked record that is expired is reset for the new request.
4. Handle unique violation safely without leaking DB errors.

**Database:** `IdempotencyRecord` (`scope` + `key` unique, `requestHash`, `status`, `statusCode`, `response` JSON, `expiresAt`). Unique constraint mandatory. Booking requests use `scope = BOOKING`; emergency/disruption creation uses `scope = EMERGENCY`; telemetry uses `scope = TELEMETRY`.

**Testing checklist:**

- Unit: canonical hash same hash for reordered fields, different hash for changed values.
- Integration (real PostgreSQL): replay returns original result with one booking row; key reuse with different payload returns `409`; concurrent same-key requests create one booking; restart persistence; idempotency conflict audit event.
- UI: same form re-submission doesn't duplicate booking display; conflict message plain language.

## 6. F-05 Emergency creation and affected cargo

**Scope:** `POST /api/emergencies` (legacy) and `POST /api/v1/disruptions` (v1) create a disruption record for a truck, apply documented status policy, identify affected active cargo, write audit events, and require `Idempotency-Key` (`scope = EMERGENCY`) so retried IoT/alert requests replay the stored response or return `409 IDEMPOTENCY_KEY_REUSED`. Types include `COOLING_FAILURE`, `TEMPERATURE_BREACH`, `BREAKDOWN` and `DELAY`; the shared in-transaction helper is also used by telemetry breach creation (F-14).

**Backend steps:**

1. Zod validation: `truckId` UUID, `type` (`COOLING_FAILURE | TEMPERATURE_BREACH | BREAKDOWN | DELAY`), `severity` (`LOW | MEDIUM | HIGH | CRITICAL`), `description` non-empty length-limited, `observedTemp` optional finite Celsius; truck must exist (`404`). Missing/too-long `Idempotency-Key` -> `400`.
2. Transaction: claim scoped `IdempotencyRecord` (`EMERGENCY`) — replay same key+hash/stored response; different hash -> `409 IDEMPOTENCY_KEY_REUSED` + conflict audit; concurrent same-key requests create one disruption. For a new claim persist `Emergency` (`DETECTED`); apply truck status policy — `COOLING_FAILURE`/`BREAKDOWN` -> `OUT_OF_SERVICE`; `TEMPERATURE_BREACH` -> `MAINTENANCE`; `DELAY` leaves status unchanged (increment `Truck.version` and audit `TRUCK_STATUS_CHANGED` only when status changes); find active allocations on truck -> affected shipments and pallet quantities; write audit events; store response; commit.
3. Response includes emergency and `affectedShipments` (shipmentId, reference, affectedPallets, requiredMinTemp, requiredMaxTemp).
4. Queries: `GET /api/emergencies` filters status/severity/type + pagination; `GET /api/emergencies/:emergencyId` returns emergency, affected cargo and rescue plans; `PATCH /api/emergencies/:emergencyId` updates editable report fields (`severity`, `description`, `observedTemp`, `null` clears reading) under a row lock with an `EMERGENCY_UPDATED` audit event — truck, type and status stay fixed.
5. Hard rule: truck with unresolved cooling failure is never a rescue candidate.

**Database:** `Emergency`, `Truck`, `BookingAllocation`, `Shipment`, `AuditLog`.

**API endpoints:** `POST /api/emergencies`, `GET /api/emergencies`, `GET /api/emergencies/:emergencyId`, `PATCH /api/emergencies/:emergencyId`, plus v1 `/api/v1/disruptions` and `/api/v1/disruptions/:disruptionId` (F-15).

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

**Scope:** Dispatcher decides on a pending plan with one concurrent winner and no duplicate dispatch/double-counted pallets. PRD v1 splits this into two steps (`approve` reserves allocations with `revision`/`expectedRevision` and no email; `execute` dispatches allocations and sends one best-effort dispatch email after commit; F-16). Legacy `/api` approve remains one-step `PENDING_APPROVAL -> DISPATCHED` with the best-effort email via `rescue.mail.ts`.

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

**Database:** `RescuePlan` (`revision` renamed from `version`, `approvedBy`, `decisionReason`), `RescueAllocation` (`sourceAllocationId`, status), `BookingAllocation` transfer/release, `Emergency` state, `AuditLog`; consistent lock order shared with booking.

**API endpoints:** `POST /api/rescue-plans/:rescuePlanId/approve`, `POST /api/rescue-plans/:rescuePlanId/reject` (legacy one-step), plus v1 `POST /api/v1/rescue-plans/:rescuePlanId/approve`, `/execute` and `/reject` (F-16).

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
3. Truck detail with derived slot map, capacity breakdown, temperature zones, route map and telemetry form.
4. Bookings list + booking form.
5. Emergencies list + create form (Idempotency-Key, `BREAKDOWN`/`DELAY` types).
6. Emergency detail with affected cargo + rescue plan generation.
7. Rescue plan detail with candidates, local triage assistant + approve/execute/reject actions.
8. Audit log list.
9. Load Tests screen with Flash Surge and Retry Storm cards.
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

- Unit tests for temperature compatibility, capacity calculation, allocation distribution, planner eligibility/scoring/tie-breaks, local triage assistant, Redis cache helper, bounded retry helper, booking and rescue dispatch mail formatting/send/fallback, canonical hashing, state transitions, derived slot ordering, telemetry breach/severity thresholds, simulation validation and v1 alias/revision legacy adapter mappings.
- Integration tests against real PostgreSQL for booking/split/rollback/idempotency/concurrency/booking confirmation email delivery and failure isolation/emergency/emergency-idempotency/planning/triage/approvals/rescue dispatch email delivery and failure isolation/competing plans/duplicate reservation prevention, v1 trucks/version/hubs/slots, v1 bookings alias/rollback/cancel, telemetry ingestion/replay/reuse/expiry/concurrency, v1 disruptions/rescue two-step approve/execute (email dedup, stale/duplicate conflicts, cancel guard, legacy compatibility), Flash Surge/Retry Storm simulations, high-contention stress cases, and cache middleware HIT/MISS + mutation invalidation + Redis-unavailable bypass. Never SQLite or mocks for concurrency/transaction behavior.
- Seed deterministic and idempotent (including hubs, telemetry reading, revision, idempotency `statusCode`/`expiresAt`); demo scenarios A–G plus v1 scenarios demonstrable.
- Every feature includes audit events where specified and uses documented error codes/statuses/envelopes (`TRUCK_VERSION_CONFLICT`, `RESCUE_PLAN_ALREADY_PROCESSED`, `RESCUE_CAPACITY_CHANGED`, `IDEMPOTENCY_KEY_REUSED`, `BOOKING_NOT_EDITABLE`).
- UI mutations call real `/api/v1` backend services; refresh server state; show conflicts; no fake success.
- Update docs/registries and status notes in the same change; run all checks; report actual commands/results.
- Out of scope features must not be added: auth, ERP/IoT, GPS, payments, external notification providers beyond the best-effort local MailHog booking-confirmation and rescue-dispatch emails, Kafka/message queues/BullMQ, microservices, paid LLM APIs or authoritative Redis caches for capacity/idempotency/rescue state. Redis is allowed only as the read-response cache implemented in F-02.

## 14. PRD v1 Alignment Feature Flows (F-12–F-18)

### F-12 v1 API surface and compatibility adapters

**Scope:** Additive `/api/v1` router mounting the PRD v1 contract while keeping legacy `/api` routes, DTO names and one-step approval working. Shared handlers/DTO mappers avoid duplication; adapters translate `revision`/`disruptionId` back to `version`/`emergencyId` for legacy emergency/rescue responses.

**Backend steps:**

1. Mount legacy routers unchanged under `/api` and a v1 router under `/api/v1` (`trucks`, telemetry, bookings, audit alias, simulations, disruptions/rescue) in `backend/src/app.ts`; the existing cache middleware and `Cache-Control: no-store` apply to both surfaces.
2. Extract `emergencies.adapters.ts` (`toLegacyEmergencyDetail`, `toLegacyRescuePlanSummary`) and `rescue.adapters.ts` (`toLegacyRescuePlanGeneration`, `toLegacyRescuePlanDetail`) used by legacy controllers only; v1 controllers return canonical DTOs.
3. Add `TRUCK_VERSION_CONFLICT` to `ErrorCode`/`STATUS_BY_CODE` (409) and extend `IdempotencyRecord` handling with `TELEMETRY` scope, `statusCode`, `expiresAt` and 24-hour TTL reset for expired rows (`idempotencyStore.ts`).
4. Update `backend/src/docs/openapi.ts` with all v1 paths/schemas/error responses alongside legacy paths; `tests/unit/docs.test.ts` asserts v1 paths and schema/fixture alignment.
5. Keep controller/service validation strict (Zod) with shared request/response shapes.

**API endpoints:** all `/api/v1/*` routes in `skills/api-spec-writer/API.md` section 16; legacy `/api/*` in sections 2–9.

**Database:** no dedicated table; `IdempotencyRecord` gains `statusCode`/`expiresAt` (migration `0004_v1_prd_alignment`).

**Testing checklist:** unit tests for legacy revision/disruption mappings (`revisionMappings.test.ts`) and alias hash equivalence; integration legacy compatibility test (`disruptionsRescueV1.test.ts` asserts legacy detail `version`/`emergencyId` and one-step approve); OpenAPI docs contract tests.

**User flow:** existing `/api` client keeps working; new client calls `/api/v1` and receives `revision`/`disruptionId`/slots/telemetry/simulations.

### F-13 Hubs, `Truck.version` and derived `TruckSlot` projection

**Scope:** Physical `Hub` links on trucks/shipments, optimistic `Truck.version` with `409 TRUCK_VERSION_CONFLICT`, and a read-only derived slot map.

**Backend steps:**

1. Migration `0004`: create `Hub` (`code` unique, `name`, `region?`, `latitude`, `longitude`, CHECKs), add nullable `originHubId`/`destinationHubId` FKs + indexes on `Truck` and `Shipment`, add `Truck.version Int @default(1)` with positive CHECK.
2. `hubs/` module exposes `resolveHubId`/`resolveHubLinks`/`mapHub` (case-insensitive code then name match; no router). Call from truck create/update and booking shipment create/update.
3. Truck DTO adds `version`, `temperatureBounds`, `originHub`, `destinationHub`; `updateTruck` accepts `expectedVersion`, checks it inside the locked transaction (`TRUCK_VERSION_CONFLICT` details `{ expectedVersion, currentVersion }`) and increments `version` on every PATCH; `emergencies.model.updateTruckStatus` also increments `version` on system status changes.
4. `trucks.slots.ts` implements `buildTruckSlotProjection` (deterministic ordering, `OCCUPIED`/`RESERVED`/`AVAILABLE`, slot ids `${truckId}:${slotNumber}`, never more than `totalCapacity` slots). `getTruckSlots` loads active booking allocations (booking `CONFIRMED`/`DISRUPTED`) and active rescue allocations (`RESERVED`/`DISPATCHED`) and returns totals + slots; `listTruckSlots` mounted at `GET /api/v1/trucks/:truckId/slots`.

**API endpoints:** `GET/POST /api/v1/trucks`, `GET/PATCH/DELETE /api/v1/trucks/:truckId`, `GET /api/v1/trucks/:truckId/slots`.

**Database:** `Hub`, `Truck.version`, `Truck.originHubId`/`destinationHubId`, `Shipment.originHubId`/`destinationHubId`; no TruckSlot table.

**Frontend:** truck DTO shows version/hubs; `useTruckSlots` queries `['truck', truckId, 'slots']`; `TruckSlots` panel renders totals, status badges (`Available`/`Occupied`/`Reserved` with icon+label), shipment reference + allocation type, loading skeleton, empty and error/retry states.

**Testing checklist:** unit slot projection ordering/tie-break/overflow; integration version increment + stale PATCH 409 + DELAY/BREAKDOWN version behavior; slots after booking, rescue approval (`RESERVED`) and cancel release; hub resolution on truck/booking create (case-insensitive) and missing hub null.

**User flow:** open `/trucks/:id` -> slots show 8 occupied + 2 available -> submit telemetry or approve rescue -> slots/revision refresh; stale truck PATCH from another tab returns `409 TRUCK_VERSION_CONFLICT`.

### F-14 Telemetry ingestion, breach detection and audit

**Scope:** `POST /api/v1/trucks/:truckId/telemetry` with required `Idempotency-Key` (`TELEMETRY` scope), reading persistence, deterministic breach/severity evaluation, open-breach reuse/creation, truck status update, audit and replay/reuse semantics.

**Backend steps:**

1. Feature folder `telemetry/`: `telemetry.router.ts` (`POST /:truckId/telemetry`), `controller.ts` (header + param + body validation, `201` envelope), `validation.ts` (strict `{ observedTemp, recordedAt?, source? }`), `types.ts` (DTO + severity thresholds), `rules.ts` (`evaluateTelemetryBreach`, `severityFromDeviation`), `model.ts` (truck lookup, reading insert), `service.ts` (`ingestTelemetry`).
2. Transaction flow: claim `TELEMETRY` idempotency (replay/409 reuse/CAPACITY_CHANGED_RETRY) -> lock truck -> load active cargo/zones -> evaluate breach (outside any active shipment range or all truck zones; inclusive boundaries safe; severity `>=5/3/1/>0`) -> on breach reuse open `TEMPERATURE_BREACH` (`DETECTED`/`PLANNING`/`PENDING_APPROVAL`/`APPROVED`/`DISPATCHED`) or call `createEmergencyInTransaction`; ensure truck `MAINTENANCE` with version increment when needed; persist `TelemetryReading` (`breach`, `emergencyId`, `source` default `manual`, `recordedAt` supplied or now); write `TRUCK_TELEMETRY_RECORDED` audit (plus `EMERGENCY_CREATED`/`TRUCK_STATUS_CHANGED` on creation/status change); complete idempotency with `statusCode: 201`.
3. Non-breach persists reading + audit only, leaving truck status/version unchanged and `disruption: null`.
4. Outer catch writes best-effort `IDEMPOTENCY_CONFLICT` audit (`scope: 'TELEMETRY'`) on key reuse. Missing truck rolls back reading/idempotency rows.
5. Migration `0004`: `TelemetryReading` table/indexes/FKs + `TELEMETRY` scope enum value.

**API endpoints:** `POST /api/v1/trucks/:truckId/telemetry`.

**Database:** `TelemetryReading` (`id`, `truckId`, `observedTemp Decimal(5,2)`, `recordedAt`, `source`, `breach`, `emergencyId?`, `createdAt`), indexes `(truckId, recordedAt)`, `(emergencyId)`.

**Frontend:** `services/trucks.submitTelemetry` sends `Idempotency-Key`; `useTruckTelemetry` manages result/error/pending, toasts (warning for breach), invalidates truck, trucks, emergencies, emergency, rescue-plans, dashboard, audit and alerts; `TruckTelemetryForm` uses react-hook-form + Zod with editable key (`New key` button), `observedTemp`, optional `source`, breach result panel (severity, truck status, affected cargo, link to created/reused disruption) or non-breach confirmation, and keeps inputs on API error.

**Testing checklist:** unit breach boundaries/severity thresholds/conservative deviation; integration missing key rollback, non-breach audit-only, breach creation + replay/reuse 409 + conflict audit + expiry reset, severity derivation, repeated breach reuses open disruption, concurrent same-key creates one reading/disruption; UI validation, pending disable, breach/non-breach result, error preserving inputs, hook invalidation.

**User flow:** open `/trucks/:id` -> record `-5°C` for a frozen shipment -> breach result with severity, truck `MAINTENANCE`, affected shipment and "View disruption" link; replay same key returns identical result; different payload returns `409`.

### F-15 Disruptions v1 and expanded truck-status policy

**Scope:** Expose `Emergency` as `/api/v1/disruptions` with `disruptionId`/`revision` plan summaries and extend types/policy with `BREAKDOWN` and `DELAY`.

**Backend steps:**

1. Extend `EmergencyType` enum with `BREAKDOWN`, `DELAY` (migration `0004`) and validation enums; policy map: `COOLING_FAILURE`/`BREAKDOWN -> OUT_OF_SERVICE`, `TEMPERATURE_BREACH -> MAINTENANCE`, `DELAY -> null` (unchanged, no status audit/version bump).
2. Refactor emergency creation into shared in-transaction helper `createEmergencyInTransaction` returning emergency, affected shipments, previous/current truck status and whether status changed (used by legacy, v1 disruptions and telemetry).
3. `disruptions/` router/controller/validation/service/types: `GET/POST /disruptions`, `GET/PATCH/DELETE /disruptions/:disruptionId`, `POST /disruptions/:disruptionId/rescue-plans/generate`, `GET /disruptions/:disruptionId/rescue-plans`, and v1 rescue decision routes; validation reuses emergency/rescue schemas; create requires `Idempotency-Key` (`EMERGENCY` scope).
4. Detail includes `rescuePlans` summaries `{ rescuePlanId, disruptionId, revision, plannerVersion, complete, createdAt }`; legacy controllers adapt summaries back to `version`.

**API endpoints:** section 16.5 of `skills/api-spec-writer/API.md`.

**Database:** `Emergency` (`type` enum values, `affectedShipments` snapshot); no new table.

**Frontend:** `services/emergencies` targets `/v1/disruptions`; types include `BREAKDOWN`/`DELAY`; `Status.Utils` labels/icons cover new types and `APPROVED` plan status; emergency create/edit/detail/plans UI handle types and `revision` summaries.

**Testing checklist:** integration expanded policy (`BREAKDOWN` -> `OUT_OF_SERVICE` version +1; `DELAY` unchanged version unchanged; `TEMPERATURE_BREACH` -> `MAINTENANCE`), list/detail/patch/delete, plan summary `revision`/`disruptionId`, legacy adapter `version`; UI type rendering.

**User flow:** create a `BREAKDOWN` disruption on TRUCK-004 -> truck `OUT_OF_SERVICE`, version incremented, affected cargo snapshotted; creating `DELAY` on an available truck leaves status and version unchanged.

### F-16 Two-step rescue approve/execute and pending-only reject

**Scope:** v1 lifecycle `PENDING_APPROVAL -> APPROVED (RESERVED allocations, no email) -> DISPATCHED (DISPATCHED allocations, one email)` with `expectedRevision` and legacy one-step compatibility.

**Backend steps:**

1. Rename `RescuePlan.version` -> `revision` in migration `0004` (`ALTER TABLE ... RENAME COLUMN`, positive CHECK); update all models/selects/tests; plan generation starts at `revision = 1`.
2. Shared decision transaction `runDecisionTransaction(rescuePlanId, mode, input)` with modes `APPROVE`, `EXECUTE`, `LEGACY_APPROVE`:
   - lock emergency row -> conditional `status` + `revision` transition (else `409 RESCUE_PLAN_ALREADY_PROCESSED`) -> completeness check (`422 TRUCK_NOT_ELIGIBLE`) -> lock involved trucks sorted -> candidate not affected truck, `AVAILABLE`, temperature-compatible (`409 RESCUE_CAPACITY_CHANGED`) -> capacity revalidation for `APPROVE`/`LEGACY_APPROVE` only -> source allocation validation/transfer for `APPROVE`/`LEGACY_APPROVE` -> allocation status transitions -> emergency/disruption status transitions -> audits -> return `{ response, mail }`.
   - `APPROVE`: allocations `PROPOSED -> RESERVED`, emergency `APPROVED`, response `status: APPROVED` + revision +1, no mail.
   - `EXECUTE`: allocations `RESERVED -> DISPATCHED`, emergency `DISPATCHED`, response `status: DISPATCHED` + revision +1, mail payload after commit; duplicate/stale -> `409`, no mail.
   - `LEGACY_APPROVE`: `PENDING_APPROVAL -> DISPATCHED`, allocations `DISPATCHED`, legacy response shape, mail payload after commit.
3. `runDecision` wraps the transaction: after commit calls `sendRescueDispatchEmail` only when mail payload exists (best-effort); maps P2002 to `409 RESCUE_PLAN_ALREADY_PROCESSED`; writes best-effort `RESCUE_PLAN_CONFLICT` audit outside the rolled-back transaction for `RESCUE_PLAN_ALREADY_PROCESSED`/`RESCUE_CAPACITY_CHANGED` with `{ reason, mode, dispatcher, expectedRevision }`.
4. Reject shared logic (`rejectPlan`/`rejectLegacyPlan`): conditional `PENDING_APPROVAL` + `revision`, `REJECTED`, `revision + 1`, emergency `REJECTED` when no pending plans remain and status in `DETECTED`/`PLANNING`/`PENDING_APPROVAL`/`APPROVED`; audit `RESCUE_PLAN_REJECTED`; stale -> 409 + conflict audit.
5. Cancel guard: `countActiveRescueAllocationsForBooking` blocks cancelling a booking while its shipment/source allocations have `RESERVED`/`DISPATCHED` rescue allocations (`409 BOOKING_NOT_EDITABLE`).

**API endpoints:** section 16.7 of `skills/api-spec-writer/API.md` (`/api/v1/rescue-plans/:rescuePlanId/approve|execute|reject`).

**Database:** `RescuePlan.revision`, `RescueAllocation.status` (`PROPOSED`/`RESERVED`/`DISPATCHED`), `BookingAllocation` transfer/release/decrement, `Emergency.status`; migration `0004`.

**Frontend:** `RescueDecisionPanel` shows approve confirmation for pending plans (`expectedRevision`, dispatcher; allocations reserved, execution is a separate step), "Execute rescue" + confirmation for approved plans (allocations dispatched + dispatch email), pending-only reject with required reason (500 max). `useRescuePlanDetail` sends `expectedRevision: plan.revision` for each action, disables controls while pending, shows toasts only after success (`Rescue plan approved.`, `Rescue plan executed and dispatched.`, `Rescue plan rejected.`), shows plain-language conflict errors and invalidates plan/emergency/trucks/bookings/dashboard/audit/alerts queries on success/error. `RescuePlanHeader`/`Status.Utils` show `APPROVED` tone/label and record `approvedBy`/`decisionReason`.

**Testing checklist:** integration approve -> `APPROVED`/`RESERVED` no email / source transferred; execute -> `DISPATCHED`/`DISPATCHED` one email; stale/duplicate approve/execute 409 + conflict audits; 5 concurrent approve -> 1 winner and 5 concurrent execute -> 1 winner with one email; capacity change at approve; availability/temperature change at execute; incomplete plan 422; cancel blocked while `RESERVED`/`DISPATCHED`; legacy `/api` detail `version`/`emergencyId` + one-step approve email. UI tests for confirmation steps, pending state, conflict refetch, incomplete block, toast timing.

**User flow:** pending plan -> Approve Plan -> Confirm approve -> plan `APPROVED`, revision 2, allocations reserved, no email -> Execute rescue -> Confirm execute -> plan `DISPATCHED`, revision 3, allocations dispatched, one MailHog email -> duplicate execute returns 409 and no extra email.

### F-17 Bounded concurrency simulations

**Scope:** `POST /api/v1/simulations/flash-surge` and `/retry-storm` running real booking/idempotency services concurrently against isolated synthetic trucks, returning verified PostgreSQL-derived results and auditing completion.

**Backend steps:**

1. `simulations/` validation: strict `attempts` 2–20 default 8, `palletCount` 1–20 default 1, flash-surge optional `capacity` 1–100 and `< attempts * palletCount`; retry-storm rejects `capacity`/unknown fields.
2. Service `runFlashSurge`: create synthetic truck via `createTruck` (`SIM-FS-{id}`, unique temperature range not overlapping any `TruckTemperatureZone`), derive capacity smaller than demand when omitted, run `attempts` concurrent `executeBookingCreation` calls with unique keys and `{ skipConfirmationEmail: true }`, count succeeded/conflicted/failed (`INSUFFICIENT_CAPACITY`, `CAPACITY_CHANGED_RETRY`, `IDEMPOTENCY_KEY_REUSED`, `SHIPMENT_ALREADY_BOOKED`, `BOOKING_NOT_EDITABLE` = conflicted), measure allocated pallets from DB, return result with `oversold`, cleanup synthetic truck in `finally`, audit `SIMULATION_FLASH_SURGE_COMPLETED`.
3. Service `runRetryStorm`: create synthetic truck (`SIM-RS-{id}`), fire `attempts` concurrent calls with one key/payload, derive `created`, `replayed`, `conflicted`, `failed`, `distinctBookingIds`, `allocatedPallets`, `idempotencyHeld`, cleanup in `finally`, audit `SIMULATION_RETRY_STORM_COMPLETED`.
4. Simulation model checks overlapping temperature zones and sums allocated pallets for the synthetic truck.

**API endpoints:** `POST /api/v1/simulations/flash-surge`, `POST /api/v1/simulations/retry-storm` (section 16.9 of `skills/api-spec-writer/API.md`).

**Database:** uses existing `Truck`, `Booking`, `BookingAllocation`, `Shipment`, `IdempotencyRecord`, `AuditLog`; synthetic rows cleaned up by cascade delete.

**Frontend:** `/simulations` route -> `Simulations.Layout` with `FlashSurgeCard` and `RetryStormCard`, bounded react-hook-form + Zod inputs/defaults (attempts 8, pallet 1, optional capacity), Run buttons, pending disable, plain-language error alerts preserving inputs, result summaries (attempts/succeeded/conflicted/failed/capacity/pallets/oversold/duration; created/replayed/distinct bookings/idempotencyHeld/duration), `useSimulations` toasts and trucks/bookings/audit/dashboard invalidation, "Load Tests" nav item (`key: 'simulations'`, `/simulations`, icon `zap`).

**Testing checklist:** unit validation defaults/bounds/unknown fields; integration flash-surge no oversell + cleanup + no emails + audit + defaults/partial-pallet; retry-storm one created booking, replayed rest, one distinct id, idempotencyHeld, cleanup + audit; validation errors leave no synthetic truck; UI bounded validation, pending state, result summaries, errors, hook invalidation.

**User flow:** open Load Tests -> run Flash Surge (8 attempts, 1 pallet, capacity 3) -> 3 succeeded, 5 conflicted, 0 failed, `No oversell`; run Retry Storm (8 attempts, 1 pallet) -> 1 created, 7 replayed, `Idempotency held`.

### F-18 Frontend v1 additions

**Scope:** Wire the new services, hooks, screens and navigation to `/api/v1` while keeping existing operations screens working.

**Steps:**

1. Services: `services/trucks` (v1 base, `version`/hubs/`temperatureBounds`, `getTruckSlots`, `submitTelemetry` with `Idempotency-Key`), `services/bookings` (v1, `spoilageDeadline`), `services/emergencies` (v1 `/disruptions`, `BREAKDOWN`/`DELAY`, `disruptionId`/`revision` summaries), `services/rescue` (v1 generation/list/detail/approve/execute/reject with `expectedRevision`/`revision`), `services/audit` (v1), new `services/simulations` exported from `services/index.ts`. `services/search` and `services/dashboard` stay on `/api/search` and `/api/dashboard/overview`.
2. Hooks (folder-per-hook with tests): `useTruckSlots`, `useTruckTelemetry` (invalidate truck, trucks, emergencies, emergency, rescue-plans, dashboard, audit, alerts; warn on breach), `useSimulations` (invalidate trucks, bookings, audit, dashboard), updated `useRescuePlanDetail` (approve/execute/reject with `expectedRevision`, separate confirmations, conflict refetch) and existing list/detail hooks.
3. Components/pages: `TruckDetail` adds `TruckSlots` + `TruckTelemetryForm`; `RescueDecisionPanel` adds approved-awaiting-execute state and execute confirmation; new `Simulations` page (`Layout`, `Types`, `Services`, `Parts/FlashSurgeCard`, `Parts/RetryStormCard`, tests, barrel); `Status.Utils` labels/tones for slot statuses, allocation types, `APPROVED`, `BREAKDOWN`/`DELAY`; `MainLayout`/`MainLayout.Types` nav item `Load Tests` (`simulations` section) and updated `ErrorView`/`GlobalSearch` tests if touched.
4. Follow frontend conventions (no direct HTTP in components, Tailwind tokens, accessible states, loading/empty/error/pending/result states, no fake success). Update `frontend/skill-docs/04-components.md`, `06-services.md`, `08-routing.md`, `11-roadmap.md` in the same change.

**API endpoints:** all `/api/v1` routes; screens map in `frontend/README.md`.

**Testing checklist:** service tests for every changed/new endpoint and payload shape (`trucks`, `bookings`, `emergencies`, `rescue`, `audit`, `simulations`); hook tests for invalidation/pending/errors; component/page tests for slots, telemetry validation/pending/breach link/error, approve/execute confirmation/toast timing, simulations validation/results/errors, nav item; final `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build`.

**User flow:** Truck detail -> slots + telemetry; Rescue plan detail -> approve then execute; Load Tests -> run both simulations; all screens refresh affected queries after mutations.
