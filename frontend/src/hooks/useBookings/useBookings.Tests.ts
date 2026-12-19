import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cancelBooking, createBooking, listBookings, type Booking } from '@/services/bookings'
import { renderHookWithProviders } from '@/test/render'
import { useBookings } from './useBookings'

vi.mock('@/services/bookings', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/bookings')>()
  return { ...actual, listBookings: vi.fn(), createBooking: vi.fn(), cancelBooking: vi.fn() }
})

const mockedListBookings = vi.mocked(listBookings)
const mockedCreateBooking = vi.mocked(createBooking)
const mockedCancelBooking = vi.mocked(cancelBooking)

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
    urgency: 'HIGH',
    status: 'BOOKED',
    deliveryBy: null,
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

const createPayload = {
  shipment: {
    reference: 'SHIP-2002',
    palletCount: 4,
    requiredMinTemp: -22,
    requiredMaxTemp: -18,
    origin: 'Dhaka',
    destination: 'Chattogram',
    urgency: 'HIGH' as const,
  },
}

describe('useBookings', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedListBookings.mockResolvedValue({ data: [sampleBooking], meta: { page: 1, limit: 10, total: 1 } })
    mockedCancelBooking.mockResolvedValue({ ...sampleBooking, status: 'CANCELLED' })
    mockedCreateBooking.mockResolvedValue({
      bookingId: 'booking-2',
      shipmentId: 'shipment-2',
      status: 'CONFIRMED',
      allocations: [{ truckId: 'truck-1', truckNumber: 'TRUCK-001', palletCount: 6 }],
      totalAllocated: 6,
    })
  })

  it('loads bookings and resets the page when filters change', async () => {
    const { result } = renderHookWithProviders(() => useBookings())

    await waitFor(() => expect(result.current.data?.data).toHaveLength(1))
    act(() => result.current.setPage(3))
    act(() => result.current.updateStatusFilter('CONFIRMED'))
    expect(result.current.page).toBe(1)
  })

  it('creates a booking and closes the modal on success', async () => {
    const { result } = renderHookWithProviders(() => useBookings())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.openForm())
    expect(result.current.isFormOpen).toBe(true)

    act(() => result.current.submitBooking(createPayload, 'key-1'))
    await waitFor(() => expect(mockedCreateBooking).toHaveBeenCalledWith(createPayload, 'key-1'))
    await waitFor(() => expect(result.current.isFormOpen).toBe(false))
  })

  it('requires inline confirmation before cancelling a booking', async () => {
    const { result } = renderHookWithProviders(() => useBookings())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.requestCancel('booking-1'))
    expect(result.current.confirmCancelId).toBe('booking-1')

    act(() => result.current.dismissCancel())
    expect(result.current.confirmCancelId).toBeNull()

    act(() => result.current.requestCancel('booking-1'))
    act(() => result.current.cancelBookingById('booking-1'))
    await waitFor(() => expect(mockedCancelBooking).toHaveBeenCalledWith('booking-1'))
    await waitFor(() => expect(result.current.confirmCancelId).toBeNull())
  })

  it('refetches bookings after a create conflict', async () => {
    mockedCreateBooking.mockRejectedValueOnce(new Error('Capacity changed. Retry.'))
    const { result } = renderHookWithProviders(() => useBookings())
    await waitFor(() => expect(result.current.data).toBeDefined())
    const callsAfterLoad = mockedListBookings.mock.calls.length

    act(() => result.current.openForm())
    act(() => result.current.submitBooking(createPayload, 'key-conflict'))

    await waitFor(() => expect(result.current.mutationError).toBe('Capacity changed. Retry.'))
    await waitFor(() => expect(mockedListBookings.mock.calls.length).toBeGreaterThan(callsAfterLoad))
  })

  it('refetches bookings after a cancel conflict', async () => {
    mockedCancelBooking.mockRejectedValueOnce(new Error('Booking already cancelled.'))
    const { result } = renderHookWithProviders(() => useBookings())
    await waitFor(() => expect(result.current.data).toBeDefined())
    const callsAfterLoad = mockedListBookings.mock.calls.length

    act(() => result.current.requestCancel('booking-1'))
    act(() => result.current.cancelBookingById('booking-1'))

    await waitFor(() => expect(mockedCancelBooking).toHaveBeenCalledWith('booking-1'))
    await waitFor(() => expect(mockedListBookings.mock.calls.length).toBeGreaterThan(callsAfterLoad))
  })
})
