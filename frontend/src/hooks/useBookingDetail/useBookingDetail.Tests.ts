import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getBooking, type Booking } from '@/services/bookings'
import { renderHookWithProviders } from '@/test/render'
import { useBookingDetail } from './useBookingDetail'

const searchParamsMock = vi.hoisted(() => ({ current: new URLSearchParams() }))

vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParamsMock.current,
}))

vi.mock('@/services/bookings', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/bookings')>()
  return { ...actual, getBooking: vi.fn() }
})

const mockedGetBooking = vi.mocked(getBooking)

const sampleBooking: Booking = {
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
    deliveryBy: null,
    spoilageDeadline: null,
  },
  allocations: [
    {
      id: 'alloc-1',
      truckId: 'truck-1',
      truckNumber: 'TRUCK-001',
      palletCount: 8,
      status: 'ACTIVE',
    },
  ],
  totalAllocated: 8,
}

describe('useBookingDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchParamsMock.current = new URLSearchParams()
    mockedGetBooking.mockResolvedValue(sampleBooking)
  })

  it('loads the booking detail by id', async () => {
    const { result } = renderHookWithProviders(() => useBookingDetail('booking-1'))

    await waitFor(() => expect(result.current.data?.bookingId).toBe('booking-1'))
    expect(mockedGetBooking).toHaveBeenCalledWith('booking-1')
    expect(result.current.isError).toBe(false)
  })

  it('exposes a plain-language error when the booking cannot be loaded', async () => {
    mockedGetBooking.mockRejectedValueOnce(new Error('Booking not found.'))
    const { result } = renderHookWithProviders(() => useBookingDetail('missing'))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('Booking not found.')
  })

  it('marks the booking as highlighted only when the highlight query matches its id', async () => {
    searchParamsMock.current = new URLSearchParams('highlight=booking-1')
    const matching = renderHookWithProviders(() => useBookingDetail('booking-1'))
    await waitFor(() => expect(matching.result.current.data).toBeDefined())
    expect(matching.result.current.isHighlighted).toBe(true)

    searchParamsMock.current = new URLSearchParams('highlight=other-booking')
    const other = renderHookWithProviders(() => useBookingDetail('booking-1'))
    await waitFor(() => expect(other.result.current.data).toBeDefined())
    expect(other.result.current.isHighlighted).toBe(false)
  })
})
