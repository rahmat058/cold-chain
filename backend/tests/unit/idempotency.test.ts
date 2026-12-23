import { describe, expect, it } from 'vitest'
import { canonicalizeRequest, hashRequest } from '../../src/shared/idempotency.js'
import { IDEMPOTENCY_TTL_HOURS, IDEMPOTENCY_TTL_MS, isIdempotencyExpired } from '../../src/shared/idempotencyStore.js'

describe('idempotency request hashing', () => {
  it('is independent of object key order', () => {
    const a = { shipment: { reference: 'SHIP-1', palletCount: 2 } }
    const b = { shipment: { palletCount: 2, reference: 'SHIP-1' } }
    expect(canonicalizeRequest(a)).toBe(canonicalizeRequest(b))
    expect(hashRequest(a)).toBe(hashRequest(b))
  })

  it('produces a different hash for a different payload', () => {
    expect(hashRequest({ palletCount: 2 })).not.toBe(hashRequest({ palletCount: 3 }))
  })

  it('ignores undefined values', () => {
    expect(canonicalizeRequest({ a: 1, b: undefined })).toBe('{"a":1}')
  })
})

describe('idempotency record expiry', () => {
  it('uses a 24-hour TTL constant', () => {
    expect(IDEMPOTENCY_TTL_HOURS).toBe(24)
    expect(IDEMPOTENCY_TTL_MS).toBe(24 * 60 * 60 * 1000)
  })

  it('treats records as expired at or after expiresAt', () => {
    const now = new Date('2026-12-17T10:00:00.000Z')
    expect(isIdempotencyExpired(null, now)).toBe(false)
    expect(isIdempotencyExpired(new Date('2026-12-17T10:00:01.000Z'), now)).toBe(false)
    expect(isIdempotencyExpired(new Date('2026-12-17T10:00:00.000Z'), now)).toBe(true)
    expect(isIdempotencyExpired(new Date('2026-12-17T09:59:59.000Z'), now)).toBe(true)
  })
})
