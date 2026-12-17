import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { cancelBooking, createBooking, listBookings, type Booking } from '@/services/bookings'
import { Bookings } from './Bookings.Layout'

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

    await userEvent.click(within(row).getByRole('button', { name: 'Cancel' }))
    await userEvent.click(within(row).getByRole('button', { name: 'Confirm cancel' }))
    expect(mockedCancelBooking).toHaveBeenCalledWith('booking-1')
    expect(await screen.findByText('SHIP-1001 cancelled.')).toBeInTheDocument()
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
})
