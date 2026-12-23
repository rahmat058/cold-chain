import { describe, expect, it } from 'vitest'
import type { Booking } from '@/services/bookings'
import { bookingEditFormSchema, bookingToFormValues } from './Bookings.Services'

const booking: Booking = {
  bookingId: 'booking-1',
  shipmentId: 'shipment-1',
  status: 'CONFIRMED',
  createdAt: '2026-12-17T10:00:00.000Z',
  updatedAt: '2026-12-17T10:00:00.000Z',
  shipment: {
    id: 'shipment-1',
    reference: 'SHIP-1001',
    palletCount: 8,
    requiredMinTemp: -22,
    requiredMaxTemp: -18,
    origin: 'Dhaka',
    destination: 'Chattogram',
    originHub: null,
    destinationHub: null,
    urgency: 'HIGH',
    status: 'BOOKED',
    deliveryBy: '2026-12-18T09:30:00.000Z',
    spoilageDeadline: '2026-12-18T09:30:00.000Z',
  },
  allocations: [],
  totalAllocated: 8,
}

describe('bookingToFormValues', () => {
  it('prefills shipment fields and converts the delivery deadline to datetime-local', () => {
    const values = bookingToFormValues(booking)
    expect(values).toMatchObject({
      reference: 'SHIP-1001',
      palletCount: '8',
      requiredMinTemp: '-22',
      requiredMaxTemp: '-18',
      origin: 'Dhaka',
      destination: 'Chattogram',
      urgency: 'HIGH',
      idempotencyKey: '',
    })
    expect(values.deliveryBy).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })

  it('accepts edit values without an idempotency key', () => {
    const result = bookingEditFormSchema.safeParse(bookingToFormValues(booking))
    expect(result.success).toBe(true)
  })
})
