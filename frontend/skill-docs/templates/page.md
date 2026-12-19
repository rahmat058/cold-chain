# Template: page

Path: `src/components/pages/operations/X/` + route entry `src/app/<segment>/page.tsx`

## File set

```
components/pages/operations/X/
├── X.Layout.tsx
├── X.Types.ts
├── X.Tests.tsx
├── X.Services.ts          (only when the screen loads/mutates data)
├── Parts/                 (only when the screen has page-local parts)
└── index.ts
```

Do **not** create `X.Slice.ts` or `X.Saga.ts`; use TanStack Query for server state, hooks (`src/hooks/useX/`) for screen logic, Zustand only for small shared global UI state, and local state for UI per `frontend/skill-docs/07-state-management.md`. Pages never import other pages. Pages render screen content; route entries in `src/app/` stay thin and follow `frontend/skill-docs/08-routing.md`.

## X.Types.ts

```ts
export interface XQuery {
  search?: string
  page?: number
  limit?: number
}
```

## X.Services.ts (when data is needed)

```ts
/**
 * Page-level wrapper over services/<domain>.
 * Keep this thin; HTTP lives in services/<domain> -> services/http.
 */
export { listX as loadX } from '@/services/x'
```

## X.Layout.tsx

```tsx
'use client'

/**
 * Layer: pages
 * Purpose: TODO one line
 * Route: TODO path
 * States: loading, empty, error, filled, pending, conflict
 */
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/atoms'
import { loadX } from './X.Services'

const rootClasses = 'flex flex-col gap-6'

export function X() {
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['x', 'list'],
    queryFn: loadX,
    retry: false,
  })

  if (isPending) {
    return (
      <section className={rootClasses} aria-busy="true" aria-live="polite">
        Loading…
      </section>
    )
  }

  if (isError) {
    return (
      <section className={rootClasses}>
        <h1 className="m-0 text-display leading-tight font-bold">X</h1>
        <div
          className="flex flex-col gap-3 rounded-lg border border-danger/35 bg-danger/10 p-6 text-danger"
          role="alert">
          <p>{error instanceof Error ? error.message : 'Unable to load X.'}</p>
          <Button variant="secondary" disabled={isFetching} onClick={() => void refetch()}>
            {isFetching ? 'Retrying…' : 'Retry'}
          </Button>
        </div>
      </section>
    )
  }

  if (!data || (Array.isArray(data) && data.length === 0)) {
    return (
      <section className={rootClasses}>
        <h1 className="m-0 text-display leading-tight font-bold">X</h1>
        <p className="m-0 rounded-lg border border-border bg-surface p-6 text-text-secondary">No data yet.</p>
      </section>
    )
  }

  return (
    <section className={rootClasses}>
      <h1 className="m-0 text-display leading-tight font-bold">X</h1>
      {/* render organisms/tables/forms with real API data; invalidate queries after mutations */}
    </section>
  )
}
```

Drop the query snippet when the page has no data; keep local state for form input. Mark the file `"use client"` only when it uses hooks/state/query.

## X.Tests.tsx

```tsx
import { describe, it } from 'vitest'

describe('X page', () => {
  it.todo('shows the loading state')
  it.todo('shows the empty state')
  it.todo('shows the error state and retry action')
  it.todo('renders data from the service')
  it.todo('disables mutation actions while pending and shows conflict messages')
})
```

## index.ts

```ts
export { X } from './X.Layout'
```

## Route entry

Add `src/app/<segment>/page.tsx` following `frontend/skill-docs/08-routing.md`:

```tsx
'use client'

import { useState } from 'react'
import { X } from '@/components/pages/operations/X'
import { MainLayout, type OperationsSection } from '@/components/templates'

export default function XPage() {
  const [active, setActive] = useState<OperationsSection>('trucks')
  return (
    <MainLayout active={active} onNavigate={setActive}>
      <X />
    </MainLayout>
  )
}
```

Adapt the shell/active section to the segment you are wiring; do not duplicate the shell inside page `Parts/`. Register the page in `frontend/skill-docs/04-components.md` and update `frontend/skill-docs/08-routing.md`, `frontend/skill-docs/11-roadmap.md`.
