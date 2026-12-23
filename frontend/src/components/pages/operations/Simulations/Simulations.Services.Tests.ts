import { describe, expect, it } from 'vitest'
import {
  emptyFlashSurgeForm,
  emptyRetryStormForm,
  flashSurgeFormSchema,
  retryStormFormSchema,
  toFlashSurgeInput,
  toRetryStormInput,
} from './Simulations.Services'

describe('Simulations.Services', () => {
  it('converts flash surge form values into bounded numeric inputs', () => {
    expect(toFlashSurgeInput({ attempts: ' 8 ', palletCount: ' 1 ', capacity: ' 2 ' })).toEqual({
      attempts: 8,
      palletCount: 1,
      capacity: 2,
    })
    expect(toFlashSurgeInput({ attempts: '8', palletCount: '1', capacity: '  ' })).toEqual({
      attempts: 8,
      palletCount: 1,
    })
  })

  it('uses documented defaults for both simulation forms', () => {
    expect(emptyFlashSurgeForm()).toEqual({ attempts: '8', palletCount: '1', capacity: '' })
    expect(emptyRetryStormForm()).toEqual({ attempts: '10', palletCount: '1' })
  })

  it('validates bounded attempts, pallet counts and capacity', () => {
    expect(flashSurgeFormSchema.safeParse({ attempts: '1', palletCount: '1', capacity: '' }).success).toBe(false)
    expect(flashSurgeFormSchema.safeParse({ attempts: '21', palletCount: '1', capacity: '' }).success).toBe(false)
    expect(flashSurgeFormSchema.safeParse({ attempts: '8', palletCount: '21', capacity: '' }).success).toBe(false)
    expect(flashSurgeFormSchema.safeParse({ attempts: '8', palletCount: '1', capacity: '101' }).success).toBe(false)
    expect(flashSurgeFormSchema.safeParse({ attempts: '8', palletCount: '1', capacity: '2' }).success).toBe(true)
  })

  it('requires capacity to be smaller than attempts multiplied by pallet count', () => {
    const result = flashSurgeFormSchema.safeParse({ attempts: '2', palletCount: '1', capacity: '2' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(
        result.error.issues.some(
          (issue) => issue.message === 'Truck capacity must be smaller than attempts × capacity (pallets).',
        ),
      ).toBe(true)
    }
    expect(flashSurgeFormSchema.safeParse({ attempts: '2', palletCount: '1', capacity: '1' }).success).toBe(true)
  })

  it('validates retry storm inputs and converts them', () => {
    expect(retryStormFormSchema.safeParse({ attempts: '10', palletCount: '1' }).success).toBe(true)
    expect(retryStormFormSchema.safeParse({ attempts: '1', palletCount: '1' }).success).toBe(false)
    expect(toRetryStormInput({ attempts: ' 10 ', palletCount: ' 2 ' })).toEqual({ attempts: 10, palletCount: 2 })
  })
})
