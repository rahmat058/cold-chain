# Template: validation

Path: `backend/src/features/<feature>/<feature>.validation.ts`

Use Zod at the HTTP boundary. Use `.strict()` to reject unknown fields; validate every param/body/query; keep schemas exported for controllers and tests.

```ts
import { z } from 'zod'

export const idParamSchema = z.object({ id: z.string().uuid() }).strict()

export const listQuerySchema = z
  .object({
    status: z.enum(['AVAILABLE', 'IN_TRANSIT', 'OUT_OF_SERVICE', 'MAINTENANCE']).optional(),
    search: z.string().trim().min(1).max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()

export const temperatureZoneSchema = z
  .object({ minTemp: z.number().finite(), maxTemp: z.number().finite() })
  .strict()
  .refine((zone) => zone.minTemp <= zone.maxTemp, {
    message: 'minTemp must be less than or equal to maxTemp',
  })

export const createSchema = z
  .object({
    reference: z.string().trim().min(1).max(80),
    palletCount: z.number().int().positive(),
    requiredMinTemp: z.number().finite(),
    requiredMaxTemp: z.number().finite(),
    temperatureZones: z.array(temperatureZoneSchema).min(1).optional(),
  })
  .strict()
  .refine((value) => value.requiredMinTemp <= value.requiredMaxTemp, {
    message: 'requiredMinTemp must be less than or equal to requiredMaxTemp',
  })
```

## Rules

- UUID params: `z.string().uuid()`.
- Positive integers for pallet counts/capacity; finite temperatures with `min <= max`.
- Non-empty length-limited strings for truck number, shipment reference, idempotency key, descriptions.
- Enum fields use supported contract values only; no client-supplied totals/capacity/score/eligibility.
- Pagination bounded: default page 1, default limit 20, maximum 100; support documented filters per endpoint.
- DB check constraints exist in migrations where Prisma cannot express them (`totalCapacity > 0`, pallet > 0, temp min<=max, coordinate bounds).
- Reject unknown fields with `.strict()`; use `.partial()` for PATCH and require at least one field.
- Validation errors are handled by `errorHandler` as `400 VALIDATION_ERROR` with Zod issues in details; no raw stack traces.
- Keep schemas aligned with `skills/api-spec-writer/API.md` — `11. Validation Rules` — and backend tests.
