import { z } from 'zod'
import {
  createEmergencySchema,
  listEmergenciesQuerySchema,
  updateEmergencySchema,
} from '../emergencies/emergencies.validation.js'
import {
  approveRescuePlanV1Schema,
  executeRescuePlanV1Schema,
  generatePlanSchema,
  rejectRescuePlanV1Schema,
} from '../rescue/rescue.validation.js'

export const disruptionIdParamSchema = z.object({
  disruptionId: z.string().uuid(),
})

export const v1RescuePlanParamSchema = z.object({
  rescuePlanId: z.string().uuid(),
})

export const createDisruptionSchema = createEmergencySchema
export const updateDisruptionSchema = updateEmergencySchema
export const listDisruptionsQuerySchema = listEmergenciesQuerySchema
export const generateRescuePlanSchema = generatePlanSchema
export const approveRescuePlanSchema = approveRescuePlanV1Schema
export const executeRescuePlanSchema = executeRescuePlanV1Schema
export const rejectRescuePlanSchema = rejectRescuePlanV1Schema
