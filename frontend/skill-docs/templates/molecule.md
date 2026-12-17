# Template: molecule

Path: `src/components/molecules/X/`

Files: `X.Component.tsx`, `X.Types.ts`, `X.Tests.tsx`, `index.ts`. No `X.Styles.module.css`; style with Tailwind token utilities.

A molecule combines atoms. It never calls a service and never reads a mock/store. Use Tailwind utility classes backed by tokens from `frontend/skill-docs/03-design-tokens.md`; no CSS Modules, arbitrary hex or magic spacing.

## X.Types.ts

```ts
import type { ReactNode } from 'react'

export type XVariant = 'primary' | 'secondary' | 'ghost'

export interface XProps {
  children?: ReactNode
  variant?: XVariant
  disabled?: boolean
  onAction?: () => void
  className?: string
}
```

## X.Component.tsx

```tsx
/**
 * Layer: molecules
 * Purpose: TODO one line
 * Used by: TODO
 * States: default, hover, focus, disabled, pending
 */
import { Button } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { XProps } from './X.Types'

export function X({ children, variant = 'primary', disabled, onAction, className }: XProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Button variant={variant === 'primary' ? 'primary' : 'secondary'} disabled={disabled} onClick={onAction}>
        {children}
      </Button>
    </div>
  )
}
```

## Styling pattern

Use Tailwind utilities from the `@theme` tokens in `src/styles/globals.css` (for example `flex items-center gap-2 rounded-md border border-border bg-surface p-4`). Never create CSS Module or separate stylesheet files; merge conditional/override classes with `cn()` from `@/utils/ClassNames.Utils`.

## X.Tests.tsx

```tsx
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { X } from './X.Component'

describe('X', () => {
  it.todo('does not fire when disabled')
  it.todo('shows pending state while action is pending')

  it('fires onAction on click', async () => {
    const onAction = vi.fn()
    render(<X onAction={onAction}>ok</X>)
    await userEvent.click(screen.getByRole('button', { name: 'ok' }))
    expect(onAction).toHaveBeenCalledTimes(1)
  })
})
```

## index.ts

```ts
export { X } from './X.Component'
export type { XProps, XVariant } from './X.Types'
```

Then add `export * from './X'` to `src/components/molecules/index.ts` and add a row to `frontend/skill-docs/04-components.md`.
