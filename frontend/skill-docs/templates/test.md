# Template: test

File name: `X.Tests.ts` or `X.Tests.tsx`, next to the target.

Setup is `src/test/setup.ts`. The render helper is `src/test/render.tsx` (`renderWithProviders` wraps TanStack Query). Tests import `describe/it/expect/vi` explicitly from `vitest`; never touch the network — mock the service/http module.

## Component

```tsx
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { X } from './X.Component'

describe('X', () => {
  it.todo('renders the default state')
  it.todo('renders the disabled/pending state')
  it.todo('is reachable by keyboard and has an accessible name')

  it('calls onAction on click', async () => {
    const onAction = vi.fn()
    render(<X onAction={onAction}>ok</X>)
    await userEvent.click(screen.getByRole('button', { name: 'ok' }))
    expect(onAction).toHaveBeenCalledOnce()
  })
})
```

## Page (TanStack Query states)

```tsx
import { describe, it, vi } from 'vitest'

vi.mock('./X.Services', () => ({
  loadX: vi.fn(),
}))

describe('X page', () => {
  it.todo('shows the loading state')
  it.todo('shows the empty state')
  it.todo('shows the error state with retry')
  it.todo('renders data from the service')
  it.todo('disables mutation actions while pending and shows conflict messages')
})
```

Render with `renderWithProviders` from `@/test/render`; mock `X.Services` (not network calls).

## Service

```ts
import { describe, it, vi } from 'vitest'

vi.mock('@/services/http', () => ({
  http: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}))

describe('<domain>.service', () => {
  it.todo('requests the documented endpoint')
  it.todo('maps API shape to app shape when a mapper exists')
  it.todo('throws typed ApiError on failure')
})
```

## Rule

It is acceptable to start a skeleton folder with `it.todo` markers, but changed/completed code must have real assertions for its states per `frontend/skill-docs/09-testing.md`. A test file must exist for every component/page/service folder (`X.Tests.ts/x`). No snapshots of whole pages; no network; test contract and accessibility, not CSS class names.
