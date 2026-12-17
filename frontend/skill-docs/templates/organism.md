# Template: organism

Path: `src/components/organisms/X/`

Files: `X.Component.tsx`, `X.Types.ts`, `X.Tests.tsx`, `index.ts`. No `X.Styles.module.css`; style with Tailwind token utilities.

An organism is a page section such as a table, form, KPI row, candidate list or alert panel. It never imports a template/page, never calls HTTP directly and never holds mock objects. Add `X.Service.ts` only when the organism truly loads its own data; otherwise receive typed data via props or through a page-level TanStack Query hook.

Use cases from `frontend/skill-docs/design-system-writer/DESIGN.md` — `8. Navigation and Page Layouts`: KPI row, truck/booking/emergency tables and forms, rescue candidate list.

## X.Types.ts

```ts
export interface XItem {
  id: string
  label: string
  status?: 'success' | 'warning' | 'danger' | 'info' | 'neutral'
}

export interface XProps {
  title: string
  items?: XItem[]
  isLoading?: boolean
  error?: string
  onSelect?: (id: string) => void
  className?: string
}
```

## X.Component.tsx

```tsx
/**
 * Layer: organisms
 * Purpose: TODO one line
 * Used by: TODO
 * States: loading, empty, error, filled
 */
import { Badge, Button } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { XProps } from './X.Types'

export function X({ title, items = [], isLoading, error, onSelect, className }: XProps) {
  return (
    <section className={cn('grid gap-4 rounded-lg border border-border bg-surface p-6', className)} aria-label={title}>
      <header className="flex items-center justify-between">
        <h2>{title}</h2>
      </header>
      {isLoading ? <p role="status">Loading…</p> : null}
      {error ? (
        <div role="alert">
          <p>{error}</p>
          <Button variant="secondary">Retry</Button>
        </div>
      ) : null}
      {!isLoading && !error && items.length === 0 ? <p>No items yet.</p> : null}
      {!isLoading && !error && items.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => onSelect?.(item.id)}>
                {item.label}
              </button>
              {item.status ? <Badge label={item.status} tone={item.status} /> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
```

## Styling pattern

Use Tailwind utilities from the `@theme` tokens in `src/styles/globals.css` (`grid gap-4 rounded-lg border border-border bg-surface p-6`, typography utilities, status token colors). Never create CSS Module or separate stylesheet files; merge conditional/override classes with `cn()` from `@/utils/ClassNames.Utils`.

## X.Tests.tsx

```tsx
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { X } from './X.Component'

describe('X', () => {
  it.todo('shows the loading state')
  it.todo('shows the empty state')
  it.todo('shows the error state with retry')
  it.todo('shows conflict/disabled actions correctly')

  it('renders the title', () => {
    render(<X title="hello" />)
    expect(screen.getByRole('region', { name: 'hello' })).toBeDefined()
  })
})
```

## index.ts

```ts
export { X } from './X.Component'
export type { XProps, XItem } from './X.Types'
```

Then add `export * from './X'` to `src/components/organisms/index.ts` and add a row to `frontend/skill-docs/04-components.md`.
