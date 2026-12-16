# Template: atom

Path: `src/components/atoms/X/`

Files: `X.Component.tsx`, `X.Styles.module.css`, `X.Types.ts`, `X.Tests.tsx`, `index.ts`

Before creating: read `frontend/skill-docs/03-design-tokens.md`, `frontend/skill-docs/04-components.md`, `frontend/skill-docs/05-naming-conventions.md` and `frontend/skill-docs/12-contributing.md`. Check whether an existing atom (`Button`, `Badge`) can be reused. Atoms have no API, state or service imports.

## X.Types.ts

```ts
import type { ReactNode } from 'react'

export interface XProps {
  children?: ReactNode
  className?: string
}
```

## X.Component.tsx

```tsx
/**
 * Layer: atoms
 * Purpose: TODO one line
 * Used by: TODO
 */
import type { XProps } from './X.Types'
import styles from './X.Styles.module.css'

export function X({ children, className }: XProps) {
  const classes = [styles.root, className].filter(Boolean).join(' ')
  return <span className={classes}>{children}</span>
}
```

## X.Styles.module.css

```css
/* Tokens only. No hex, no magic numbers. */
.root {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}
```

## X.Tests.tsx

```tsx
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { X } from './X.Component'

describe('X', () => {
  it.todo('renders each supported variant')

  it('renders children', () => {
    render(<X>hello</X>)
    expect(screen.getByText('hello')).toBeDefined()
  })
})
```

## index.ts

```ts
export { X } from './X.Component'
export type { XProps } from './X.Types'
```

Then add `export * from './X'` to `src/components/atoms/index.ts` and add a row to `frontend/skill-docs/04-components.md` (`| atoms | X | purpose | components/atoms/X | built |`).
