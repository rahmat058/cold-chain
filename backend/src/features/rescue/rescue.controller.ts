import { asyncHandler } from '../../shared/async.js'
import { sendSuccess } from '../../shared/http.js'
import { toLegacyRescuePlanDetail, toLegacyRescuePlanGeneration } from './rescue.adapters.js'
import * as service from './rescue.service.js'
import {
  approvePlanSchema,
  emergencyPlanParamSchema,
  generatePlanSchema,
  rejectPlanSchema,
  rescuePlanParamSchema,
} from './rescue.validation.js'
import type { ApprovePlanInput, RejectPlanInput, RescuePlanGenerationInput } from './rescue.types.js'

export const generate = asyncHandler(async (req, res) => {
  const { emergencyId } = emergencyPlanParamSchema.parse(req.params)
  const input = generatePlanSchema.parse(req.body ?? {}) as RescuePlanGenerationInput
  const result = await service.generatePlan(emergencyId, input)
  sendSuccess(res, toLegacyRescuePlanGeneration(result), undefined, 201)
})

export const list = asyncHandler(async (req, res) => {
  const { emergencyId } = emergencyPlanParamSchema.parse(req.params)
  const result = await service.listPlans(emergencyId)
  sendSuccess(res, result.map(toLegacyRescuePlanDetail))
})

export const getById = asyncHandler(async (req, res) => {
  const { rescuePlanId } = rescuePlanParamSchema.parse(req.params)
  const result = await service.getPlan(rescuePlanId)
  sendSuccess(res, toLegacyRescuePlanDetail(result))
})

export const approve = asyncHandler(async (req, res) => {
  const { rescuePlanId } = rescuePlanParamSchema.parse(req.params)
  const input = approvePlanSchema.parse(req.body) as ApprovePlanInput
  const result = await service.approveLegacyPlan(rescuePlanId, input)
  sendSuccess(res, result)
})

export const reject = asyncHandler(async (req, res) => {
  const { rescuePlanId } = rescuePlanParamSchema.parse(req.params)
  const input = rejectPlanSchema.parse(req.body) as RejectPlanInput
  const result = await service.rejectLegacyPlan(rescuePlanId, input)
  sendSuccess(res, result)
})

export const remove = asyncHandler(async (req, res) => {
  const { rescuePlanId } = rescuePlanParamSchema.parse(req.params)
  const result = await service.deletePlan(rescuePlanId)
  sendSuccess(res, result)
})
