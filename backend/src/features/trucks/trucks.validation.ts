import { z } from 'zod'

export const truckStatusSchema = z.enum(['AVAILABLE', 'IN_TRANSIT', 'OUT_OF_SERVICE', 'MAINTENANCE'])

export const temperatureZoneSchema = z
  .object({
    minTemp: z.number().finite(),
    maxTemp: z.number().finite(),
  })
  .strict()
  .refine((zone) => zone.minTemp <= zone.maxTemp, {
    message: 'minTemp must be less than or equal to maxTemp',
  })

const truckFields = {
  truckNumber: z.string().trim().min(1).max(50),
  totalCapacity: z.number().int().positive(),
  status: truckStatusSchema.default('AVAILABLE'),
  origin: z.string().trim().min(1).max(100).nullable().optional(),
  destination: z.string().trim().min(1).max(100).nullable().optional(),
  latitude: z.number().finite().min(-90).max(90).nullable().optional(),
  longitude: z.number().finite().min(-180).max(180).nullable().optional(),
  temperatureZones: z.array(temperatureZoneSchema).min(1),
}

export const createTruckSchema = z.object(truckFields).strict()

export const updateTruckSchema = z
  .object({ ...truckFields, expectedVersion: z.number().int().positive().optional() })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).some((key) => key !== 'expectedVersion'), {
    message: 'At least one field is required to update.',
  })

export const listTrucksQuerySchema = z
  .object({
    status: truckStatusSchema.optional(),
    search: z.string().trim().min(1).max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()

export const truckIdParamSchema = z.object({
  truckId: z.string().uuid(),
})
