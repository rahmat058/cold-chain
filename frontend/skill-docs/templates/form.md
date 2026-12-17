# Template: form

Path: organism folder `src/components/organisms/XForm/` (or page-local `Parts/` when used by one screen only).

Files: `XForm.Component.tsx`, `XForm.Types.ts`, `XForm.Tests.tsx`, `index.ts` (add `XForm.Services.ts` only if validation/serialization helpers are page-specific; domain calls stay in `services/<domain>`). No `XForm.Styles.module.css`; style with Tailwind token utilities.

Rules: forms use `react-hook-form` with `@hookform/resolvers/zod` and Zod validation aligned with `skills/api-spec-writer/API.md`; open forms in the centered `Modal` template when adding/editing from a list; submit via page `X.Services.ts` / TanStack Query `useMutation`; disable submit while pending; show inline validation errors; preserve input on API error; show conflict messages in plain language; never fake success. Inputs need visible labels; numeric/temperature fields display units (°C, pallets). Use Tailwind token utilities only (for example `rounded-md border border-border px-3 py-2`, `text-danger`).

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
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Input } from '@/components/atoms'
import { FormField } from '@/components/molecules'
import type { XFormProps, XFormValues } from './XForm.Types'

const xFormSchema = z.object({
  truckNumber: z.string().trim().min(1, 'Truck number is required.').max(50),
  totalCapacity: z.string().trim().min(1, 'Capacity is required.'),
  origin: z.string().trim().max(100),
  destination: z.string().trim().max(100),
})

export function XForm({ initialValues, isPending, apiError, onSubmit }: XFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<XFormValues>({
    resolver: zodResolver(xFormSchema),
    defaultValues: {
      truckNumber: initialValues?.truckNumber ?? '',
      totalCapacity: initialValues?.totalCapacity ?? '',
      origin: initialValues?.origin ?? '',
      destination: initialValues?.destination ?? '',
    },
  })

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormField label="Truck number" htmlFor="truck-number" error={errors.truckNumber?.message}>
        <Input
          id="truck-number"
          invalid={Boolean(errors.truckNumber)}
          disabled={isPending}
          {...register('truckNumber')}
        />
      </FormField>
      <FormField label="Total capacity (pallets)" htmlFor="truck-capacity" error={errors.totalCapacity?.message}>
        <Input
          id="truck-capacity"
          type="number"
          min={1}
          invalid={Boolean(errors.totalCapacity)}
          disabled={isPending}
          {...register('totalCapacity')}
        />
      </FormField>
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
