import { asyncHandler } from '../../shared/async.js'
import { appError } from '../../shared/error.js'
import { sendSuccess } from '../../shared/http.js'
import { idempotencyKey, requestQuery } from '../../shared/request.js'
import type {
  CreateEmergencyInput,
  EmergencyListFilters,
  UpdateEmergencyInput,
} from '../emergencies/emergencies.types.js'
import type {
  ApproveRescuePlanInput,
  ExecuteRescuePlanInput,
  RejectRescuePlanInput,
  RescuePlanGenerationInput,
} from '../rescue/rescue.types.js'
import * as service from './disruptions.service.js'
import {
  approveRescuePlanSchema,
  createDisruptionSchema,
  disruptionIdParamSchema,
  executeRescuePlanSchema,
  generateRescuePlanSchema,
  listDisruptionsQuerySchema,
  rejectRescuePlanSchema,
  updateDisruptionSchema,
  v1RescuePlanParamSchema,
} from './disruptions.validation.js'

export const create = asyncHandler(async (req, res) => {
  const key = idempotencyKey(req)
  if (!key) {
    throw appError('IDEMPOTENCY_KEY_REQUIRED', 'Idempotency-Key header is required.')
  }
  const input = createDisruptionSchema.parse(req.body) as CreateEmergencyInput
  const result = await service.createDisruption(input, key)
  sendSuccess(res, result, undefined, 201)
})

export const list = asyncHandler(async (req, res) => {
  const filters = listDisruptionsQuerySchema.parse(requestQuery(req)) as EmergencyListFilters
  const result = await service.listDisruptions(filters)
  sendSuccess(res, result.data, { ...result.meta })
})

export const getById = asyncHandler(async (req, res) => {
  const { disruptionId } = disruptionIdParamSchema.parse(req.params)
  const result = await service.getDisruption(disruptionId)
  sendSuccess(res, result)
})

export const update = asyncHandler(async (req, res) => {
  const { disruptionId } = disruptionIdParamSchema.parse(req.params)
  const input = updateDisruptionSchema.parse(req.body) as UpdateEmergencyInput
  const result = await service.updateDisruption(disruptionId, input)
  sendSuccess(res, result)
})

export const remove = asyncHandler(async (req, res) => {
  const { disruptionId } = disruptionIdParamSchema.parse(req.params)
  const result = await service.deleteDisruption(disruptionId)
  sendSuccess(res, result)
})

export const generateRescuePlan = asyncHandler(async (req, res) => {
  const { disruptionId } = disruptionIdParamSchema.parse(req.params)
  const input = generateRescuePlanSchema.parse(req.body ?? {}) as RescuePlanGenerationInput
  const result = await service.generateRescuePlan(disruptionId, input)
  sendSuccess(res, result, undefined, 201)
})

export const listRescuePlans = asyncHandler(async (req, res) => {
  const { disruptionId } = disruptionIdParamSchema.parse(req.params)
  const result = await service.listRescuePlans(disruptionId)
  sendSuccess(res, result)
})

export const getRescuePlan = asyncHandler(async (req, res) => {
  const { rescuePlanId } = v1RescuePlanParamSchema.parse(req.params)
  const result = await service.getRescuePlan(rescuePlanId)
  sendSuccess(res, result)
})

export const deleteRescuePlan = asyncHandler(async (req, res) => {
  const { rescuePlanId } = v1RescuePlanParamSchema.parse(req.params)
  const result = await service.deleteRescuePlan(rescuePlanId)
  sendSuccess(res, result)
})

export const approveRescuePlan = asyncHandler(async (req, res) => {
  const { rescuePlanId } = v1RescuePlanParamSchema.parse(req.params)
  const input = approveRescuePlanSchema.parse(req.body) as ApproveRescuePlanInput
  const result = await service.approveRescuePlan(rescuePlanId, input)
  sendSuccess(res, result)
})

export const executeRescuePlan = asyncHandler(async (req, res) => {
  const { rescuePlanId } = v1RescuePlanParamSchema.parse(req.params)
  const input = executeRescuePlanSchema.parse(req.body) as ExecuteRescuePlanInput
  const result = await service.executeRescuePlan(rescuePlanId, input)
  sendSuccess(res, result)
})

export const rejectRescuePlan = asyncHandler(async (req, res) => {
  const { rescuePlanId } = v1RescuePlanParamSchema.parse(req.params)
  const input = rejectRescuePlanSchema.parse(req.body) as RejectRescuePlanInput
  const result = await service.rejectRescuePlan(rescuePlanId, input)
  sendSuccess(res, result)
})
