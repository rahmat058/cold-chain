import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { getBooking, type Booking } from '@/services/bookings'
import { BookingDetail } from './BookingDetail.Layout'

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
  updatedAt: '2026-12-17T10:05:00.000Z',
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
    deliveryBy: '2026-12-20T10:00:00.000Z',
    spoilageDeadline: '2026-12-20T10:00:00.000Z',
  },
  allocations: [
    {
      id: 'alloc-1',
      truckId: 'truck-1',
      truckNumber: 'TRUCK-001',
      palletCount: 5,
      status: 'ACTIVE',
    },
    {
      id: 'alloc-2',
      truckId: 'truck-3',
      truckNumber: 'TRUCK-003',
      palletCount: 3,
      status: 'ACTIVE',
    },
  ],
  totalAllocated: 8,
}

describe('Booking detail page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchParamsMock.current = new URLSearchParams()
    mockedGetBooking.mockResolvedValue(sampleBooking)
  })

  it('renders booking summary, shipment details and truck allocations', async () => {
    renderWithProviders(<BookingDetail bookingId="booking-1" />)

    expect(await screen.findByRole('heading', { name: /Booking SHIP-1001/ })).toBeInTheDocument()
    expect(mockedGetBooking).toHaveBeenCalledWith('booking-1')
    expect(screen.getByRole('link', { name: /Back to bookings/ })).toHaveAttribute('href', '/bookings')
    expect(screen.getByText('Shipment details')).toBeInTheDocument()
    expect(screen.getByText('Truck allocations')).toBeInTheDocument()
    expect(screen.getByText('Origin')).toBeInTheDocument()
    expect(screen.getByText('Destination')).toBeInTheDocument()
    expect(screen.getByText('Allocation distribution')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Pallet allocation distribution across 2 trucks' })).toBeInTheDocument()
    expect(screen.getAllByText('Dhaka → Chattogram').length).toBeGreaterThan(0)
    expect(screen.getAllByText('-22 to -18°C').length).toBeGreaterThan(0)
    expect(screen.getAllByText('TRUCK-001').length).toBeGreaterThan(0)
    expect(screen.getAllByText('TRUCK-003').length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: 'TRUCK-001' })[0]).toHaveAttribute('href', '/trucks/truck-1')
    expect(screen.getAllByRole('link', { name: 'TRUCK-003' })[0]).toHaveAttribute('href', '/trucks/truck-3')
    expect(screen.getAllByText('Active')).toHaveLength(2)
    expect(screen.getByRole('link', { name: /Back to bookings/ })).toBeInTheDocument()
  })

  it('shows an error state and retries loading the booking', async () => {
    mockedGetBooking.mockRejectedValueOnce(new Error('Booking not found.'))
    renderWithProviders(<BookingDetail bookingId="missing" />)

    expect(await screen.findByText('Booking not found.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => expect(mockedGetBooking).toHaveBeenCalledTimes(2))
    expect(await screen.findByRole('heading', { name: /Booking SHIP-1001/ })).toBeInTheDocument()
  })

  it('highlights the header when the highlight query matches the booking id', async () => {
    searchParamsMock.current = new URLSearchParams('highlight=booking-1')
    const scrollSpy = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => undefined)
    const { container } = renderWithProviders(<BookingDetail bookingId="booking-1" />)

    await screen.findByRole('heading', { name: /Booking SHIP-1001/ })
    expect(container.querySelector('header[data-highlighted="true"]')).not.toBeNull()
    expect(scrollSpy).toHaveBeenCalled()
    scrollSpy.mockRestore()
  })
})
