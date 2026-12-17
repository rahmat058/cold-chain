# Template: form

Path: organism folder `src/components/organisms/XForm/` (or page-local `Parts/` when used by one screen only).

Files: `XForm.Component.tsx`, `XForm.Types.ts`, `XForm.Tests.tsx`, `index.ts` (add `XForm.Services.ts` only if validation/serialization helpers are page-specific; domain calls stay in `services/<domain>`). No `XForm.Styles.module.css`; style with Tailwind token utilities.

Rules: forms use local component state + Zod validation aligned with `skills/api-spec-writer/API.md`; submit via page `X.Services.ts` / TanStack Query `useMutation`; disable submit while pending; show inline validation errors; preserve input on API error; show conflict messages in plain language; never fake success. Inputs need visible labels; numeric/temperature fields display units (°C, pallets). Use Tailwind token utilities only (for example `rounded-md border border-border px-3 py-2`, `text-danger`).

## XForm.Types.ts

```ts
import { z } from 'zod'

export const truckFormSchema = z.object({
  truckNumber: z.string().trim().min(1).max(50),
  totalCapacity: z.coerce.number().int().positive(),
  origin: z.string().trim().min(1).max(100).optional(),
  destination: z.string().trim().min(1).max(100).optional(),
})

export type TruckFormValues = z.infer<typeof truckFormSchema>

export interface TruckFormProps {
  initialValues?: Partial<TruckFormValues>
  isPending: boolean
  apiError?: string
  onSubmit: (values: TruckFormValues) => void
}
```

## XForm.Component.tsx

```tsx
import { useState, type FormEvent } from 'react'
import type { TruckFormProps, TruckFormValues } from './XForm.Types'

export function XForm({ initialValues, isPending, apiError, onSubmit }: TruckFormProps) {
  const [values, setValues] = useState<TruckFormValues>({
    truckNumber: initialValues?.truckNumber ?? '',
    totalCapacity: initialValues?.totalCapacity ?? 1,
    origin: initialValues?.origin ?? '',
    destination: initialValues?.destination ?? '',
  })
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // TODO: validate with Zod schema; if invalid, set inline field errors and return.
    setError(null)
    onSubmit(values)
  }

  return (
    <form
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6"
      onSubmit={handleSubmit}
      noValidate>
      <label className="flex flex-col gap-1 text-sm font-medium text-text-secondary">
        Truck number
        <input
          className="rounded-md border border-border bg-surface px-3 py-2 text-md text-text-primary"
          value={values.truckNumber}
          onChange={(event) => setValues((v) => ({ ...v, truckNumber: event.target.value }))}
          disabled={isPending}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-text-secondary">
        Total capacity (pallets)
        <input
          className="rounded-md border border-border bg-surface px-3 py-2 text-md text-text-primary"
          type="number"
          min={1}
          value={values.totalCapacity}
          onChange={(event) => setValues((v) => ({ ...v, totalCapacity: Number(event.target.value) }))}
          disabled={isPending}
        />
      </label>
      {error ? (
        <p className="m-0 text-danger" role="alert">
          {error}
        </p>
      ) : null}
      {apiError ? (
        <p className="m-0 text-danger" role="alert">
          {apiError}
        </p>
      ) : null}
      <button
        className="min-h-10 rounded-md bg-brand-600 px-4 font-semibold text-text-on-brand hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-55"
        type="submit"
        disabled={isPending}>
        {isPending ? 'Saving…' : 'Save truck'}
      </button>
    </form>
  )
}
```

## XForm.Tests.tsx

```tsx
import { describe, it } from 'vitest'

describe('XForm', () => {
  it.todo('renders labels for every field')
  it.todo('shows validation errors for invalid input')
  it.todo('disables submit while pending')
  it.todo('preserves input and shows API conflict/error message')
  it.todo('calls onSubmit with valid typed values')
})
```

## Wiring

In the page, call the mutation and pass `isPending`, `apiError`, and an `onSubmit` that calls the service through `X.Services.ts`; on success invalidate affected queries (for example `['trucks']` and `['dashboard']`). Register the organism row in `frontend/skill-docs/04-components.md`.
