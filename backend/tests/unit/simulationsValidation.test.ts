import { describe, expect, it } from 'vitest'
import { flashSurgeSchema, retryStormSchema } from '../../src/features/simulations/simulations.validation.js'

describe('simulation payload validation', () => {
  it('applies bounded defaults for empty payloads', () => {
    expect(flashSurgeSchema.parse({})).toEqual({ attempts: 8, palletCount: 1 })
    expect(retryStormSchema.parse({})).toEqual({ attempts: 8, palletCount: 1 })
  })

  it('accepts valid bounded inputs', () => {
    expect(flashSurgeSchema.parse({ attempts: 20, palletCount: 20, capacity: 100 })).toEqual({
      attempts: 20,
      palletCount: 20,
      capacity: 100,
    })
    expect(retryStormSchema.parse({ attempts: 2, palletCount: 20 })).toEqual({ attempts: 2, palletCount: 20 })
  })

  it('rejects out-of-range attempts and pallet counts', () => {
    expect(() => flashSurgeSchema.parse({ attempts: 1 })).toThrow()
    expect(() => flashSurgeSchema.parse({ attempts: 21 })).toThrow()
    expect(() => flashSurgeSchema.parse({ palletCount: 0 })).toThrow()
    expect(() => flashSurgeSchema.parse({ palletCount: 21 })).toThrow()
    expect(() => retryStormSchema.parse({ attempts: 1 })).toThrow()
    expect(() => retryStormSchema.parse({ palletCount: 21 })).toThrow()
  })

  it('requires flash-surge capacity to be smaller than demand', () => {
    expect(() => flashSurgeSchema.parse({ attempts: 2, palletCount: 2, capacity: 4 })).toThrow()
    expect(() => flashSurgeSchema.parse({ attempts: 2, palletCount: 2, capacity: 5 })).toThrow()
    expect(flashSurgeSchema.parse({ attempts: 2, palletCount: 2, capacity: 3 })).toEqual({
      attempts: 2,
      palletCount: 2,
      capacity: 3,
    })
  })

  it('rejects unknown fields', () => {
    expect(() => flashSurgeSchema.parse({ attempts: 4, unexpected: true })).toThrow()
    expect(() => retryStormSchema.parse({ attempts: 4, capacity: 1 })).toThrow()
  })
})
