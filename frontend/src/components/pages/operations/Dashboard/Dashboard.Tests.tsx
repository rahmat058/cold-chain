import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { Dashboard } from './Dashboard.Layout'
import { loadDashboardData } from './Dashboard.Services'
import type { DashboardData } from './Dashboard.Types'

vi.mock('./Dashboard.Services', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./Dashboard.Services')>()
  return { ...actual, loadDashboardData: vi.fn() }
})

const mockedLoadDashboardData = vi.mocked(loadDashboardData)

const recent = new Date().toISOString()
const upcoming = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()

const sampleData: DashboardData = {
  overview: {
    totalTrucks: 5,
    availableTrucks: 4,
    activeBookings: 2,
    activeEmergencies: 1,
    pendingRescuePlans: 1,
    totalPalletCapacity: 48,
    allocatedPallets: 12,
    availablePallets: 36,
  },
  trucks: [
    {
      id: 'truck-1',
      truckNumber: 'TRUCK-001',
      status: 'AVAILABLE',
      version: 1,
      totalCapacity: 10,
      allocatedPallets: 8,
      availablePallets: 2,
      temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
      temperatureBounds: { minTemp: -25, maxTemp: -15 },
      origin: 'Dhaka',
      destination: 'Chattogram',
      originHub: null,
      destinationHub: null,
      latitude: 23.8103,
      longitude: 90.4125,
    },
  ],
  bookings: [
    {
      bookingId: 'booking-1',
      shipmentId: 'shipment-1',
      status: 'CONFIRMED',
      createdAt: recent,
      updatedAt: recent,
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
        deliveryBy: upcoming,
        spoilageDeadline: upcoming,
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
    },
  ],
  emergencies: [
    {
      id: 'emergency-1',
      truckId: 'truck-1',
      truckNumber: 'TRUCK-001',
      type: 'COOLING_FAILURE',
      severity: 'CRITICAL',
      status: 'DETECTED',
      description: 'Cooling unit failed en route',
      observedTemp: null,
      createdAt: recent,
      updatedAt: recent,
      affectedShipments: [
        {
          shipmentId: 'shipment-1',
          shipmentReference: 'SHIP-1001',
          affectedPallets: 8,
          requiredMinTemp: -22,
          requiredMaxTemp: -18,
        },
      ],
    },
  ],
}

describe('Dashboard page', () => {
  it('shows a card-matched loading skeleton', () => {
    mockedLoadDashboardData.mockReturnValue(new Promise<DashboardData>(() => undefined))
    const { container } = renderWithProviders(<Dashboard />)
    expect(screen.getByText('Loading operations dashboard…')).toBeInTheDocument()
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0)
  })

  it('shows the error state and retries the request', async () => {
    mockedLoadDashboardData.mockRejectedValueOnce(new Error('Dashboard unavailable')).mockResolvedValueOnce(sampleData)
    renderWithProviders(<Dashboard />)

    expect(await screen.findByText('Dashboard unavailable')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('SHIP-1001')).toBeInTheDocument()
  })

  it('renders KPI metrics, the temperature distribution, shipments and fleet map from API data', async () => {
    mockedLoadDashboardData.mockResolvedValue(sampleData)
    renderWithProviders(<Dashboard />)

    expect(await screen.findByText('SHIP-1001')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()

    const shipmentsCard = screen.getByText('Total Shipments').closest('article')
    expect(shipmentsCard).not.toBeNull()
    if (shipmentsCard) {
      expect(within(shipmentsCard).getByText('2')).toBeInTheDocument()
    }

    const trucksCard = screen.getByText('Active Trucks').closest('article')
    expect(trucksCard).not.toBeNull()
    if (trucksCard) {
      expect(within(trucksCard).getByText('5')).toBeInTheDocument()
    }

    const palletsCard = screen.getByText('Allocated capacity (pallets)').closest('article')
    expect(palletsCard).not.toBeNull()
    if (palletsCard) {
      expect(within(palletsCard).getByText('25% utilization')).toBeInTheDocument()
    }

    expect(screen.getByRole('heading', { name: 'Temperature Distribution' })).toBeInTheDocument()
    expect(screen.getByText('Frozen (-20°C)')).toBeInTheDocument()
    expect(screen.getByText('(100%)')).toBeInTheDocument()
    expect(screen.getByText('Truck #TRUCK-001')).toBeInTheDocument()
    expect(screen.getByText('Cooling unit failure')).toBeInTheDocument()

    const shipmentsSection = screen.getByRole('region', { name: 'Recent Shipments' })
    expect(within(shipmentsSection).getByRole('link', { name: 'View All' })).toHaveAttribute('href', '/bookings')

    const fleetSection = screen.getByRole('region', { name: 'Live Fleet Map' })
    expect(within(fleetSection).getByRole('link', { name: 'View Details' })).toHaveAttribute(
      'href',
      '/emergencies/emergency-1',
    )
  })

  it('projects stored truck coordinates onto the fleet map', async () => {
    mockedLoadDashboardData.mockResolvedValue(sampleData)
    const { container } = renderWithProviders(<Dashboard />)
    await screen.findByText('SHIP-1001')

    const marker = container.querySelector('g[data-marker-id="truck-1"]')
    expect(marker).not.toBeNull()
    expect(marker).toHaveAttribute('transform', 'translate(178 103)')
    expect(marker).not.toHaveAttribute('transform', 'translate(46 110)')
  })

  it('shows the empty state when there is no fleet data', async () => {
    mockedLoadDashboardData.mockResolvedValue({
      overview: {
        totalTrucks: 0,
        availableTrucks: 0,
        activeBookings: 0,
        activeEmergencies: 0,
        pendingRescuePlans: 0,
        totalPalletCapacity: 0,
        allocatedPallets: 0,
        availablePallets: 0,
      },
      trucks: [],
      bookings: [],
      emergencies: [],
    })
    renderWithProviders(<Dashboard />)
    expect(await screen.findByText(/No fleet data yet/)).toBeInTheDocument()
  })
})
