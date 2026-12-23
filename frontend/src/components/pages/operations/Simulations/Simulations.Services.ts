import { z } from 'zod'
import type { FlashSurgeInput, RetryStormInput } from '@/services/simulations'
import type { FlashSurgeFormValues, RetryStormFormValues } from './Simulations.Types'

const attemptsSchema = z
  .string()
  .trim()
  .min(1, 'Attempts is required.')
  .refine((value) => Number.isFinite(Number(value)), 'Enter a valid number.')
  .refine(
    (value) => Number.isInteger(Number(value)) && Number(value) >= 2 && Number(value) <= 20,
    'Attempts must be a whole number between 2 and 20.',
  )

const palletCountSchema = z
  .string()
  .trim()
  .min(1, 'Capacity (pallets) is required.')
  .refine((value) => Number.isFinite(Number(value)), 'Enter a valid number.')
  .refine(
    (value) => Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 20,
    'Capacity (pallets) must be a whole number between 1 and 20.',
  )

const capacitySchema = z
  .string()
  .trim()
  .refine((value) => value === '' || Number.isFinite(Number(value)), 'Enter a valid number.')
  .refine(
    (value) => value === '' || (Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 100),
    'Truck capacity must be a whole number between 1 and 100.',
  )

export const flashSurgeFormSchema: z.ZodType<FlashSurgeFormValues> = z
  .object({
    attempts: attemptsSchema,
    palletCount: palletCountSchema,
    capacity: capacitySchema,
  })
  .superRefine((value, context) => {
    const capacity = value.capacity.trim()
    if (capacity === '') return
    const attempts = Number(value.attempts.trim())
    const palletCount = Number(value.palletCount.trim())
    const capacityValue = Number(capacity)
    if (
      !Number.isInteger(attempts) ||
      !Number.isInteger(palletCount) ||
      !Number.isInteger(capacityValue) ||
      attempts < 2 ||
      attempts > 20 ||
      palletCount < 1 ||
      palletCount > 20 ||
      capacityValue < 1 ||
      capacityValue > 100
    ) {
      return
    }
    if (capacityValue >= attempts * palletCount) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Truck capacity must be smaller than attempts × capacity (pallets).',
        path: ['capacity'],
      })
    }
  })

export const retryStormFormSchema: z.ZodType<RetryStormFormValues> = z.object({
  attempts: attemptsSchema,
  palletCount: palletCountSchema,
})

export function toFlashSurgeInput(values: FlashSurgeFormValues): FlashSurgeInput {
  const capacity = values.capacity.trim()
  return {
    attempts: Number(values.attempts.trim()),
    palletCount: Number(values.palletCount.trim()),
    ...(capacity === '' ? {} : { capacity: Number(capacity) }),
  }
}

export function toRetryStormInput(values: RetryStormFormValues): RetryStormInput {
  return {
    attempts: Number(values.attempts.trim()),
    palletCount: Number(values.palletCount.trim()),
  }
}

export function emptyFlashSurgeForm(): FlashSurgeFormValues {
  return { attempts: '8', palletCount: '1', capacity: '' }
}

export function emptyRetryStormForm(): RetryStormFormValues {
  return { attempts: '10', palletCount: '1' }
}
