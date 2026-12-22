import { describe, expect, it } from 'vitest'
import { generateIdempotencyKey } from './Idempotency.Utils'

describe('generateIdempotencyKey', () => {
  it('returns a non-empty unique value under the maximum key length', () => {
    const first = generateIdempotencyKey()
    const second = generateIdempotencyKey()
    expect(first.length).toBeGreaterThan(0)
    expect(first.length).toBeLessThanOrEqual(200)
    expect(first).not.toBe(second)
  })
})
