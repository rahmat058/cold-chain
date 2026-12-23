import { asyncHandler } from '../../shared/async.js'
import { sendSuccess } from '../../shared/http.js'
import * as service from './simulations.service.js'
import type { FlashSurgeInput, RetryStormInput } from './simulations.types.js'
import { flashSurgeSchema, retryStormSchema } from './simulations.validation.js'

export const flashSurge = asyncHandler(async (req, res) => {
  const input = flashSurgeSchema.parse(req.body ?? {}) as FlashSurgeInput
  const result = await service.runFlashSurge(input)
  sendSuccess(res, result)
})

export const retryStorm = asyncHandler(async (req, res) => {
  const input = retryStormSchema.parse(req.body ?? {}) as RetryStormInput
  const result = await service.runRetryStorm(input)
  sendSuccess(res, result)
})
