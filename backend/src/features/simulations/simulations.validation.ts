import { z } from 'zod'

export const flashSurgeSchema = z
  .object({
    attempts: z.number().int().min(2).max(20).default(8),
    palletCount: z.number().int().min(1).max(20).default(1),
    capacity: z.number().int().min(1).max(100).optional(),
  })
  .strict()
  .refine((value) => value.capacity === undefined || value.capacity < value.attempts * value.palletCount, {
    message: 'capacity must be smaller than attempts * palletCount',
  })

export const retryStormSchema = z
  .object({
    attempts: z.number().int().min(2).max(20).default(8),
    palletCount: z.number().int().min(1).max(20).default(1),
  })
  .strict()
