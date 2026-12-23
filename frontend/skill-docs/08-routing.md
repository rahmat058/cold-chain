# Routing

Routing uses the **Next.js latest App Router**. There is no separate route table and no react-router dependency.

## Route files

| File                           | Job                                                  |
| ------------------------------ | ---------------------------------------------------- |
| `src/app/layout.tsx`           | root HTML, metadata, global CSS and providers        |
| `src/app/providers.tsx`        | client-side TanStack Query/Tooltip/Toast providers   |
| `src/app/page.tsx`             | `/` marketing landing page entry                     |
| `src/app/privacy/page.tsx`     | `/privacy` marketing privacy policy entry            |
| `src/app/terms/page.tsx`       | `/terms` marketing terms of service entry            |
| `src/app/contact/page.tsx`     | `/contact` marketing contact page entry              |
| `src/app/dashboard/page.tsx`   | `/dashboard` operations console entry                |
| `src/app/simulations/page.tsx` | `/simulations` load tests operations entry           |
| `src/app/<segment>/page.tsx`   | route entry for each operations screen               |
| `src/app/not-found.tsx`        | global 404 screen rendered through `ErrorView`       |
| `src/app/error.tsx`            | global route error boundary with retry (`ErrorView`) |

Server Components are the default. Add `"use client"` only to files that need hooks, local state, TanStack Query or browser APIs.

## Screens

Marketing routes map to page folders under `src/components/pages/marketing/`; operations routes map to `src/components/pages/operations/`:

| URL                            | Screen                                                    | Component folder                    | Status |
| ------------------------------ | --------------------------------------------------------- | ----------------------------------- | ------ |
| `/`                            | Marketing landing page                                    | `pages/marketing/Landing`           | built  |
| `/privacy`                     | Marketing privacy policy                                  | `pages/marketing/Privacy`           | built  |
| `/terms`                       | Marketing terms of service                                | `pages/marketing/Terms`             | built  |
| `/contact`                     | Marketing contact page                                    | `pages/marketing/Contact`           | built  |
| `/dashboard`                   | Operations overview                                       | `pages/operations/Dashboard`        | built  |
| `/trucks`                      | Trucks list + create/edit                                 | `pages/operations/Trucks`           | built  |
| `/trucks/[truckId]`            | Truck detail with capacity, slots, telemetry and location | `pages/operations/TruckDetail`      | built  |
| `/bookings`                    | Bookings list + booking form                              | `pages/operations/Bookings`         | built  |
| `/bookings/[bookingId]`        | Booking detail with allocations                           | `pages/operations/BookingDetail`    | built  |
| `/emergencies`                 | Emergency list + create/edit                              | `pages/operations/Emergencies`      | built  |
| `/emergencies/[emergencyId]`   | Emergency detail + rescue plan generation                 | `pages/operations/EmergencyDetail`  | built  |
| `/rescue-plans`                | Rescue operations list                                    | `pages/operations/RescuePlans`      | built  |
| `/rescue-plans/[rescuePlanId]` | Rescue plan detail + approve/execute/reject               | `pages/operations/RescuePlanDetail` | built  |
| `/simulations`                 | Load Tests (Flash Surge + Retry Storm)                    | `pages/operations/Simulations`      | built  |
| `/audit-logs`                  | Audit log list                                            | `pages/operations/AuditLog`         | built  |

Route segments use lowercase kebab-case (`audit-logs`, `rescue-plans`), matching `frontend/skill-docs/05-naming-conventions.md`.

## Query params and deep links

Global search results deep-link into list and detail screens with optional filter and highlight query parameters. Route entries whose screen reads `useSearchParams` are wrapped in a `<Suspense>` boundary so `next build` can prerender them:

| URL parameter pattern                                     | Screen behavior                                                                                  |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `/trucks?search=<term>&highlight=<truckId>`               | initializes and syncs the truck search filter; highlights and scrolls the matching truck row     |
| `/trucks/[truckId]?highlight=<truckId>`                   | highlights and scrolls the truck detail header when the id matches the current truck             |
| `/bookings?shipmentReference=<ref>&highlight=<bookingId>` | initializes and syncs the shipment reference filter; highlights and scrolls the matching booking |
| `/bookings/[bookingId]?highlight=<bookingId>`             | highlights and scrolls the booking detail header when the id matches the current booking         |
| `/emergencies/[emergencyId]?highlight=<emergencyId>`      | highlights and scrolls the emergency header when the id matches the current emergency            |
| `/rescue-plans/[rescuePlanId]?highlight=<rescuePlanId>`   | highlights and scrolls the rescue plan header when the id matches the current rescue plan        |

- `src/app/trucks/page.tsx`, `src/app/trucks/[truckId]/page.tsx`, `src/app/bookings/page.tsx`, `src/app/bookings/[bookingId]/page.tsx`, `src/app/emergencies/[emergencyId]/page.tsx` and `src/app/rescue-plans/[rescuePlanId]/page.tsx` wrap their page Layout in `<Suspense>` because their hooks read `useSearchParams` (`useTrucks`, `useTruckDetail`, `useBookings`, `useBookingDetail`, `useHighlightParam`).
- The global search palette (`GlobalSearch`) is mounted once in `src/app/providers.tsx`, not in each layout, so layouts never fetch search data and every route shares Ctrl+K / Cmd+K access.
- Audit log stays read-only append-only; it has no edit or delete deep links.

## Adding a route

1. Create or reuse the page folder under `src/components/pages/operations/<Name>` (or `marketing/<Name>`).
2. Add `src/app/<segment>/page.tsx` importing that page's Layout component; export route `metadata` for marketing pages; keep the entry thin and use `"use client"` only when it owns interactive state/query hooks.
3. Keep all data calls in services; route entries never call `http` or `axios` directly.
4. Add the component registry row in `frontend/skill-docs/04-components.md` and update `frontend/skill-docs/11-roadmap.md`.
5. Update the page frontend/skill-docs/route mapping in this document.
6. Review `frontend/skill-docs/13-review-checklist.md` and run `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`.

## Hard rules

| Rule                                          | Why                                             |
| --------------------------------------------- | ----------------------------------------------- |
| A page never imports another page             | pages stay independent                          |
| One route entry per screen                    | routes and page components stay clear           |
| No data fetching in layouts                   | layouts own the shell only                      |
| No react-router or manual route maps          | Next.js App Router is the routing layer         |
| Dynamic segments stay out of the API contract | API paths and screen routes are separate layers |

The `/` entry (`src/app/page.tsx`) renders the marketing `Landing` page, and `/privacy`, `/terms` and `/contact` render the marketing Privacy, Terms and Contact pages inside the shared `MarketingLayout` shell. Marketing routes link to `/dashboard` and `/bookings`. Each operations route renders its page Layout inside `MainLayout`; sidebar items link to the real routes above. See `frontend/skill-docs/01-architecture.md` and `frontend/skill-docs/design-system-writer/DESIGN.md` — `8. Navigation and Page Layouts` for screen layouts.
