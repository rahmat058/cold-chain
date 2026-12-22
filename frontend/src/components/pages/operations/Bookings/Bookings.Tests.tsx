import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import {
  cancelBooking,
  createBooking,
  deleteBooking,
  listBookings,
  updateBooking,
  type Booking,
} from '@/services/bookings'
import { Bookings } from './Bookings.Layout'
import { bookingFormSchema, emptyBookingForm } from './Bookings.Services'

const searchParamsMock = vi.hoisted(() => ({ current: new URLSearchParams() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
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

describe('Bookings page', () => {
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

  it('lists bookings with allocations', async () => {
    renderWithProviders(<Bookings />)
    const row = (await screen.findByText('SHIP-1001')).closest('tr')
    expect(row).not.toBeNull()
    if (!row) return
    expect(within(row).getByText('TRUCK-001 (8)')).toBeInTheDocument()
    expect(within(row).getByText('Confirmed')).toBeInTheDocument()
    expect(within(row).getByRole('button', { name: 'Edit booking SHIP-1001' })).toBeInTheDocument()
    expect(within(row).getByRole('button', { name: 'Delete booking SHIP-1001' })).toBeInTheDocument()
  })

  it('filters and highlights a booking from URL query parameters', async () => {
    searchParamsMock.current = new URLSearchParams('shipmentReference=SHIP-1001&highlight=booking-1')
    const { container } = renderWithProviders(<Bookings />)
    await screen.findByText('SHIP-1001')

    expect(screen.getByPlaceholderText('Filter shipment reference...')).toHaveValue('SHIP-1001')
    expect(container.querySelector('tbody tr[data-highlighted="true"]')).toHaveTextContent('SHIP-1001')
  })

  it('cancels a booking after inline confirmation', async () => {
    renderWithProviders(<Bookings />)
    const row = (await screen.findByText('SHIP-1001')).closest('tr')
    expect(row).not.toBeNull()
    if (!row) return

    await userEvent.click(within(row).getByRole('button', { name: 'Cancel booking SHIP-1001' }))
    await userEvent.click(within(row).getByRole('button', { name: 'Confirm cancel' }))
    expect(mockedCancelBooking).toHaveBeenCalledWith('booking-1')
    expect(await screen.findByText('Booking cancelled')).toBeInTheDocument()
    expect(screen.getByText('SHIP-1001 cancelled.')).toBeInTheDocument()
  })

  it('prefills the edit form, hides the idempotency key and saves changes', async () => {
    renderWithProviders(<Bookings />)
    await screen.findByText('SHIP-1001')

    await userEvent.click(screen.getByRole('button', { name: 'Edit booking SHIP-1001' }))
    expect(await screen.findByRole('dialog', { name: 'Edit Booking SHIP-1001' })).toBeInTheDocument()
    expect(screen.getByLabelText('Shipment reference')).toHaveValue('SHIP-1001')
    expect(screen.getByLabelText('Pallet count')).toHaveValue(8)
    expect(screen.queryByLabelText('Idempotency key')).not.toBeInTheDocument()

    const palletInput = screen.getByLabelText('Pallet count')
    await userEvent.clear(palletInput)
    await userEvent.type(palletInput, '4')
    await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }))

    await waitFor(() =>
      expect(mockedUpdateBooking).toHaveBeenCalledWith('booking-1', {
        shipment: expect.objectContaining({
          reference: 'SHIP-1001',
          palletCount: 4,
          origin: 'Dhaka',
          destination: 'Chattogram',
        }),
      }),
    )
    expect(await screen.findByText('Booking updated')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Edit Booking SHIP-1001' })).not.toBeInTheDocument(),
    )
  })

  it('keeps the edit form open with a plain-language error when saving fails', async () => {
    mockedUpdateBooking.mockRejectedValueOnce(new Error('Capacity changed. Retry.'))
    renderWithProviders(<Bookings />)
    await screen.findByText('SHIP-1001')

    await userEvent.click(screen.getByRole('button', { name: 'Edit booking SHIP-1001' }))
    await screen.findByRole('dialog', { name: 'Edit Booking SHIP-1001' })
    await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Capacity changed. Retry.')
    expect(screen.getByRole('dialog', { name: 'Edit Booking SHIP-1001' })).toBeInTheDocument()
    expect(screen.getByLabelText('Shipment reference')).toHaveValue('SHIP-1001')
  })

  it('opens the delete confirmation with cascade details and cancels cleanly', async () => {
    renderWithProviders(<Bookings />)
    await screen.findByText('SHIP-1001')

    await userEvent.click(screen.getByRole('button', { name: 'Delete booking SHIP-1001' }))
    expect(await screen.findByRole('dialog', { name: 'Delete booking SHIP-1001?' })).toBeInTheDocument()
    expect(screen.getByText(/releases its 8 allocated pallets/)).toBeInTheDocument()
    expect(screen.getByText(/rescue plan allocations/)).toBeInTheDocument()
    expect(screen.getByText(/deletes the shipment record/)).toBeInTheDocument()
    expect(mockedDeleteBooking).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Delete booking SHIP-1001?' })).not.toBeInTheDocument(),
    )
    expect(mockedDeleteBooking).not.toHaveBeenCalled()
  })

  it('disables the delete dialog while pending and deletes after confirmation', async () => {
    let resolveDelete: (value: { id: string }) => void = () => undefined
    mockedDeleteBooking.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveDelete = resolve
      }),
    )
    renderWithProviders(<Bookings />)
    await screen.findByText('SHIP-1001')

    await userEvent.click(screen.getByRole('button', { name: 'Delete booking SHIP-1001' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete booking SHIP-1001?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete booking' }))

    expect(within(dialog).getByRole('button', { name: 'Delete booking' })).toBeDisabled()
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeDisabled()

    resolveDelete({ id: 'booking-1' })
    await waitFor(() => expect(mockedDeleteBooking).toHaveBeenCalledWith('booking-1'))
    expect(await screen.findByText('Booking deleted')).toBeInTheDocument()
    expect(screen.getByText('SHIP-1001 was deleted.')).toBeInTheDocument()
  })

  it('keeps the delete dialog open with a plain-language error on failure', async () => {
    mockedDeleteBooking.mockRejectedValueOnce(new Error('Booking already dispatched.'))
    renderWithProviders(<Bookings />)
    await screen.findByText('SHIP-1001')

    await userEvent.click(screen.getByRole('button', { name: 'Delete booking SHIP-1001' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete booking SHIP-1001?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete booking' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Booking already dispatched.')
    expect(screen.getByRole('dialog', { name: 'Delete booking SHIP-1001?' })).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Delete booking' })).toBeEnabled()
  })

  it('selects origin and destination districts from the cascading location picker', async () => {
    renderWithProviders(<Bookings />)
    await screen.findByText('SHIP-1001')
    await userEvent.click(screen.getByRole('button', { name: 'New Booking' }))

    await userEvent.type(screen.getByLabelText('Shipment reference'), 'SHIP-2002')
    await userEvent.type(screen.getByLabelText('Pallet count'), '4')

    await userEvent.click(screen.getByRole('button', { name: 'Origin' }))
    expect(await screen.findByRole('menuitem', { name: 'Dhaka' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Gazipur' })).not.toBeInTheDocument()
    await userEvent.hover(screen.getByRole('menuitem', { name: 'Dhaka' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Gazipur' }))

    await userEvent.click(screen.getByRole('button', { name: 'Destination' }))
    await userEvent.hover(await screen.findByRole('menuitem', { name: 'Sylhet' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Habiganj' }))

    await userEvent.click(screen.getByRole('button', { name: 'Confirm Booking' }))

    await waitFor(() => expect(mockedCreateBooking).toHaveBeenCalledOnce())
    expect(mockedCreateBooking.mock.calls[0]?.[0].shipment).toMatchObject({
      reference: 'SHIP-2002',
      palletCount: 4,
      origin: 'Gazipur',
      destination: 'Habiganj',
    })

    const toastDialog = await screen.findByRole('dialog', { name: 'Booking confirmed' })
    expect(screen.getByText('Allocated 6 pallets across 1 truck — TRUCK-001: 6 pallets.')).toBeInTheDocument()

    await userEvent.hover(toastDialog)
    await userEvent.click(within(toastDialog).getByRole('button', { name: 'Close toast' }))
    await waitFor(() => expect(screen.queryByText('Booking confirmed')).not.toBeInTheDocument())
  })

  it('validates the booking form before submitting', async () => {
    renderWithProviders(<Bookings />)
    await screen.findByText('SHIP-1001')
    await userEvent.click(screen.getByRole('button', { name: 'New Booking' }))
    expect(screen.getByRole('dialog', { name: 'New Booking' })).toBeInTheDocument()
    expect(screen.getByLabelText('Idempotency key')).not.toHaveAttribute('readonly')
    await userEvent.click(screen.getByRole('button', { name: 'Confirm Booking' }))

    expect(await screen.findByText('Shipment reference is required.')).toBeInTheDocument()
    expect(mockedCreateBooking).not.toHaveBeenCalled()
  })

  it('rejects an idempotency key longer than 200 characters', () => {
    const result = bookingFormSchema.safeParse({
      ...emptyBookingForm(),
      reference: 'SHIP-KEY-LIMIT',
      palletCount: '2',
      idempotencyKey: 'k'.repeat(201),
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(
        result.error.issues.some((issue) => issue.message === 'Idempotency key must be 200 characters or fewer.'),
      ).toBe(true)
    }
  })
})
