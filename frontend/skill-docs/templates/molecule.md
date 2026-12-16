# Template: molecule

Path: `src/components/molecules/X/`

Files: `X.Component.tsx`, `X.Styles.module.css`, `X.Types.ts`, `X.Tests.tsx`, `index.ts`

A molecule combines atoms. It never calls a service and never reads a mock/store. Use tokens from `frontend/skill-docs/03-design-tokens.md`; no hex or magic spacing.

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
import type { XProps } from './X.Types'
import styles from './X.Styles.module.css'

export function X({ children, variant = 'primary', disabled, onAction, className }: XProps) {
  const classes = [styles.root, className].filter(Boolean).join(' ')
  return (
    <div className={classes}>
      <Button variant={variant === 'primary' ? 'primary' : 'secondary'} disabled={disabled} onClick={onAction}>
        {children}
      </Button>
    </div>
  )
}
```

## X.Styles.module.css

```css
/* Tokens only. No hex, no magic numbers. */
.root {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
```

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
