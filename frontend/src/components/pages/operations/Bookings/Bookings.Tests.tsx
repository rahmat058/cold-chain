import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { cancelBooking, createBooking, listBookings, type Booking } from '@/services/bookings'
import { Bookings } from './Bookings.Layout'
import { bookingFormSchema, emptyBookingForm } from './Bookings.Services'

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

describe('Bookings page', () => {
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

  it('lists bookings with allocations', async () => {
    renderWithProviders(<Bookings />)
    const row = (await screen.findByText('SHIP-1001')).closest('tr')
    expect(row).not.toBeNull()
    if (!row) return
    expect(within(row).getByText('TRUCK-001 (8)')).toBeInTheDocument()
    expect(within(row).getByText('Confirmed')).toBeInTheDocument()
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
