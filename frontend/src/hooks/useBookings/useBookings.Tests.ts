import { act, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cancelBooking,
  createBooking,
  deleteBooking,
  listBookings,
  updateBooking,
  type Booking,
} from '@/services/bookings'
import { renderHookWithProviders } from '@/test/render'
import { useBookings } from './useBookings'

const routerReplace = vi.hoisted(() => vi.fn())
const searchParamsMock = vi.hoisted(() => ({ current: new URLSearchParams() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: routerReplace, push: vi.fn() }),
  useSearchParams: () => searchParamsMock.current,
  usePathname: () => '/bookings',
}))

vi.mock('@/services/bookings', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/bookings')>()
  return {
    ...actual,
    listBookings: vi.fn(),
    createBooking: vi.fn(),
    updateBooking: vi.fn(),
    cancelBooking: vi.fn(),
    deleteBooking: vi.fn(),
  }
})

const mockedListBookings = vi.mocked(listBookings)
const mockedCreateBooking = vi.mocked(createBooking)
const mockedUpdateBooking = vi.mocked(updateBooking)
const mockedCancelBooking = vi.mocked(cancelBooking)
const mockedDeleteBooking = vi.mocked(deleteBooking)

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
    searchParamsMock.current = new URLSearchParams()
    mockedListBookings.mockResolvedValue({ data: [sampleBooking], meta: { page: 1, limit: 10, total: 1 } })
    mockedCancelBooking.mockResolvedValue({ ...sampleBooking, status: 'CANCELLED' })
    mockedUpdateBooking.mockResolvedValue({
      ...sampleBooking,
      shipment: { ...sampleBooking.shipment, palletCount: 4 },
      totalAllocated: 4,
    })
    mockedDeleteBooking.mockResolvedValue({ id: 'booking-1' })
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

  it('initializes the reference filter and highlight from the URL and syncs filter changes', async () => {
    searchParamsMock.current = new URLSearchParams('shipmentReference=SHIP-1001&highlight=booking-1')
    const { result } = renderHookWithProviders(() => useBookings())

    expect(result.current.referenceFilter).toBe('SHIP-1001')
    expect(result.current.highlightId).toBe('booking-1')
    await waitFor(() =>
      expect(mockedListBookings).toHaveBeenLastCalledWith(expect.objectContaining({ shipmentReference: 'SHIP-1001' })),
    )

    act(() => result.current.updateReferenceFilter('SHIP-2002'))
    await waitFor(
      () =>
        expect(routerReplace).toHaveBeenCalledWith('/bookings?shipmentReference=SHIP-2002&highlight=booking-1', {
          scroll: false,
        }),
      { timeout: 1500 },
    )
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

  it('updates a booking in edit mode and closes the modal on success', async () => {
    const { result } = renderHookWithProviders(() => useBookings())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.openEdit(sampleBooking))
    expect(result.current.formMode).toBe('edit')
    expect(result.current.editingBooking?.bookingId).toBe('booking-1')
    expect(result.current.isFormOpen).toBe(true)

    const updatePayload = { ...createPayload, shipment: { ...createPayload.shipment, palletCount: 4 } }
    act(() => result.current.submitBooking(updatePayload, ''))

    await waitFor(() =>
      expect(mockedUpdateBooking).toHaveBeenCalledWith('booking-1', { shipment: updatePayload.shipment }),
    )
    await waitFor(() => expect(result.current.isFormOpen).toBe(false))
    expect(await screen.findByText('Booking updated')).toBeInTheDocument()
  })

  it('shows the update error and keeps the edit modal open', async () => {
    mockedUpdateBooking.mockRejectedValueOnce(new Error('Capacity changed. Retry.'))
    const { result } = renderHookWithProviders(() => useBookings())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.openEdit(sampleBooking))
    act(() => result.current.submitBooking(createPayload, ''))

    await waitFor(() => expect(result.current.mutationError).toBe('Capacity changed. Retry.'))
    expect(result.current.isFormOpen).toBe(true)
    expect(result.current.editingBooking?.bookingId).toBe('booking-1')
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

  it('confirms and cancels booking deletion with a success toast', async () => {
    const { result } = renderHookWithProviders(() => useBookings())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.requestDelete(sampleBooking))
    expect(result.current.deleteTarget?.bookingId).toBe('booking-1')

    act(() => result.current.dismissDelete())
    expect(result.current.deleteTarget).toBeNull()

    act(() => result.current.requestDelete(sampleBooking))
    act(() => result.current.confirmDelete())

    await waitFor(() => expect(mockedDeleteBooking).toHaveBeenCalledWith('booking-1'))
    await waitFor(() => expect(result.current.deleteTarget).toBeNull())
    expect(await screen.findByText('Booking deleted')).toBeInTheDocument()
    expect(screen.getByText('SHIP-1001 was deleted.')).toBeInTheDocument()
  })

  it('keeps the delete dialog open and exposes a plain-language error on failure', async () => {
    mockedDeleteBooking.mockRejectedValueOnce(new Error('Booking has already been dispatched.'))
    const { result } = renderHookWithProviders(() => useBookings())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.requestDelete(sampleBooking))
    act(() => result.current.confirmDelete())

    await waitFor(() => expect(result.current.deleteError).toBe('Booking has already been dispatched.'))
    expect(result.current.deleteTarget?.bookingId).toBe('booking-1')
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
