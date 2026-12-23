import { asyncHandler } from '../../shared/async.js'
import { appError } from '../../shared/error.js'
import { sendSuccess } from '../../shared/http.js'
import { idempotencyKey } from '../../shared/request.js'
import * as service from './telemetry.service.js'
import type { TelemetryInput } from './telemetry.types.js'
import { ingestTelemetrySchema, telemetryTruckParamSchema } from './telemetry.validation.js'

export const ingest = asyncHandler(async (req, res) => {
  const key = idempotencyKey(req)
  if (!key) {
    throw appError('IDEMPOTENCY_KEY_REQUIRED', 'Idempotency-Key header is required.')
  }
  const { truckId } = telemetryTruckParamSchema.parse(req.params)
  const input = ingestTelemetrySchema.parse(req.body) as TelemetryInput
  const result = await service.ingestTelemetry(truckId, input, key)
  sendSuccess(res, result, undefined, 201)
})
