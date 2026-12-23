import { z } from 'zod'

export const telemetryTruckParamSchema = z.object({
  truckId: z.string().uuid(),
})

export const ingestTelemetrySchema = z
  .object({
    observedTemp: z.number().finite().min(-999.99).max(999.99),
    recordedAt: z.string().datetime().optional(),
    source: z.string().trim().min(1).max(100).optional(),
  })
  .strict()
