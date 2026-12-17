# Routing

Routing uses the **Next.js latest App Router**. There is no separate route table and no react-router dependency.

## Route files

| File                         | Job                                                  |
| ---------------------------- | ---------------------------------------------------- |
| `src/app/layout.tsx`         | root HTML, metadata, global CSS and providers        |
| `src/app/providers.tsx`      | client-side TanStack Query provider (`"use client"`) |
| `src/app/page.tsx`           | `/` marketing landing page entry                     |
| `src/app/dashboard/page.tsx` | `/dashboard` operations console entry                |
| `src/app/<segment>/page.tsx` | route entry for each operations screen               |

Server Components are the default. Add `"use client"` only to files that need hooks, local state, TanStack Query or browser APIs.

## Screens

Operations console routes map to component folders under `src/components/pages/operations/`:

| URL                            | Screen                                    | Component folder                    | Status |
| ------------------------------ | ----------------------------------------- | ----------------------------------- | ------ |
| `/`                            | Marketing landing page                    | `pages/marketing/Landing`           | built  |
| `/dashboard`                   | Operations overview                       | `pages/operations/Dashboard`        | built  |
| `/trucks`                      | Trucks list + create/edit                 | `pages/operations/Trucks`           | built  |
| `/bookings`                    | Bookings list + booking form              | `pages/operations/Bookings`         | built  |
| `/emergencies`                 | Emergency list + create                   | `pages/operations/Emergencies`      | built  |
| `/emergencies/[emergencyId]`   | Emergency detail + rescue plan generation | `pages/operations/EmergencyDetail`  | built  |
| `/rescue-plans`                | Rescue operations list                    | `pages/operations/RescuePlans`      | built  |
| `/rescue-plans/[rescuePlanId]` | Rescue plan detail + approve/reject       | `pages/operations/RescuePlanDetail` | built  |
| `/audit-logs`                  | Audit log list                            | `pages/operations/AuditLog`         | built  |

Route segments use lowercase kebab-case (`audit-logs`, `rescue-plans`), matching `frontend/skill-docs/05-naming-conventions.md`.

## Adding a route

1. Create or reuse the page folder under `src/components/pages/operations/<Name>`.
2. Add `src/app/<segment>/page.tsx` importing that page's Layout component; keep the entry thin and use `"use client"` only when it owns interactive state/query hooks.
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

The `/` entry (`src/app/page.tsx`) renders the marketing `Landing` page and links to `/dashboard` and `/bookings`. Each operations route renders its page Layout inside `MainLayout`; sidebar items link to the real routes above. See `frontend/skill-docs/01-architecture.md` and `frontend/skill-docs/design-system-writer/DESIGN.md` — `8. Navigation and Page Layouts` for screen layouts.
