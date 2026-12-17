# State management

Server state belongs to **TanStack Query**. Local UI state belongs to the component that owns it. This prototype has no Redux store, no slices and no sagas.

## Choose the smallest home

| State                   | Home                                                             | Example                                                                     |
| ----------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------- |
| server list/detail data | TanStack Query query in page/component using `X.Services.ts`     | dashboard overview, trucks, bookings, emergencies, rescue plans, audit logs |
| mutation state          | TanStack Query `useMutation` + query invalidation                | create truck, create booking, approve/reject plan                           |
| form input              | react-hook-form + Zod validation                                 | truck create/edit, booking form, emergency form                             |
| filters/search/sort     | local state; URL search params when the view should be shareable | trucks/booking/audit filters                                                |
| dispatcher/actor label  | local demo state or simple input                                 | audit attribution; never a security boundary                                |
| modal/drawer open state | local component state                                            | confirm dialog, create/edit form modals                                     |

Ask: does another unrelated screen need this value? If yes, share the query key and service (server data) or a feature hook; do not copy server data into a global client store.

## TanStack Query pattern

Provider: `src/app/providers.tsx` wraps the app in `QueryClientProvider` (`retry: false`, `refetchOnWindowFocus: false`).

```ts
const { data, isPending, isError, error, refetch, isFetching } = useQuery({
  queryKey: ['dashboard', 'overview'],
  queryFn: loadDashboard,
  retry: false,
})
```

Query key conventions (stable, serializable, include filters):

- `['dashboard', 'overview']`
- `['trucks', 'list', filters]`, `['trucks', 'detail', truckId]`
- `['bookings', 'list', filters]`, `['bookings', 'detail', bookingId]`
- `['emergencies', 'list', filters]`, `['emergencies', 'detail', emergencyId]`
- `['rescue-plans', 'detail', planId]`, `['rescue-plans', 'list', emergencyId]`
- `['audit-logs', 'list', filters]`

Mutation flow:

1. Page/form calls a domain service through its `X.Services.ts` inside `useMutation`.
2. Disable submit/approve/reject while `isPending`.
3. On success, invalidate/refetch affected queries (for example trucks + dashboard after booking or rescue approval).
4. On failure, keep entered form data, show plain-language API error/conflict (`ApiError.message`), refresh plan/query state when a conflict means stale data, and never fake success.

Page `X.Services.ts` is a thin page-level wrapper around `services/<domain>`; the domain service owns the HTTP contract. Components never call `services/http` or `axios` directly.

## Render states

Every data view handles: loading (skeleton/text/spinner), empty (helpful next action), error (plain-language message + retry), filled data, pending mutation (disabled actions), and conflict (message + refresh). See `frontend/skill-docs/01-architecture.md` and `DESIGN.md` — `9. Loading, Empty, Error and Interaction States`.

## Current state

- `QueryClientProvider` lives in `src/app/providers.tsx`.
- `Dashboard` uses `useQuery(['dashboard', 'overview'])` through `Dashboard.Services.ts`.
- No `src/store/`, `X.Slice.ts`, or `X.Saga.ts` files exist or are planned. Do not add Redux/saga for this prototype.
- If the API returns `501 NOT_IMPLEMENTED` while a feature is still scaffolded, show the error state; do not silently substitute fake success.
