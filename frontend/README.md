# ColdChain Pro — Frontend Operations Console

Next.js latest (App Router) + React 19 + TypeScript operations console for the ColdChain Pro cold-chain capacity and emergency re-allocation platform.

Related documentation:

- [Root README](../README.md) — quick start, Docker Compose, architecture overview.
- [Backend README](../backend/README.md) — Express/Prisma/PostgreSQL API, invariants and rescue approval/execute transaction.
- [Frontend conventions](./skill-docs/README.md) — architecture, naming, services, design tokens, testing and agent setup.
- Requirement docs: [`../skills/prd-writer/PRD.md`](../skills/prd-writer/PRD.md), [`../skills/api-spec-writer/API.md`](../skills/api-spec-writer/API.md), [`../skills/backend-writer/DATABASE.md`](../skills/backend-writer/DATABASE.md).

## Stack

| Piece         | Choice                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Framework     | Next.js 16.5.2 App Router + React 19                                                                                            |
| Language      | TypeScript (strict)                                                                                                             |
| Server state  | TanStack Query                                                                                                                  |
| Global UI     | Zustand stores: `src/store/alerts` (shared alert badge count) and `src/store/commandPalette` (global search palette open state) |
| Forms         | `react-hook-form` + Zod resolvers                                                                                               |
| Styling       | Tailwind CSS v4 with design tokens in `src/styles` and `@theme` in `globals.css`                                                |
| UI primitives | Atoms/molecules/templates built on Base UI (`@base-ui/react`), `cmdk` and `lucide-react` icons                                  |
| Charts        | Recharts (dashboard temperature distribution)                                                                                   |
| Tests         | Vitest + Testing Library + user-event                                                                                           |
| Build         | `next build` (standalone Docker image supported)                                                                                |

## Folder structure

```text
frontend/
├── src/
│   ├── app/                         # Next.js App Router route entries
│   │   ├── layout.tsx               # root HTML, metadata, global styles
│   │   ├── not-found.tsx            # global 404 page (ErrorView)
│   │   ├── error.tsx                # global route error boundary (ErrorView + retry)
│   │   ├── providers.tsx            # TanStack Query provider + toaster + mounted GlobalSearch palette
│   │   ├── page.tsx                 # marketing landing page
│   │   ├── privacy/page.tsx         # privacy policy
│   │   ├── terms/page.tsx           # terms of service
│   │   ├── contact/page.tsx         # contact channels and FAQ
│   │   ├── dashboard/page.tsx       # operations overview
│   │   ├── trucks/page.tsx          # trucks list + create/edit/delete
│   │   ├── trucks/[truckId]/page.tsx # truck detail
│   │   ├── bookings/page.tsx        # bookings list + booking form/edit/cancel
│   │   ├── bookings/[bookingId]/page.tsx # booking detail
│   │   ├── emergencies/page.tsx     # emergencies list + create/edit/delete
│   │   ├── emergencies/[emergencyId]/page.tsx  # emergency detail
│   │   ├── rescue-plans/page.tsx    # rescue operations list + delete
│   │   ├── rescue-plans/[rescuePlanId]/page.tsx # rescue plan detail + decision/execute
│   │   ├── simulations/page.tsx     # Load Tests (Flash Surge + Retry Storm)
│   │   └── audit-logs/page.tsx      # audit log list
│   ├── components/
│   │   ├── atoms/                   # Alert, Avatar, Badge, Breadcrumb, Button, Checkbox, Icon, Input, Label,
│   │   │                            # LinkButton, Pagination, Progress, Select, Separator, Skeleton, Switch,
│   │   │                            # Table, Textarea, Toggle, Tooltip
│   │   ├── molecules/               # Calendar, Command, DateTimePicker, DropdownMenu, Empty, Field, FormField,
│   │   │                            # GlobalSearch (Ctrl+K / Cmd+K palette), InputGroup, LocationPicker, Popover,
│   │   │                            # Reveal, RouteMap, StateBlock, Tabs, Toast
│   │   ├── organisms/               # DataTable (sorting, column visibility, row selection, pagination,
│   │   │                            # highlighted-row scrolling), MarketingPageHero
│   │   ├── templates/               # ConfirmDialog, Dialog, Drawer, ErrorView (global 404/error screen),
│   │   │                            # MainLayout (collapsible sidebar, search trigger, alert badge),
│   │   │                            # MarketingLayout, Modal, Sheet, Sidebar
│   │   └── pages/
│   │       ├── marketing/Landing/   # public landing page
│   │       ├── marketing/Privacy/   # privacy policy
│   │       ├── marketing/Terms/     # terms of service
│   │       ├── marketing/Contact/   # contact channels and FAQ
│   │       └── operations/
│   │           ├── Dashboard/       # KPIs, temperature chart, shipments, fleet map
│   │           ├── Trucks/          # fleet table + create/edit form + delete confirmation + detail links
│   │           ├── TruckDetail/     # truck header, capacity breakdown, derived slots map, temperature zones,
│   │           │                    # RouteMap, telemetry form (editable idempotency key, breach result), skeleton
│   │           ├── Bookings/        # booking list + form (spoilageDeadline alias support) + edit + cancel
│   │           │                    # confirmation modal + detail links
│   │           ├── BookingDetail/   # booking header, route strip, shipment details, allocation distribution, skeleton
│   │           ├── Emergencies/     # list, report/edit form (BREAKDOWN/DELAY types), delete confirmation, services, tests
│   │           ├── EmergencyDetail/ # gradient header, stat tiles, report details,
│   │           │                    # affected cargo, rescue plans (+ plan delete), rescue planning panel, skeleton
│   │           ├── RescuePlans/     # rescue operations list + delete confirmation
│   │           ├── RescuePlanDetail/# header, local triage assistant, candidates, cargo coverage,
│   │           │                    # rejected candidates, planner notes, decision panel (approve → execute → reject), skeleton, tests
│   │           ├── Simulations/     # Load Tests: Flash Surge + Retry Storm cards, bounded forms, result summaries, tests
│   │           └── AuditLog/        # audit filter bar + paginated table
│   ├── config/
│   │   └── env.ts                   # Zod-validated NEXT_PUBLIC_API_URL / NEXT_PUBLIC_APP_ENV
│   ├── hooks/                       # useAlertCount, useAlertCountSync, useBookingDetail, useBookings, useCommandPalette,
│   │                                # useDebouncedValue, useDeleteRescuePlan, useEmergencies, useEmergencyDetail,
│   │                                # useFormModal, useGlobalSearch, useHighlightParam, useIsMobile,
│   │                                # useRescuePlanDetail, useSidebarLayout, useSimulations, useTruckDetail,
│   │                                # useTruckSlots, useTruckTelemetry, useTrucks
│   ├── services/                    # http axios boundary + domain services (v1 paths by default)
│   │   ├── http/                    # base URL (`${apiUrl}/api/v1`), envelopes, typed ApiError
│   │   ├── bookings/                # v1 list/get/create/update/cancel (no delete; spoilageDeadline)
│   │   ├── emergencies/             # v1 disruptions list/get/create (Idempotency-Key)/update/delete
│   │   ├── rescue/                  # v1 generatePlan, listPlans, getPlan, approvePlan, executePlan, rejectPlan, deletePlan
│   │   ├── simulations/             # v1 runFlashSurge, runRetryStorm
│   │   ├── search/                  # searchGlobal (GET /api/v1/search)
│   │   ├── trucks/                  # v1 list/get/slots/create/update/telemetry/delete
│   │   ├── audit/, dashboard/       # v1 audit list; /api/v1/dashboard/overview
│   ├── store/                       # Zustand stores
│   │   ├── alerts/                  # alert badge count
│   │   └── commandPalette/          # global search palette open state
│   ├── styles/                      # globals.css + token layers (colors, spacing, typography)
│   ├── utils/                       # ClassNames, Format, Status, Location, Idempotency helpers
│   ├── test/                        # Vitest setup + renderWithProviders helpers
│   └── index.css                    # imports styles/globals.css + base element styles (imported by app/layout.tsx)
├── data/                            # Bangladesh division/district JSON used by Location.Utils / LocationPicker
├── public/                          # brand logos, icons and images
├── skill-docs/                      # frontend guardrails, registries, design system, templates
├── Dockerfile
├── components.json                  # shadcn/Base UI config (aliases to atoms, hooks, utils)
├── next.config.ts, vitest.config.ts, eslint.config.mjs, tsconfig.json, postcss.config.mjs
├── package.json, pnpm-lock.yaml
└── README.md
```

## Architecture and data flow

- Layering is one direction only: `styles/tokens -> atoms -> molecules -> organisms -> templates -> pages`. A lower layer never imports a higher layer.
- Next.js route entries in `src/app/` stay thin and import page Layout components from `src/components/pages/operations/...` or `src/components/pages/marketing/...`; a page never imports another page.
- Fallback screens: unknown routes render the branded `ErrorView variant="not-found"` (`src/app/not-found.tsx`), and route-level runtime errors are caught by the client `src/app/error.tsx` boundary, which renders `ErrorView variant="error"` with a retry action.
- Components and pages never call the network directly. TanStack Query hooks under `src/hooks/useX/` call domain services under `src/services/<domain>/`, and only `services/http` uses axios.
- `services/http` uses base URL `${NEXT_PUBLIC_API_URL}/api/v1`; every domain service uses version-relative paths (`/trucks`, `/bookings`, `/disruptions`, `/rescue-plans`, `/dashboard/overview`, `/search`, `/audit-logs`, `/simulations`).
- All required PRD v1 routes are wired through these services: trucks + slots + telemetry, bookings + detail + cancel, disruptions + rescue-plan generation/list, rescue approve/execute/reject, audit logs and Flash Surge/Retry Storm simulations. `skills/prd-writer/PRD.md` §8 is the merged route/model reference.
- Every domain service returns typed promises and throws a typed `ApiError` (`status`, `code`, `message`, `details`) from the standard error envelope. Mutations invalidate affected query keys after success or conflict; no component fakes success. The backend caches read-only GET responses on `/api/v1` in Redis and invalidates them on successful mutations; TanStack Query remains the UI cache only.
- Forms use `react-hook-form` + Zod and stay disabled while pending. Shared components live in `components/` and are reused before creating anything new.
- Styling uses Tailwind utilities mapped from design tokens plus `cn()` for conditional classes. Status always pairs color with a label/icon.

## End-to-end operations flow

This is the full path from fleet setup to a dispatcher decision. Every stage uses the real backend through a domain service and TanStack Query; no mock success states exist.

```mermaid
flowchart TD
    A["/trucks - Create or edit trucks"] -->|"POST /api/v1/trucks or PATCH /api/v1/trucks/:truckId (expectedVersion)"| B["Fleet ready: AVAILABLE truck with capacity, temperature zones, route, hub links, version"]
    B --> C["/bookings - Create booking"]
    C -->|"POST /api/v1/bookings with Idempotency-Key (+ deliveryBy or spoilageDeadline)"| D["Booking CONFIRMED + ACTIVE BookingAllocation rows"]
    D --> E["/emergencies - Report emergency/disruption on a truck"]
    E -->|"POST /api/v1/disruptions with Idempotency-Key"| F["Disruption DETECTED, affected cargo snapshotted, truck status policy applied (version increments)"]
    F --> G["/emergencies/:emergencyId - Generate Rescue Plan"]
    G -->|"POST /api/v1/disruptions/:disruptionId/rescue-plans/generate"| H{"Plan complete? coveredPallets equals totalAffectedPallets"}
    H -->|"No - incomplete"| I["Approve Plan disabled with amber warning; Reject Plan available with reason"]
    I -->|"Fix fleet availability or compatibility, then generate again"| G
    H -->|"Yes - PENDING_APPROVAL revision 1"| J["/rescue-plans/:rescuePlanId - Review candidates and coverage"]
    J --> K{"Dispatcher decision"}
    K -->|"Approve Plan -> Confirm approve<br/>POST /api/v1/rescue-plans/:id/approve (expectedRevision)"| L["Plan APPROVED revision 2: source allocation transferred/released, rescue allocations RESERVED, no email"]
    K -->|"Reject Plan -> Confirm reject<br/>POST /api/v1/rescue-plans/:id/reject (expectedRevision)"| M["Plan REJECTED with dispatcher reason; rejected plans cannot be approved later"]
    L --> L2["Execute rescue -> Confirm execute<br/>POST /api/v1/rescue-plans/:id/execute (expectedRevision)"]
    L2 --> N["Plan DISPATCHED revision 3: rescue allocations DISPATCHED, one MailHog dispatch email, audit entries"]
    M --> O["Audit log entries + toast: Rescue plan rejected."]
    N --> P["Truck detail /trucks/:truckId: derived slots + telemetry form"]
    P -->|"POST /api/v1/trucks/:id/telemetry with Idempotency-Key"| Q["TelemetryReading persisted; breach → severity, MAINTENANCE, open disruption reuse/create"]
```

### Stage-by-stage data example

The example below mirrors the seed scenario: a frozen shipment on `TRUCK-001` breaks down, and `TRUCK-003` is the top-ranked compatible rescue truck.

**1. Add trucks (`/trucks`)**

Request: `POST /api/v1/trucks`

```json
{
  "truckNumber": "TRUCK-003",
  "totalCapacity": 12,
  "status": "AVAILABLE",
  "origin": "Dhaka",
  "destination": "Chattogram",
  "latitude": 23.8103,
  "longitude": 90.4125,
  "temperatureZones": [{ "minTemp": -25, "maxTemp": -15 }]
}
```

Stored truck: `id = <truck-003-uuid>`, `version = 1`, `availablePallets = 12` (derived from active allocations, never stored as a mutable field), `originHub`/`destinationHub` resolved from seeded hubs, `temperatureBounds = { minTemp: -25, maxTemp: -15 }`. Create the affected truck (`TRUCK-001`, `AVAILABLE`, `totalCapacity = 10`, zone `-25..-15`, `Dhaka -> Chattogram`) the same way. `GET /api/v1/trucks/:truckId/slots` projects the derived slot map (`OCCUPIED` booking slots, `RESERVED` rescue holds, `AVAILABLE` remainder).

**2. Book cargo onto the affected truck (`/bookings`)**

Request: `POST /api/v1/bookings` with header `Idempotency-Key: booking-seed-1001`

```json
{
  "shipment": {
    "reference": "SHIP-1001",
    "palletCount": 4,
    "requiredMinTemp": -22,
    "requiredMaxTemp": -18,
    "origin": "Dhaka",
    "destination": "Chattogram",
    "urgency": "HIGH",
    "spoilageDeadline": "2026-12-26T12:00:00.000Z"
  }
}
```

`spoilageDeadline` is accepted as an alias for `deliveryBy` (responses include both fields with equal values). Response `201`: booking `CONFIRMED`, allocation of `4` pallets to `TRUCK-001` (`status = ACTIVE`). `TRUCK-001` now has `availablePallets = 10 - 4 = 6`. The active allocation is what an emergency/disruption later treats as affected cargo. A newly created `CONFIRMED` booking also triggers the best-effort local MailHog booking-confirmation email after commit; idempotent replays and failed requests never send mail (see [backend README](../backend/README.md#booking-confirmation-and-rescue-dispatch-emails)). Rolled-back business failures (`INSUFFICIENT_CAPACITY`, `NO_TEMPERATURE_COMPATIBLE_TRUCK`, `CAPACITY_CHANGED_RETRY`) record a `BOOKING_ROLLED_BACK` audit; cancel is blocked (`409 BOOKING_NOT_EDITABLE`) while linked rescue allocations are `RESERVED`/`DISPATCHED`.

**3. Report the emergency/disruption (`/emergencies`)**

Request: `POST /api/v1/disruptions` with header `Idempotency-Key: emergency-1001`. The create form generates an editable key and sends it on submit; retries with the same key and payload replay the stored disruption, while a different payload returns `409 IDEMPOTENCY_KEY_REUSED`.

```json
{
  "truckId": "<truck-001-uuid>",
  "type": "COOLING_FAILURE",
  "severity": "CRITICAL",
  "description": "Cooling unit stopped responding.",
  "observedTemp": -5
}
```

Result: disruption `DETECTED` on `TRUCK-001`; `COOLING_FAILURE` sets the truck to `OUT_OF_SERVICE` (version increments); affected cargo is `SHIP-1001`, `4` pallets, required range `-22..-18`. Write an audit event for the disruption and truck status change. `BREAKDOWN` also sets `OUT_OF_SERVICE`; `TEMPERATURE_BREACH` sets `MAINTENANCE`; `DELAY` leaves status/version unchanged.

**4. Generate a rescue plan (`/emergencies/:emergencyId`)**

Request: `POST /api/v1/disruptions/:disruptionId/rescue-plans/generate` with `{ "strategy": "BALANCED" }`.

Planner result (`heuristic-v1`):

```json
{
  "rescuePlanId": "<rescue-plan-uuid>",
  "disruptionId": "<disruption-uuid>",
  "revision": 1,
  "status": "PENDING_APPROVAL",
  "plannerVersion": "heuristic-v1",
  "complete": true,
  "candidates": [
    {
      "truckId": "<truck-003-uuid>",
      "truckNumber": "TRUCK-003",
      "eligible": true,
      "proposedPallets": 4,
      "score": 91.5,
      "scoreBreakdown": { "distance": 95, "eta": 90, "capacityFit": 85, "routeCompatibility": 100 }
    }
  ],
  "rejectedCandidates": [
    {
      "truckId": "<truck-001-uuid>",
      "truckNumber": "TRUCK-001",
      "reasons": ["The affected truck is excluded from rescue candidates."]
    }
  ],
  "limitations": ["ETA scoring uses deterministic straight-line distance at 60 km/h."]
}
```

`complete` is `true` only when `uncoveredPallets === 0`, meaning every affected pallet is assigned to an eligible truck. Eligible filters: not the affected truck, status `AVAILABLE`, temperature zones cover cargo range, `availablePallets > 0`, and matching origin/destination route (missing route data scores neutral). After generation the disruption status becomes `PENDING_APPROVAL`.

**5. Approve, execute or reject (`/rescue-plans/:rescuePlanId`)**

Approve request: `POST /api/v1/rescue-plans/:rescuePlanId/approve`

```json
{ "expectedRevision": 1, "dispatcher": "Operations Team" }
```

Approve is allowed only when all of these hold:

- `plan.status === 'PENDING_APPROVAL'`
- `plan.complete === true` (otherwise the button is disabled, the amber warning is shown, and the backend rejects with `422 TRUCK_NOT_ELIGIBLE`)
- `expectedRevision` matches the plan's current `revision`
- `dispatcher` is non-empty

On success the backend runs one PostgreSQL transaction: conditionally transitions the plan to `APPROVED` (revision 2), revalidates candidate truck status/temperature/capacity and active source allocations, transfers or releases source allocations, moves rescue allocations to `RESERVED`, sets the disruption to `APPROVED`, and writes audit events. **No email is sent.** Response `200`:

```json
{
  "rescuePlanId": "<rescue-plan-uuid>",
  "disruptionId": "<disruption-uuid>",
  "revision": 2,
  "status": "APPROVED",
  "approvedBy": "Operations Team",
  "allocations": [
    {
      "truckId": "<truck-003-uuid>",
      "truckNumber": "TRUCK-003",
      "shipmentId": "<shipment-uuid>",
      "palletCount": 4,
      "status": "RESERVED"
    }
  ]
}
```

The frontend shows the toast `Rescue plan approved.` with "Allocations are reserved. Execute the rescue when ready to dispatch." and invalidates `['rescue-plan', id]`, `['emergencies']`, `['rescue-plans']`, `['trucks']`, `['bookings']`, `['dashboard']`, `['audit-logs']`, `['alerts']` and the parent emergency.

Execute request (shown only for `APPROVED` plans): `POST /api/v1/rescue-plans/:rescuePlanId/execute`

```json
{ "expectedRevision": 2, "dispatcher": "Operations Team" }
```

On success: conditional `APPROVED -> DISPATCHED` (revision 3), candidate availability/temperature revalidated, rescue allocations `DISPATCHED`, disruption `DISPATCHED`, audits written, and one best-effort dispatch email sent after commit. Response `200` matches the approve shape with `status: "DISPATCHED"`, `revision: 3` and allocations `status: "DISPATCHED"`. The frontend shows the toast `Rescue plan executed and dispatched.` only after backend confirmation; duplicate/stale execute returns `409 RESCUE_PLAN_ALREADY_PROCESSED` and sends no extra email.

Reject request: `POST /api/v1/rescue-plans/:rescuePlanId/reject`

```json
{ "expectedRevision": 1, "dispatcher": "Operations Team", "reason": "Alternative transport arranged." }
```

Reject requires a non-empty reason and only works on a pending plan (`expectedRevision`). It sets the plan to `REJECTED` (revision + 1), records dispatcher, reason and timestamp, and shows the toast `Rescue plan rejected.`. Rejected plans cannot be approved later; the disruption is also marked `REJECTED` when no other pending plan exists.

Conflict responses such as `409 RESCUE_PLAN_ALREADY_PROCESSED`, `409 RESCUE_CAPACITY_CHANGED` or `422 TRUCK_NOT_ELIGIBLE` stay visible as a plain-language alert in the decision panel, and the plan/emergency queries are invalidated so the latest server state is rendered.

**6. Truck detail slots and telemetry (`/trucks/:truckId`)**

`useTruckSlots` loads `GET /api/v1/trucks/:truckId/slots`; `TruckSlots` renders totals and per-slot badges (`Occupied` booking, `Reserved` rescue, `Available`) with shipment reference/allocation type, loading skeleton, empty and error/retry states. `useTruckTelemetry` submits `POST /api/v1/trucks/:truckId/telemetry` with the form's editable `Idempotency-Key`, `observedTemp` and optional `source`; the result panel shows either a breach (`severity`, truck status, affected pallets, link to the created/reused disruption) or a no-breach confirmation. Breach toasts use a warning; both outcomes invalidate truck, trucks, emergencies/emergency, rescue-plans, dashboard, audit and alert queries.

### Shared edit, delete and global search flows

- **Global search (`Ctrl+K` / `Cmd+K`).** The `MainLayout` header shows a search trigger that opens the command palette; `useGlobalSearch` also binds `Ctrl+K` / `Cmd+K` to toggle it and stores the open state in `src/store/commandPalette`. `GlobalSearch` (mounted once from `src/app/providers.tsx`, built on the `Command` cmdk primitives) debounces typing for 250 ms and calls `searchGlobal(q)` → `GET /api/v1/search?q=<term>`. Results are grouped as Trucks, Bookings, Emergencies, Rescue plans and Locations; selecting a result navigates and adds a `highlight` query parameter (trucks also get `search`, bookings `shipmentReference`). `useHighlightParam` reads that parameter, `DataTable` scrolls to and highlights the matching row, and the truck/booking/emergency/rescue-plan detail headers switch to their highlighted state. With an empty query the palette lists quick navigation links, and loading, empty and error (with a retry action) states render inside the palette.
- **Shared delete confirmation.** Every delete action opens the same `ConfirmDialog` template with a pending spinner, an inline error alert and a destructive confirm button; success shows a toast and invalidates the affected query keys:
  - `/trucks`: `deleteTruck` → `DELETE /api/v1/trucks/:truckId` (invalidates trucks, bookings, emergencies, emergency, rescue-plans, dashboard, alerts, audit-logs).
  - `/emergencies`: `deleteEmergency` → `DELETE /api/v1/disruptions/:disruptionId`.
  - `/rescue-plans` and the plan list on the emergency detail page: `useDeleteRescuePlan` → `deletePlan` → `DELETE /api/v1/rescue-plans/:rescuePlanId`.
- **Edit flows.** `Trucks.Layout` reuses the create form in edit mode (`updateTruck` → `PATCH /api/v1/trucks/:truckId`, sending `expectedVersion` from the loaded truck so stale edits surface `409 TRUCK_VERSION_CONFLICT`), `Bookings.Layout` edits an existing booking's shipment fields (`updateBooking` → `PATCH /api/v1/bookings/:bookingId`, `spoilageDeadline` supported), and `Emergencies.Layout` edits severity, observed temperature and description (`updateEmergency` → `PATCH /api/v1/disruptions/:disruptionId`). Booking cancellation opens the shared `ConfirmDialog` (`Cancel booking <reference>?` with Keep booking / Cancel booking actions) and calls `cancelBooking` → `POST /api/v1/bookings/:bookingId/cancel`; bookings have no delete action. Each booking, emergency, truck and rescue plan list links its first column to the corresponding detail page (`/bookings/:bookingId`, `/emergencies/:emergencyId`, `/trucks/:truckId`, `/rescue-plans/:rescuePlanId`). Create forms for bookings, emergencies and telemetry keep the Idempotency-Key field editable with a "New key" action so an operator can manually retry or reuse a key in the UI.

### Frontend route to API map

| Screen                        | Page component            | Hook                                                   | Service call                                                                                   |
| ----------------------------- | ------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `/dashboard`                  | `Dashboard.Layout`        | inline `useQuery`                                      | `getOverview` + `listTrucks`, `listBookings`, `listEmergencies` (v1)                           |
| `/trucks`                     | `Trucks.Layout`           | `useTrucks`                                            | `listTrucks`, `createTruck`, `updateTruck`, `deleteTruck` (v1)                                 |
| `/trucks/:truckId`            | `TruckDetail.Layout`      | `useTruckDetail`, `useTruckSlots`, `useTruckTelemetry` | `getTruck`, `getTruckSlots`, `submitTelemetry` (v1; telemetry requires `Idempotency-Key`)      |
| `/bookings`                   | `Bookings.Layout`         | `useBookings`                                          | `listBookings`, `createBooking`, `updateBooking`, `cancelBooking` (v1; `spoilageDeadline`)     |
| `/bookings/:bookingId`        | `BookingDetail.Layout`    | `useBookingDetail`                                     | `getBooking` (v1)                                                                              |
| `/emergencies`                | `Emergencies.Layout`      | `useEmergencies`                                       | `listEmergencies`, `createEmergency`, `updateEmergency`, `deleteEmergency` (v1 `/disruptions`) |
| `/emergencies/:emergencyId`   | `EmergencyDetail.Layout`  | `useEmergencyDetail`, `useDeleteRescuePlan`            | `getEmergency` (v1), `generatePlan` (v1), `deletePlan` (v1)                                    |
| `/rescue-plans`               | `RescuePlans.Layout`      | inline `useQuery`, `useDeleteRescuePlan`               | `listEmergencies` + `getEmergency` (v1, via `loadRescuePlans`), `deletePlan` (v1)              |
| `/rescue-plans/:rescuePlanId` | `RescuePlanDetail.Layout` | `useRescuePlanDetail`                                  | `getPlan`, `approvePlan`, `executePlan`, `rejectPlan` (v1; `expectedRevision`)                 |
| `/simulations`                | `Simulations.Layout`      | `useSimulations`                                       | `runFlashSurge`, `runRetryStorm` (v1)                                                          |
| `/audit-logs`                 | `AuditLog.Layout`         | inline `useQuery`                                      | `listAuditLogs` (v1)                                                                           |
| global shell (search trigger) | `GlobalSearch`            | `useGlobalSearch`, `useCommandPalette`                 | `searchGlobal` → `GET /api/v1/search?q=<term>`                                                 |

Marketing routes (`/`, `/privacy`, `/terms`, `/contact`) are static/local pages and make no backend calls. The dashboard overview calls `GET /api/v1/dashboard/overview` plus the list services.

## How the emergency detail page works

Route: `/emergencies/[emergencyId]` → `src/app/emergencies/[emergencyId]/page.tsx` → `EmergencyDetail.Layout`.

1. **Data loading.** `useEmergencyDetail(emergencyId)` runs a TanStack Query with key `['emergency', emergencyId]`, calling `getEmergency` → `GET /api/v1/disruptions/:emergencyId` through `services/emergencies`. The response contains the disruption, affected shipments and its rescue-plan summaries using `revision` and `disruptionId`.
2. **States.** While pending, `EmergencyDetailSkeleton` mirrors the final layout. A load failure renders `StateBlock` with a retry action. Filled data renders the page inside `MainLayout active="emergencies"`.
3. **Header and summary.** `EmergencyDetailHeader` shows a gradient header with:
   - a styled "Back to emergencies" link to `/emergencies`;
   - title `Emergency TRUCK-###`, short emergency ID, type/casing-normalized metadata chips (including `BREAKDOWN`/`DELAY`), reported/updated timestamps;
   - severity and status badges with icons;
   - four color-coded stat tiles: affected capacity (pallets) and shipment count, observed temperature, severity, and rescue-plan count with latest plan status.
4. **Main content and side panel.** The responsive grid places `EmergencyRescuePanel` as a sticky right column on large screens (first on mobile):
   - The panel explains the deterministic planner and calls `generateRescuePlan()` → `generatePlan(emergencyId, 'BALANCED')` → `POST /api/v1/disruptions/:disruptionId/rescue-plans/generate`.
   - While pending the button shows a spinner and is disabled; it also stays disabled when the emergency status is outside `DETECTED`/`PLANNING`/`PENDING_APPROVAL`/`REJECTED` (for example once the emergency is `DISPATCHED`). On success the hook stores `generatedPlanId`, shows a green "Rescue plan generated." banner with an "Open rescue plan" link to `/rescue-plans/:rescuePlanId`, and invalidates `['emergency', id]`, `['emergencies']`, `['rescue-plans']` and `['dashboard']` queries. On failure the API error message is shown in a red alert.
   - The panel also shows the latest plan summary with status/complete badges and an "Open latest plan" link, or an empty-state message when no plan exists.
   - `EmergencyReportDetails` shows the report description and truck/type/timestamps.
   - `EmergencyCargo` lists affected shipments (shipment, affected capacity (pallets), required temperature range) with a styled empty state when none are affected.
   - `EmergencyPlans` lists all plan summaries (plan ID, status, revision, planner, complete/incomplete coverage, created date, view-plan action and a delete action that opens the shared `ConfirmDialog` and calls `deletePlan` → `DELETE /api/v1/rescue-plans/:rescuePlanId`) or an empty state prompting plan generation.
5. **Editing from the list.** On `/emergencies`, each row has a pencil "Edit emergency" action next to "View details". It opens `EmergencyForm` in edit mode prefilled from the row (`emergencyToFormValues`). Truck and type are shown read-only; severity, observed temperature and description are editable. Submit calls `submitEmergency` → `updateEmergency` → `PATCH /api/v1/disruptions/:disruptionId`, then closes the modal, shows an "Emergency updated" toast and invalidates emergencies, emergency detail, rescue plans, dashboard, trucks, alerts and audit logs. Server/conflict errors remain visible inside the modal.

## How the rescue plan detail and two-step decision flow works

Route: `/rescue-plans/[rescuePlanId]` → `src/app/rescue-plans/[rescuePlanId]/page.tsx` → `RescuePlanDetail.Layout`.

1. **Data loading.** `useRescuePlanDetail(rescuePlanId)` queries `['rescue-plan', rescuePlanId]` via `getPlan` → `GET /api/v1/rescue-plans/:rescuePlanId`. The hook owns dispatcher input, reject reason, approve/execute/reject confirmation state, pending action and decision messages.
2. **Page content.** `RescuePlanHeader` shows status/completeness badges, coverage progress and decision summary. `RescueTriageAssistant` shows the local `local-heuristic · local-triage-v1` summary, recommendation badge, risk flags, candidate notes and the guardrail that deterministic eligibility/capacity checks cannot be overridden by the assistant. `RescueCandidates` ranks eligible trucks with score breakdown bars; `RescueCargo` shows per-shipment Covered/Partial/Uncovered status; `RejectedCandidates` lists filtered trucks; planner notes are displayed without duplicated incomplete-limitation text.
3. **Incomplete plans.** When `plan.complete` is false, the page shows an amber warning that only `coveredPallets / totalAffectedPallets` can be covered and links back to the emergency. The "Approve Plan" button is disabled and annotated; the hook and backend also refuse approval (`422 TRUCK_NOT_ELIGIBLE`). Rejection with a reason remains available.
4. **Approve a pending plan (step 1 of 2).**
   - The dispatcher label (default `Operations Team`) is required and recorded with the decision.
   - Clicking "Approve Plan" opens an inline confirmation block showing how many pallets are reserved on how many rescue trucks and that execution is a separate dispatch step; this requires a second click on "Confirm approve".
   - `approve()` calls `approvePlan(rescuePlanId, { expectedRevision: plan.revision, dispatcher })` → `POST /api/v1/rescue-plans/:rescuePlanId/approve`.
   - While pending, all decision controls are disabled and buttons show Approving… / Executing… / Rejecting….
   - Success shows `Rescue plan approved.` with "Allocations are reserved. Execute the rescue when ready to dispatch." and invalidates `['rescue-plan', id]`, `['emergencies']`, `['rescue-plans']`, `['trucks']`, `['bookings']`, `['dashboard']`, `['audit-logs']`, `['alerts']` and the parent emergency detail. The refetched plan shows status `APPROVED`; **no dispatch email is sent for approval**.
5. **Execute an approved plan (step 2 of 2).**
   - For an `APPROVED` plan the panel shows a "Rescue approved" summary with the reserved pallets/trucks and an "Execute rescue" button. Clicking it opens an inline confirmation ("Execute rescue?", allocation + dispatch email warning) with "Confirm execute"/"Cancel".
   - `execute()` calls `executePlan(rescuePlanId, { expectedRevision: plan.revision, dispatcher })` → `POST /api/v1/rescue-plans/:rescuePlanId/execute`.
   - Success shows `Rescue plan executed and dispatched.` only after the backend confirms; the plan becomes `DISPATCHED` (`revision` incremented), allocations are `DISPATCHED` and the backend sends one best-effort local MailHog dispatch email after commit. Query invalidation matches approval.
6. **Reject a plan.** Available only for `PENDING_APPROVAL` plans. "Reject Plan" opens an inline form requiring a rejection reason (max 500 characters). "Confirm reject" calls `reject()` → `rejectPlan(rescuePlanId, { expectedRevision: plan.revision, dispatcher, reason })` → `POST /api/v1/rescue-plans/:rescuePlanId/reject`. Success shows `Rescue plan rejected.`; recorded outcome shows the reason. Rejected plans cannot be approved later.
7. **Conflicts.** On error (for example `409 RESCUE_PLAN_ALREADY_PROCESSED`, `409 RESCUE_CAPACITY_CHANGED` or `422 TRUCK_NOT_ELIGIBLE`), the plain-language API message is shown as an alert and the plan/emergency queries are invalidated so the latest server state appears; no toast is shown on failure.
8. **Backend guarantee.** The frontend sends `expectedRevision`; the backend performs the conditional `status` + `revision` transition, completeness check, candidate revalidation and atomic allocation transfer/reserve/dispatch under PostgreSQL locks. Concurrent decisions yield one winner and the rest `409 RESCUE_PLAN_ALREADY_PROCESSED`. Full transaction details are in the [backend README](../backend/README.md).

## How the truck and booking detail pages work

Routes: `/trucks/[truckId]` → `src/app/trucks/[truckId]/page.tsx` → `TruckDetail.Layout`, and `/bookings/[bookingId]` → `src/app/bookings/[bookingId]/page.tsx` → `BookingDetail.Layout`. Both pages are linked from the first column of their list tables and highlight their header when the `highlight` query parameter matches the record id.

1. **Truck detail (`/trucks/:truckId`).** `useTruckDetail(truckId)` queries `['truck', truckId]` via `getTruck` → `GET /api/v1/trucks/:truckId`; `useTruckSlots(truckId)` queries `['truck', truckId, 'slots']` via `getTruckSlots` → `GET /api/v1/trucks/:truckId/slots`; `useTruckTelemetry(truckId)` posts readings through `submitTelemetry`. While pending, `TruckDetailSkeleton` mirrors the layout; load failures render `StateBlock` with a retry action. Filled data renders `TruckDetailHeader` (Back to trucks link, status/version/utilization summary), `TruckCapacityBreakdown` (configured pallet slots, active bookings + rescue holds, ready for new allocations), `TruckSlots` (derived totals and per-slot badges: Occupied booking / Reserved rescue / Available, shipment reference + allocation type, loading skeleton/empty/error+retry), `TruckTemperatureZones`, the sticky `TruckRouteLocation` panel with `RouteMap` plus `No route` / `No coordinates configured` fallbacks, and `TruckTelemetryForm` (react-hook-form + Zod: `observedTemp`, optional `source`, editable `Idempotency-Key` with "New key", pending disable, breach/non-breach result with severity/truck status/affected cargo and "View disruption" link, plain-language error keeping inputs).
2. **Booking detail (`/bookings/:bookingId`).** `useBookingDetail(bookingId)` queries `['booking', bookingId]` via `getBooking` → `GET /api/v1/bookings/:bookingId` with the same skeleton, error retry and highlight behaviour. Filled data renders `BookingDetailHeader` (route strip, status and urgency badges, required temperature range), `BookingShipmentDetails` (shipment reference, urgency, shipment status, delivery deadline, shipment ID and timestamps, including `deliveryBy`/`spoilageDeadline` and hub references when present; the required temperature range is shown once in the header) and `BookingAllocations` with the capacity (pallets) allocation distribution and truck links to `/trucks/:truckId`.

## How the Load Tests screen works

Route: `/simulations` → `src/app/simulations/page.tsx` → `Simulations.Layout`, reachable from the sidebar `Load Tests` item (`key: 'simulations'`, icon `zap`).

1. **Cards.** `FlashSurgeCard` and `RetryStormCard` each render an accessible heading, description and bounded react-hook-form + Zod form (attempts 2–20 default 8; capacity (pallets) 1–20 default 1; optional flash-surge truck capacity (pallets) 1–100 and strictly smaller than `attempts × palletCount`) with Run button, pending disable and plain-language error alert preserving inputs.
2. **Execution.** `useSimulations` calls `runFlashSurge` → `POST /api/v1/simulations/flash-surge` or `runRetryStorm` → `POST /api/v1/simulations/retry-storm`. Each card tracks its own pending/result/error state separately.
3. **Results.** Flash Surge shows attempts/succeeded/conflicted/failed/truck capacity (pallets)/requested capacity (pallets)/allocated capacity (pallets)/duration and a `No oversell` or `Oversold` badge; Retry Storm shows attempts/created/replayed/conflicted/failed/distinct bookings/allocated capacity (pallets)/duration and an `Idempotency held` or `Idempotency not held` badge. Values come from the backend (derived from real PostgreSQL state), never fabricated client-side.
4. **Invalidation/toasts.** Completion shows a toast and invalidates `trucks`, `bookings`, `audit-logs` and `dashboard` queries; errors also invalidate those queries and show the API message.

## Scripts

Run from `frontend/`:

| Command             | Purpose                                                       |
| ------------------- | ------------------------------------------------------------- |
| `pnpm dev`          | Next.js dev server on `http://localhost:3000`                 |
| `pnpm build`        | production build                                              |
| `pnpm start`        | run the production build on port 3000                         |
| `pnpm typecheck`    | `tsc --noEmit`                                                |
| `pnpm lint`         | ESLint                                                        |
| `pnpm lint:fix`     | ESLint with `--fix`                                           |
| `pnpm format`       | Prettier write                                                |
| `pnpm format:check` | Prettier check                                                |
| `pnpm test`         | Vitest run                                                    |
| `pnpm check`        | typecheck + lint + format:check + test (does not run `build`) |

## Environment variables

Defined in `.env.example` and parsed once with Zod in `src/config/env.ts`; never commit a real `.env`.

| Variable              | Purpose                                                                    |
| --------------------- | -------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | Backend base URL used by `services/http` (default `http://localhost:4000`) |
| `NEXT_PUBLIC_APP_ENV` | Runtime label exposed to the browser (`development`, `test`, `production`) |

## Docker Hub image

Create a **Public** repository named `cold-chain` on Docker Hub, then build and push the production frontend image from the repository root:

```bash
docker login
docker build -f frontend/Dockerfile --target runtime --build-arg NEXT_PUBLIC_API_URL=http://localhost:4000 -t "<docker_hub_username>/cold-chain:frontend-v1" ./frontend
docker push "<docker_hub_username>/cold-chain:frontend-v1"
```

- Use a distinct tag for this image under the shared `cold-chain` repository (for example `frontend-v1` or `frontend-latest`; the backend uses its own tag such as `backend-v1`).
- `NEXT_PUBLIC_API_URL` is baked into the production build, so pass the public backend URL with `--build-arg` when it is not `http://localhost:4000`.
- Optional multi-architecture build (AMD64 + ARM64):
  ```bash
  docker buildx build --platform linux/amd64,linux/arm64 --push -f frontend/Dockerfile --target runtime --build-arg NEXT_PUBLIC_API_URL=http://localhost:4000 -t "<docker_hub_username>/cold-chain:frontend-v1" ./frontend
  ```
- Verify the published tag at `https://hub.docker.com/r/<docker_hub_username>/cold-chain/tags` after pushing.

## Tests

- Page tests mock domain services and exercise real user interactions: `Trucks.Tests.tsx` (loading/empty/error states, derived capacity rows, first-column detail link, URL search + highlight, create/edit form, delete confirmation), `TruckDetail.Tests.tsx` (detail rendering, derived slots totals/OCCUPIED/RESERVED/AVAILABLE badges, slot loading/empty/error retry, telemetry form validation, editable idempotency key submission, non-breach result, breach result with severity/truck status/"View disruption" link, pending disable/reset, error retaining inputs, capacity/zone/route map states, header highlight), `Bookings.Tests.tsx` (list, first-column detail link, filters, URL highlight, cancel confirmation modal, editable Idempotency-Key, edit form), `BookingDetail.Tests.tsx` (detail rendering, error retry, header highlight), `Emergencies.Tests.tsx` (list, create with Idempotency-Key, edit, delete confirmation, `BREAKDOWN`/`DELAY` types), `EmergencyDetail.Tests.tsx` (detail rendering, rescue-plan generation, disabled generation once dispatched, header highlight, rescue-plan deletion), `RescuePlans.Tests.tsx` (list and delete confirmation), `RescuePlanDetail.Tests.tsx` (approve confirmation with `expectedRevision`, execute approved plan with confirmation and toast-only-after-success, rejection reason validation, conflict message + refetch, incomplete-plan blocking, local triage panel rendering, header highlight), `Simulations.Tests.tsx` (bounded defaults/headings, validation, flash-surge and retry-storm run/result summaries, pending disable, API error preserving inputs), `Dashboard.Tests.tsx` (skeleton, error/empty states, KPIs, chart, fleet map) and `AuditLog.Tests.tsx` (entries, tone mapping, filters). Marketing page tests cover `Landing.Tests.tsx` (content and demo, with `Parts/LandingWatchDemo.Tests.tsx` and `Parts/LandingDemo.Utils.Tests.ts`), `Privacy.Tests.tsx`, `Terms.Tests.tsx` and `Contact.Tests.tsx`.
- Page service helpers are covered by `Trucks.Services.Tests.ts` (`toTruckPayload`), `Bookings.Services.Tests.ts` (`bookingToFormValues`, edit schema) and `Simulations.Services.Tests.ts` (bounded form schemas/input mappers).
- Hook tests cover query loading, mutations, invalidation and modal/decision state: `useTrucks`, `useTruckDetail`, `useTruckSlots`, `useTruckTelemetry`, `useBookings`, `useBookingDetail`, `useEmergencies`, `useEmergencyDetail`, `useRescuePlanDetail`, `useDeleteRescuePlan`, `useSimulations`, `useGlobalSearch`, `useCommandPalette`, `useHighlightParam`, `useSidebarLayout`, `useAlertCount`, `useAlertCountSync`, `useDebouncedValue`, `useFormModal`.
- Service tests verify HTTP paths, payloads, envelopes and typed errors for every domain service (`http`, `trucks` including slots/telemetry and stale-version conflicts, `bookings` including `spoilageDeadline`, `emergencies` v1 disruptions and new types, `rescue` approve/execute/reject + conflicts, `simulations`, `search`, `audit`, `dashboard`).
- Component and store tests cover the shared building blocks across atoms, molecules, templates and organisms, including `DataTable` (sorting, column visibility, selection, pagination, highlight scrolling), `GlobalSearch`, `Command`, `ConfirmDialog`, `ErrorView` (404 and runtime error recovery), `MainLayout` (including `Load Tests` nav), `Sidebar`, `Status.Utils` (slot/type/APPROVED labels) and the `alerts` / `commandPalette` Zustand stores.

Full pre-finish verification:

```bash
cd frontend
pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

See also [`skill-docs/13-review-checklist.md`](./skill-docs/13-review-checklist.md).
