import { asyncHandler } from '../../shared/async.js'
import { appError } from '../../shared/error.js'
import { sendSuccess } from '../../shared/http.js'
import { idempotencyKey, requestQuery } from '../../shared/request.js'
import { toLegacyEmergencyDetail } from './emergencies.adapters.js'
import * as service from './emergencies.service.js'
import {
  createEmergencySchema,
  emergencyIdParamSchema,
  listEmergenciesQuerySchema,
  updateEmergencySchema,
} from './emergencies.validation.js'
import type { CreateEmergencyInput, EmergencyListFilters, UpdateEmergencyInput } from './emergencies.types.js'

export const create = asyncHandler(async (req, res) => {
  const key = idempotencyKey(req)
  if (!key) {
    throw appError('IDEMPOTENCY_KEY_REQUIRED', 'Idempotency-Key header is required.')
  }
  const input = createEmergencySchema.parse(req.body) as CreateEmergencyInput
  const result = await service.createEmergency(input, key)
  sendSuccess(res, result, undefined, 201)
})

export const list = asyncHandler(async (req, res) => {
  const filters = listEmergenciesQuerySchema.parse(requestQuery(req)) as EmergencyListFilters
  const result = await service.listEmergencies(filters)
  sendSuccess(res, result.data, { ...result.meta })
})

export const getById = asyncHandler(async (req, res) => {
  const { emergencyId } = emergencyIdParamSchema.parse(req.params)
  const result = await service.getEmergency(emergencyId)
  sendSuccess(res, toLegacyEmergencyDetail(result))
})

export const update = asyncHandler(async (req, res) => {
  const { emergencyId } = emergencyIdParamSchema.parse(req.params)
  const input = updateEmergencySchema.parse(req.body) as UpdateEmergencyInput
  const result = await service.updateEmergency(emergencyId, input)
  sendSuccess(res, toLegacyEmergencyDetail(result))
})

export const remove = asyncHandler(async (req, res) => {
  const { emergencyId } = emergencyIdParamSchema.parse(req.params)
  const result = await service.deleteEmergency(emergencyId)
  sendSuccess(res, result)
})
