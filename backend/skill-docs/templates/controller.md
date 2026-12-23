# Template: controller

Path: `backend/src/features/<feature>/<feature>.controller.ts`

Controllers stay thin: parse input with Zod, call the service, send `{ data, meta? }` with `sendSuccess`, and throw typed `AppError`/`appError` for errors. Never query Prisma, compute capacity, or expose raw errors here.

```ts
import { asyncHandler } from '../../shared/async.js'
import { appError } from '../../shared/error.js'
import { sendSuccess } from '../../shared/http.js'
import * as service from './<feature>.service.js'
import { createSchema, idParamSchema, listQuerySchema } from './<feature>.validation.js'

export const list = asyncHandler(async (req, res) => {
  const filters = listQuerySchema.parse(req.query)
  const result = await service.list(filters)
  sendSuccess(res, result)
})

export const getById = asyncHandler(async (req, res) => {
  const { id } = idParamSchema.parse(req.params)
  const result = await service.getById(id)
  sendSuccess(res, result)
})

export const create = asyncHandler(async (req, res) => {
  const input = createSchema.parse(req.body)
  const idempotencyKey = req.header('Idempotency-Key')?.trim()
  if (!idempotencyKey) {
    throw appError('IDEMPOTENCY_KEY_REQUIRED', 'Idempotency-Key header is required.')
  }
  const result = await service.create(input, idempotencyKey)
  sendSuccess(res, result, undefined, 201)
})
```

## Rules

- Use `asyncHandler` for every async handler so errors reach the single error middleware.
- Parse `req.params`, `req.query`, `req.body` with the feature's Zod schemas (`.strict()`, UUID, bounded pagination).
- For `POST /api/v1/bookings` (and any idempotent route), require the `Idempotency-Key` header and pass it to the service; missing header error is `400 IDEMPOTENCY_KEY_REQUIRED`.
- Use `sendSuccess(res, data, meta?, status?)`: default 200, `201` for creates, pagination meta for list endpoints.
- Never send raw `data` without envelope; never expose stack traces, SQL or database errors.
- Use documented error codes/statuses from `skills/api-spec-writer/API.md` — `1. Conventions` (Error code catalogue); throw `appError(...)`; do not duplicate error response code in controllers.
- Controllers never recompute trusted values from client; service recomputes capacity/totals/scores.
- Request IDs / operator labels come from the request only as attribution; not authentication.
