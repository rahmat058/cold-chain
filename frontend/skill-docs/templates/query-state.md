# Template: query state (TanStack Query)

Use this instead of Redux slices/sagas. Provider: `src/app/providers.tsx`. Data calls go through `X.Services.ts` → `services/<domain>` → `services/http`. Zustand stores under `src/store/` are only for small shared global UI state (e.g. the alert badge count), never server lists/details.

## Page/service contract

`X.Services.ts` stays thin:

```ts
export { listTrucks as loadTrucks } from '@/services/trucks'
```

Query keys are stable and include filters:

```ts
const dashboardKey = ['dashboard', 'overview']
const trucksListKey = (filters: TruckListFilters) => ['trucks', 'list', filters]
const truckDetailKey = (truckId: string) => ['trucks', 'detail', truckId]
const bookingsListKey = (filters: BookingListFilters) => ['bookings', 'list', filters]
```

## Query pattern

```tsx
'use client'

import { useQuery } from '@tanstack/react-query'
import { loadTrucks } from './Trucks.Services'
import type { TruckListFilters } from './Trucks.Types'

export function useTrucks(filters: TruckListFilters) {
  return useQuery({
    queryKey: ['trucks', 'list', filters],
    queryFn: () => loadTrucks(filters),
    retry: false,
  })
}
```

Render states from `useQuery`: `isPending` (loading/skeleton), `isError` (plain-language error + Retry button, disable while `isFetching`), empty (`data.length === 0` with next action), filled data. Never show fake data on failure.

## Mutation pattern

```tsx
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createTruck } from './Trucks.Services'

const queryClient = useQueryClient()
const mutation = useMutation({
  mutationFn: createTruck,
  onSuccess: async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['trucks'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ])
  },
})
```

- Disable submit/approve/reject while `mutation.isPending`; show loading label.
- Preserve form input on error; show `ApiError.message` plainly; for conflicts (capacity changed, already processed, idempotency key reused) refresh affected queries.
- On success update UI only after the backend confirms; refresh/invalidate affected queries.
- No `useState` copy of server data; server data never goes into Zustand/Redux; no Redux/store/slice/saga for server state.

## Rules

| Rule                                            | Why                                             |
| ----------------------------------------------- | ----------------------------------------------- |
| server state lives in TanStack Query            | consistent cache, invalidation and retry states |
| page `X.Services.ts` wraps domain service       | stays thin; swap/mocks stay in data layer       |
| every query handles loading/empty/error/filled  | assignment UI requirements                      |
| every mutation handles pending/conflict/refresh | no fake success                                 |
| one query key per resource/filter               | predictable invalidation                        |
