import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { getTruck, type Truck } from '@/services/trucks'
import { TruckDetail } from './TruckDetail.Layout'

const searchParamsMock = vi.hoisted(() => ({ current: new URLSearchParams() }))

vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParamsMock.current,
}))

vi.mock('@/services/trucks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/trucks')>()
  return { ...actual, getTruck: vi.fn() }
})

const mockedGetTruck = vi.mocked(getTruck)

const sampleTruck: Truck = {
  id: 'truck-1',
  truckNumber: 'TRUCK-001',
  status: 'AVAILABLE',
  totalCapacity: 10,
  allocatedPallets: 4,
  availablePallets: 6,
  temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  origin: 'Dhaka',
  destination: 'Chattogram',
  latitude: 23.8103,
  longitude: 90.4125,
}

describe('Truck detail page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchParamsMock.current = new URLSearchParams()
    mockedGetTruck.mockResolvedValue(sampleTruck)
  })

  it('renders truck summary, capacity breakdown, temperature zones and route map', async () => {
    renderWithProviders(<TruckDetail truckId="truck-1" />)

    expect(await screen.findByRole('heading', { name: /Truck TRUCK-001/ })).toBeInTheDocument()
    expect(mockedGetTruck).toHaveBeenCalledWith('truck-1')
    expect(screen.getByRole('link', { name: /Back to trucks/ })).toHaveAttribute('href', '/trucks')
    expect(screen.getByRole('heading', { name: 'Capacity breakdown' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Temperature zones' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Route & location' })).toBeInTheDocument()
    expect(screen.getByText('Configured pallet slots')).toBeInTheDocument()
    expect(screen.getByText('Active bookings + rescue holds')).toBeInTheDocument()
    expect(screen.getByText('Ready for new allocations')).toBeInTheDocument()
    expect(screen.getByText('Origin')).toBeInTheDocument()
    expect(screen.getByText('Destination')).toBeInTheDocument()
    expect(screen.getByText('23.8103')).toBeInTheDocument()
    expect(screen.getByText('90.4125')).toBeInTheDocument()
    expect(screen.getAllByText('-25–-15°C').length).toBeGreaterThan(0)
    expect(screen.getByRole('img', { name: 'Location map for TRUCK-001' })).toBeInTheDocument()
    expect(screen.getByText(/can accept up to 6 more pallets/)).toBeInTheDocument()
  })

  it('shows an error state and retries loading the truck', async () => {
    mockedGetTruck.mockRejectedValueOnce(new Error('Truck not found.'))
    renderWithProviders(<TruckDetail truckId="missing" />)

    expect(await screen.findByText('Truck not found.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => expect(mockedGetTruck).toHaveBeenCalledTimes(2))
    expect(await screen.findByRole('heading', { name: /Truck TRUCK-001/ })).toBeInTheDocument()
  })

  it('renders unavailable and missing-coordinate states clearly', async () => {
    mockedGetTruck.mockResolvedValueOnce({
      ...sampleTruck,
      status: 'OUT_OF_SERVICE',
      allocatedPallets: 10,
      availablePallets: 0,
      latitude: null,
      longitude: null,
      origin: null,
      destination: null,
    })
    renderWithProviders(<TruckDetail truckId="truck-1" />)

    await screen.findByRole('heading', { name: /Truck TRUCK-001/ })
    expect(screen.getByText('No route')).toBeInTheDocument()
    expect(screen.getByText('No coordinates configured')).toBeInTheDocument()
    expect(screen.getByText(/fully allocated/)).toBeInTheDocument()
    expect(screen.getByText('Fully allocated')).toBeInTheDocument()
  })

  it('highlights the header when the highlight query matches the truck id', async () => {
    searchParamsMock.current = new URLSearchParams('highlight=truck-1')
    const scrollSpy = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => undefined)
    const { container } = renderWithProviders(<TruckDetail truckId="truck-1" />)

    await screen.findByRole('heading', { name: /Truck TRUCK-001/ })
    expect(container.querySelector('header[data-highlighted="true"]')).not.toBeNull()
    expect(scrollSpy).toHaveBeenCalled()
    scrollSpy.mockRestore()
  })
})
