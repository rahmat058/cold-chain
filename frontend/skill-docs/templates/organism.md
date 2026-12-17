# Template: organism

Path: `src/components/organisms/X/`

Files: `X.Component.tsx`, `X.Styles.module.css`, `X.Types.ts`, `X.Tests.tsx`, `index.ts`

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
import type { XProps } from './X.Types'
import styles from './X.Styles.module.css'

export function X({ title, items = [], isLoading, error, onSelect, className }: XProps) {
  const classes = [styles.root, className].filter(Boolean).join(' ')

  return (
    <section className={classes} aria-label={title}>
      <header className={styles.header}>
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
        <ul className={styles.list}>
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

## X.Styles.module.css

```css
/* Tokens only. No hex, no magic numbers. */
.root {
  display: grid;
  gap: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  padding: var(--space-6);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
```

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
