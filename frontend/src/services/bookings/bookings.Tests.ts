import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, http } from '@/services/http'
import {
  cancelBooking,
  createBooking,
  deleteBooking,
  getBooking,
  listBookings,
  updateBooking,
} from './bookings.service'
import type { Booking, BookingCreation, CreateBookingPayload, UpdateBookingPayload } from './bookings.types'

vi.mock('@/services/http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/http')>()
  return {
    ...actual,
    http: {
      get: vi.fn(),
      getWithMeta: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
  }
})

const payload: CreateBookingPayload = {
  shipment: {
    reference: 'SHIP-1001',
    palletCount: 6,
    requiredMinTemp: -22,
    requiredMaxTemp: -18,
    origin: 'Dhaka',
    destination: 'Chattogram',
  },
}

const creation: BookingCreation = {
  bookingId: 'booking-1',
  shipmentId: 'shipment-1',
  status: 'CONFIRMED',
  allocations: [{ truckId: 'truck-1', truckNumber: 'TRUCK-001', palletCount: 6 }],
  totalAllocated: 6,
}

const booking: Booking = {
  bookingId: 'booking-1',
  shipmentId: 'shipment-1',
  status: 'CONFIRMED',
  createdAt: '2026-12-17T10:00:00.000Z',
  updatedAt: '2026-12-17T10:00:00.000Z',
  shipment: {
    id: 'shipment-1',
    reference: 'SHIP-1001',
    palletCount: 6,
    requiredMinTemp: -22,
    requiredMaxTemp: -18,
    origin: 'Dhaka',
    destination: 'Chattogram',
    urgency: 'MEDIUM',
    status: 'BOOKED',
    deliveryBy: null,
  },
  allocations: [{ id: 'allocation-1', truckId: 'truck-1', truckNumber: 'TRUCK-001', palletCount: 6, status: 'ACTIVE' }],
  totalAllocated: 6,
}

describe('bookings.service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates a booking with the Idempotency-Key header', async () => {
    vi.mocked(http.post).mockResolvedValue(creation)
    await expect(createBooking(payload, 'partner-key-1')).resolves.toEqual(creation)
    expect(http.post).toHaveBeenCalledWith('/bookings', payload, {
      headers: { 'Idempotency-Key': 'partner-key-1' },
    })
  })

  it('lists bookings with filters and meta', async () => {
    vi.mocked(http.getWithMeta).mockResolvedValue({
      data: [booking],
      meta: { page: 1, limit: 20, total: 1 },
    })
    const query = { status: 'CONFIRMED' as const, shipmentReference: 'SHIP', page: 1, limit: 20 }
    const result = await listBookings(query)
    expect(http.getWithMeta).toHaveBeenCalledWith('/bookings', { params: query })
    expect(result.meta.total).toBe(1)
  })

  it('gets and cancels a booking', async () => {
    vi.mocked(http.get).mockResolvedValue(booking)
    vi.mocked(http.post).mockResolvedValue({ ...booking, status: 'CANCELLED' })

    await expect(getBooking('booking-1')).resolves.toEqual(booking)
    expect(http.get).toHaveBeenCalledWith('/bookings/booking-1')

    await expect(cancelBooking('booking-1')).resolves.toMatchObject({ status: 'CANCELLED' })
    expect(http.post).toHaveBeenCalledWith('/bookings/booking-1/cancel')
  })

  it('updates and deletes a booking through the documented endpoints', async () => {
    const updatePayload: UpdateBookingPayload = {
      shipment: {
        ...payload.shipment,
        palletCount: 4,
      },
    }
    vi.mocked(http.patch).mockResolvedValue({ ...booking, totalAllocated: 4 })
    vi.mocked(http.delete).mockResolvedValue({ id: 'booking-1' })

    await expect(updateBooking('booking-1', updatePayload)).resolves.toMatchObject({ totalAllocated: 4 })
    expect(http.patch).toHaveBeenCalledWith('/bookings/booking-1', updatePayload)

    await expect(deleteBooking('booking-1')).resolves.toEqual({ id: 'booking-1' })
    expect(http.delete).toHaveBeenCalledWith('/bookings/booking-1')
  })

  it('propagates a typed conflict error', async () => {
    const error = new ApiError(409, 'IDEMPOTENCY_KEY_REUSED', 'This Idempotency-Key was already used.')
    vi.mocked(http.post).mockRejectedValue(error)
    await expect(createBooking(payload, 'reused-key')).rejects.toMatchObject({
      status: 409,
      code: 'IDEMPOTENCY_KEY_REUSED',
    })
  })
})
