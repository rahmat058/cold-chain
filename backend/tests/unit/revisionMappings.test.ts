import { describe, expect, it } from 'vitest'
import { createBookingSchema } from '../../src/features/bookings/bookings.validation.js'
import { hashRequest } from '../../src/shared/idempotency.js'

const shipmentBase = {
  reference: 'SHIP-ADAPTER-1',
  palletCount: 2,
  requiredMinTemp: -22,
  requiredMaxTemp: -18,
  origin: 'Dhaka',
  destination: 'Chattogram',
}

describe('v1 spoilageDeadline alias validation', () => {
  it('normalizes spoilageDeadline to deliveryBy', () => {
    const parsed = createBookingSchema.parse({
      shipment: { ...shipmentBase, spoilageDeadline: '2026-12-30T10:00:00.000Z' },
    })
    expect(parsed.shipment).toEqual({ ...shipmentBase, deliveryBy: '2026-12-30T10:00:00.000Z' })
    expect(parsed.shipment).not.toHaveProperty('spoilageDeadline')
  })

  it('produces the same idempotency hash for deliveryBy and spoilageDeadline aliases', () => {
    const viaDeliveryBy = createBookingSchema.parse({
      shipment: { ...shipmentBase, deliveryBy: '2026-12-30T10:00:00.000Z' },
    })
    const viaSpoilageDeadline = createBookingSchema.parse({
      shipment: { ...shipmentBase, spoilageDeadline: '2026-12-30T10:00:00.000Z' },
    })
    expect(hashRequest(viaSpoilageDeadline)).toBe(hashRequest(viaDeliveryBy))
  })

  it('rejects payloads providing both deliveryBy and spoilageDeadline', () => {
    expect(() =>
      createBookingSchema.parse({
        shipment: {
          ...shipmentBase,
          deliveryBy: '2026-12-30T10:00:00.000Z',
          spoilageDeadline: '2026-12-30T10:00:00.000Z',
        },
      }),
    ).toThrow()
  })
})
