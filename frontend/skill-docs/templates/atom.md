# Template: atom

Path: `src/components/atoms/X/`

Files: `X.Component.tsx`, `X.Types.ts`, `X.Tests.tsx`, `index.ts`. No `X.Styles.module.css`; style with Tailwind token utilities.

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
import { cn } from '@/utils/ClassNames.Utils'
import type { XProps } from './X.Types'

export function X({ children, className }: XProps) {
  return <span className={cn('inline-flex items-center gap-1', className)}>{children}</span>
}
```

## Styling pattern

Use Tailwind utilities from the `@theme` tokens in `src/styles/globals.css` (for example `bg-brand-600`, `text-text-primary`, `p-2`, `rounded-md`). Never create CSS Module or separate stylesheet files; use `cn()` from `@/utils/ClassNames.Utils` for conditional/merged classes and no arbitrary hex or spacing utilities.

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
