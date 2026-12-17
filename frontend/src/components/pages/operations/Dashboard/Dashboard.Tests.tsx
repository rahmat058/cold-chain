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
      totalCapacity: 10,
      allocatedPallets: 8,
      availablePallets: 2,
      temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
      origin: 'Dhaka',
      destination: 'Chattogram',
      latitude: null,
      longitude: null,
    },
  ],
  bookings: [
    {
      bookingId: 'booking-1',
      shipmentId: 'shipment-1',
      status: 'CONFIRMED',
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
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
        deliveryBy: '2026-12-20T16:50:00.000Z',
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
      createdAt: '2026-12-20T12:45:00.000Z',
      updatedAt: '2026-12-20T12:45:00.000Z',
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
  it('shows the loading state', () => {
    mockedLoadDashboardData.mockReturnValue(new Promise<DashboardData>(() => undefined))
    renderWithProviders(<Dashboard />)
    expect(screen.getByText('Loading operations dashboard…')).toBeInTheDocument()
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
    const onNavigate = vi.fn()
    renderWithProviders(<Dashboard onNavigate={onNavigate} />)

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

    const palletsCard = screen.getByText('Allocated Pallets').closest('article')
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
    await userEvent.click(within(shipmentsSection).getByRole('button', { name: 'View All' }))
    expect(onNavigate).toHaveBeenCalledWith('bookings')

    const fleetSection = screen.getByRole('article', { name: 'Live Fleet Map' })
    await userEvent.click(within(fleetSection).getByRole('button', { name: 'View Details' }))
    expect(onNavigate).toHaveBeenCalledWith('emergencies')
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
