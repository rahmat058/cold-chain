import { z } from 'zod'

export const emergencyTypeSchema = z.enum(['COOLING_FAILURE', 'TEMPERATURE_BREACH', 'BREAKDOWN', 'DELAY'])
export const severitySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
export const emergencyStatusSchema = z.enum([
  'DETECTED',
  'PLANNING',
  'PENDING_APPROVAL',
  'APPROVED',
  'DISPATCHED',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
  'FAILED',
])

export const createEmergencySchema = z
  .object({
    truckId: z.string().uuid(),
    type: emergencyTypeSchema,
    severity: severitySchema,
    description: z.string().trim().min(1).max(1000),
    observedTemp: z.number().finite().min(-999.99).max(999.99).optional(),
  })
  .strict()

export const updateEmergencySchema = z
  .object({
    severity: severitySchema.optional(),
    description: z.string().trim().min(1).max(1000).optional(),
    observedTemp: z.number().finite().min(-999.99).max(999.99).nullable().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field must be provided.' })

export const listEmergenciesQuerySchema = z
  .object({
    status: emergencyStatusSchema.optional(),
    severity: severitySchema.optional(),
    type: emergencyTypeSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()

export const emergencyIdParamSchema = z.object({
  emergencyId: z.string().uuid(),
})
