import { z } from 'zod'

export const generatePlanSchema = z
  .object({
    strategy: z.enum(['BALANCED']).default('BALANCED'),
  })
  .strict()

export const approvePlanSchema = z
  .object({
    expectedVersion: z.number().int().positive(),
    dispatcher: z.string().trim().min(1).max(100),
  })
  .strict()

export const rejectPlanSchema = z
  .object({
    expectedVersion: z.number().int().positive(),
    dispatcher: z.string().trim().min(1).max(100),
    reason: z.string().trim().min(1).max(500),
  })
  .strict()

export const approveRescuePlanV1Schema = z
  .object({
    expectedRevision: z.number().int().positive(),
    dispatcher: z.string().trim().min(1).max(100),
  })
  .strict()

export const executeRescuePlanV1Schema = approveRescuePlanV1Schema

export const rejectRescuePlanV1Schema = z
  .object({
    expectedRevision: z.number().int().positive(),
    dispatcher: z.string().trim().min(1).max(100),
    reason: z.string().trim().min(1).max(500),
  })
  .strict()

export const emergencyPlanParamSchema = z.object({
  emergencyId: z.string().uuid(),
})

export const rescuePlanParamSchema = z.object({
  rescuePlanId: z.string().uuid(),
})
