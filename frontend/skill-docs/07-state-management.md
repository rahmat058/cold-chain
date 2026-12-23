# State management

Server state belongs to **TanStack Query**. Shared global UI state belongs to a small **Zustand** store under `src/store/`. Local UI state belongs to the hook or component that owns it. This prototype has no Redux store, no slices and no sagas.

## Choose the smallest home

| State                   | Home                                                                             | Example                                                                     |
| ----------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| server list/detail data | TanStack Query query in page/hook using `X.Services.ts`                          | dashboard overview, trucks, bookings, emergencies, rescue plans, audit logs |
| mutation state          | TanStack Query `useMutation` + query invalidation                                | create truck, create booking, approve/reject plan                           |
| shared global UI state  | Zustand store in `src/store/<domain>/`, read through a hook in `src/hooks/useX/` | notification alert badge count shared by the sidebar and navbar             |
| reusable/screen state   | hook in `src/hooks/useX/` (folder-per-hook, tested)                              | sidebar layout state, modal form lifecycle, page filters/query/mutation     |
| form input              | react-hook-form + Zod validation                                                 | truck create/edit, booking form, emergency form                             |
| filters/search/sort     | local state inside the screen hook; URL search params when the view is shareable | trucks/booking/audit filters                                                |
| dispatcher/actor label  | local demo state or simple input                                                 | audit attribution; never a security boundary                                |
| modal/drawer open state | local state or the shared `useFormModal` hook                                    | confirm dialog, create/edit form modals                                     |

Ask: does another unrelated screen need this value? If it is server list/detail data, share the query key and service; never copy it into Zustand. If it is small client UI state shared by unrelated components (for example the notification alert badge count), use a Zustand store and read it through a hook. If one screen owns it, keep it in a hook or local state.

## Zustand pattern

- Stores live in `src/store/<domain>/` with `<domain>.store.ts`, `<domain>.types.ts`, `index.ts` and tests; export through `src/store/index.ts`.
- Keep the store small and serializable: only shared UI values and explicit actions, never server lists/details.
- Read the store through a focused hook (`src/hooks/useX/useX.ts`); components import the hook, not `create`.
- Server-derived counts (for example active emergencies from `GET /api/v1/dashboard/overview`) are synchronized by a query hook (`useAlertCountSync`, mounted once in `src/app/providers.tsx`) which writes the summary into the store. Mutations that can change the count invalidate `['alerts']` so the query refetches.
- Never use Zustand for capacity, totals, eligibility or allocation data; those remain in TanStack Query and the backend.

```ts
// src/store/alerts/alerts.store.ts
export const useAlertStore = create<AlertState>()((set) => ({
  alertCount: 0,
  setAlertCount: (count) => set({ alertCount: Math.max(0, count) }),
}))

// src/hooks/useAlertCount/useAlertCount.ts
export function useAlertCount() {
  return useAlertStore((state) => state.alertCount)
}
```

## Hooks

- Reusable stateful logic and screen data/state hooks live under `src/hooks/useX/` (`useX.ts`, `index.ts`, `useX.Tests.ts`); hooks never return JSX.
- Keep views declarative: data fetching, filters, modal lifecycle, mutations and handlers belong in hooks; page layouts wire props into atoms/molecules/organisms.
- Hooks call domain services (never `services/http` directly) and own TanStack Query keys/invalidations. `services/`, `utils/` and `store/` never import React or hooks.

## TanStack Query pattern

Provider: `src/app/providers.tsx` wraps the app in `QueryClientProvider` (`retry: false`, `refetchOnWindowFocus: false`) and runs the global UI sync hooks.

```ts
const { data, isPending, isError, error, refetch, isFetching } = useQuery({
  queryKey: ['dashboard', 'overview'],
  queryFn: loadDashboard,
  retry: false,
})
```

Query key conventions (stable, serializable, include filters):

- `['dashboard', 'overview']`
- `['alerts', 'active-emergencies']`
- `['trucks', 'list', filters]`, `['trucks', 'detail', truckId]`
- `['bookings', 'list', filters]`, `['bookings', 'detail', bookingId]`
- `['emergencies', 'list', filters]`, `['emergencies', 'detail', emergencyId]`
- `['rescue-plans', 'detail', planId]`, `['rescue-plans', 'list', emergencyId]`
- `['audit-logs', 'list', filters]`

Mutation flow:

1. Hook/form calls a domain service through its `X.Services.ts` inside `useMutation`.
2. Disable submit/approve/reject while `isPending`.
3. On success, invalidate/refetch affected queries (for example trucks + dashboard + alerts after emergency or rescue decisions).
4. On failure, keep entered form data, show plain-language API error/conflict (`ApiError.message`), refresh plan/query state when a conflict means stale data, and never fake success.

Page `X.Services.ts` is a thin page-level wrapper around `services/<domain>`; the domain service owns the HTTP contract. Components never call `services/http` or `axios` directly.

## Render states

Every data view handles: loading (skeleton/text/spinner), empty (helpful next action), error (plain-language message + retry), filled data, pending mutation (disabled actions), and conflict (message + refresh). See `frontend/skill-docs/01-architecture.md` and `DESIGN.md` — `9. Loading, Empty, Error and Interaction States`.

## Current state

- `QueryClientProvider` and `useAlertCountSync` live in `src/app/providers.tsx`; `GlobalSearch` is mounted there too so global search is available on every route without layouts fetching data.
- Zustand stores: `src/store/alerts/alerts.store.ts` holds the global alert badge count shared by the sidebar and navbar; `src/store/commandPalette/commandPalette.store.ts` holds only the global search palette open state.
- Hooks: `useAlertCount`, `useAlertCountSync`, `useCommandPalette`, `useGlobalSearch`, `useHighlightParam`, `useSidebarLayout`, `useFormModal`, `useDeleteRescuePlan`, `useTrucks`, `useTruckDetail`, `useBookings`, `useBookingDetail`, `useEmergencies`, `useEmergencyDetail`, `useRescuePlanDetail`, `useDebouncedValue`, `useIsMobile`.
- Server lists/details remain in TanStack Query; no Redux, `X.Slice.ts` or `X.Saga.ts` files exist or are planned.
- If the API returns `501 NOT_IMPLEMENTED` while a feature is still scaffolded, show the error state; do not silently substitute fake success.
