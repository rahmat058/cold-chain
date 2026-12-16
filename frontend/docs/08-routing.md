# Routing

Routing uses the **Next.js latest App Router**. There is no separate route table and no react-router dependency.

## Route files

| File | Job |
|---|---|
| `src/app/layout.tsx` | root HTML, metadata, global CSS and providers |
| `src/app/providers.tsx` | client-side TanStack Query provider (`"use client"`) |
| `src/app/page.tsx` | `/` operations console entry |
| `src/app/<segment>/page.tsx` | future route entry for an operations screen |

Server Components are the default. Add `"use client"` only to files that need hooks, local state or browser APIs (as `page.tsx` and `providers.tsx` do today).

## Screens

Operations console routes map to component folders under `src/components/pages/operations/`:

| URL | Screen | Component folder |
|---|---|---|
| `/` | Operations overview | `pages/operations/Dashboard` |
| `/trucks` | Trucks list + create/edit | `pages/operations/Trucks` (planned) |
| `/bookings` | Bookings list + booking form | `pages/operations/Bookings` (planned) |
| `/emergencies` | Emergency list + create | `pages/operations/Emergencies` (planned) |
| `/emergencies/[emergencyId]` | Emergency detail + rescue plan generation | `pages/operations/EmergencyDetail` (planned) |
| `/rescue-plans/[rescuePlanId]` | Rescue plan detail + approve/reject | `pages/operations/RescuePlanDetail` (planned) |
| `/audit-logs` | Audit log list | `pages/operations/AuditLog` (planned) |

## Adding a route

1. Create or reuse the page folder under `src/components/pages/operations/<Name>`.
2. Add `src/app/<segment>/page.tsx` importing that page's Layout component.
3. Mark the route entry `"use client"` only when it owns interactive state; otherwise keep it a Server Component.
4. Keep all data calls in services; route entries never call `http` or `axios` directly.
5. Add the component registry row in `docs/04-components.md`.
6. Run `pnpm check:structure`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

## Hard rules

| Rule | Why |
|---|---|
| A page never imports another page | pages stay independent |
| One route entry per screen | routes and page components stay clear |
| No data fetching in layouts | layouts own the shell only |
| No react-router or manual route maps | Next.js App Router is the routing layer |
