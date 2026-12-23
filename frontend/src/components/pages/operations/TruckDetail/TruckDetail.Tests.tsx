import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import {
  getTruck,
  getTruckSlots,
  submitTelemetry,
  type TelemetryResult,
  type Truck,
  type TruckSlots,
} from '@/services/trucks'
import { TruckDetail } from './TruckDetail.Layout'

const searchParamsMock = vi.hoisted(() => ({ current: new URLSearchParams() }))

vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParamsMock.current,
}))

vi.mock('@/services/trucks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/trucks')>()
  return {
    ...actual,
    getTruck: vi.fn(),
    getTruckSlots: vi.fn(),
    submitTelemetry: vi.fn(),
  }
})

const mockedGetTruck = vi.mocked(getTruck)
const mockedGetTruckSlots = vi.mocked(getTruckSlots)
const mockedSubmitTelemetry = vi.mocked(submitTelemetry)

const sampleTruck: Truck = {
  id: 'truck-1',
  truckNumber: 'TRUCK-001',
  status: 'AVAILABLE',
  version: 3,
  totalCapacity: 10,
  allocatedPallets: 4,
  availablePallets: 6,
  temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  temperatureBounds: { minTemp: -25, maxTemp: -15 },
  origin: 'Dhaka',
  destination: 'Chattogram',
  originHub: {
    id: 'hub-1',
    code: 'DAC',
    name: 'Dhaka Cold Hub',
    region: 'Dhaka',
    latitude: 23.8103,
    longitude: 90.4125,
  },
  destinationHub: null,
  latitude: 23.8103,
  longitude: 90.4125,
}

function buildSlots(): TruckSlots {
  return {
    truckId: 'truck-1',
    totalCapacity: 10,
    allocatedPallets: 4,
    availablePallets: 6,
    slots: Array.from({ length: 10 }, (_, index) => {
      const slotNumber = index + 1
      if (slotNumber <= 2) {
        return {
          id: `truck-1:${slotNumber}`,
          slotNumber,
          status: 'OCCUPIED' as const,
          shipmentId: 'shipment-1',
          shipmentReference: 'SHIP-1001',
          allocationId: 'allocation-1',
          allocationType: 'BOOKING' as const,
        }
      }
      if (slotNumber <= 4) {
        return {
          id: `truck-1:${slotNumber}`,
          slotNumber,
          status: 'RESERVED' as const,
          shipmentId: 'shipment-2',
          shipmentReference: 'SHIP-2002',
          allocationId: 'allocation-2',
          allocationType: 'RESCUE' as const,
        }
      }
      return {
        id: `truck-1:${slotNumber}`,
        slotNumber,
        status: 'AVAILABLE' as const,
        shipmentId: null,
        shipmentReference: null,
        allocationId: null,
        allocationType: null,
      }
    }),
  }
}

const nonBreachResult: TelemetryResult = {
  telemetryId: 'telemetry-1',
  truckId: 'truck-1',
  observedTemp: -20,
  recordedAt: '2026-12-17T10:05:00.000Z',
  breach: false,
  severity: null,
  truckStatus: 'AVAILABLE',
  disruption: null,
  affectedShipments: [],
}

const breachResult: TelemetryResult = {
  telemetryId: 'telemetry-2',
  truckId: 'truck-1',
  observedTemp: -5,
  recordedAt: '2026-12-17T10:06:00.000Z',
  breach: true,
  severity: 'HIGH',
  truckStatus: 'MAINTENANCE',
  disruption: {
    id: 'emergency-1',
    truckId: 'truck-1',
    truckNumber: 'TRUCK-001',
    type: 'TEMPERATURE_BREACH',
    severity: 'HIGH',
    status: 'DETECTED',
    description: 'Telemetry reading -5°C breached the required temperature range.',
    observedTemp: -5,
    createdAt: '2026-12-17T10:06:00.000Z',
    updatedAt: '2026-12-17T10:06:00.000Z',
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
  affectedShipments: [
    {
      shipmentId: 'shipment-1',
      shipmentReference: 'SHIP-1001',
      affectedPallets: 8,
      requiredMinTemp: -22,
      requiredMaxTemp: -18,
    },
  ],
}

describe('Truck detail page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchParamsMock.current = new URLSearchParams()
    mockedGetTruck.mockResolvedValue(sampleTruck)
    mockedGetTruckSlots.mockResolvedValue(buildSlots())
    mockedSubmitTelemetry.mockResolvedValue(nonBreachResult)
  })

  it('renders truck summary, capacity breakdown, slots, temperature zones and route map', async () => {
    renderWithProviders(<TruckDetail truckId="truck-1" />)

    expect(await screen.findByRole('heading', { name: /Truck TRUCK-001/ })).toBeInTheDocument()
    expect(mockedGetTruck).toHaveBeenCalledWith('truck-1')
    expect(mockedGetTruckSlots).toHaveBeenCalledWith('truck-1')
    expect(screen.getByRole('link', { name: /Back to trucks/ })).toHaveAttribute('href', '/trucks')
    expect(screen.getByRole('heading', { name: 'Capacity breakdown' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Temperature zones' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Route & location' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Truck slots' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Record telemetry' })).toBeInTheDocument()
    expect(screen.getByText('Configured pallet slots')).toBeInTheDocument()
    expect(screen.getByText('Active bookings + rescue holds')).toBeInTheDocument()
    expect(screen.getByText('Ready for new allocations')).toBeInTheDocument()
    expect(screen.getByText('Origin')).toBeInTheDocument()
    expect(screen.getByText('Destination')).toBeInTheDocument()
    expect(screen.getByText('23.8103')).toBeInTheDocument()
    expect(screen.getByText('90.4125')).toBeInTheDocument()
    expect(screen.getAllByText('-25 to -15°C').length).toBeGreaterThan(0)
    expect(screen.getByRole('img', { name: 'Location map for TRUCK-001' })).toBeInTheDocument()
    expect(screen.getByText(/can accept up to 6 more pallets/)).toBeInTheDocument()

    expect((await screen.findAllByText('SHIP-2002 · Rescue')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Occupied').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Reserved').length).toBeGreaterThan(0)
    expect(screen.getByRole('list', { name: 'Truck slots' })).toBeInTheDocument()
  })

  it('shows an error state and retries loading the truck', async () => {
    mockedGetTruck.mockRejectedValueOnce(new Error('Truck not found.'))
    renderWithProviders(<TruckDetail truckId="missing" />)

    expect(await screen.findByText('Truck not found.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => expect(mockedGetTruck).toHaveBeenCalledTimes(2))
    expect(await screen.findByRole('heading', { name: /Truck TRUCK-001/ })).toBeInTheDocument()
  })

  it('shows a slot loading state and retries a slot error independently', async () => {
    let resolveSlots: (slots: TruckSlots) => void = () => undefined
    mockedGetTruckSlots.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveSlots = resolve
      }),
    )
    const { unmount } = renderWithProviders(<TruckDetail truckId="truck-1" />)
    await screen.findByRole('heading', { name: /Truck TRUCK-001/ })
    expect(screen.getByText('Loading truck slots…')).toBeInTheDocument()
    resolveSlots(buildSlots())
    expect((await screen.findAllByText('SHIP-2002 · Rescue')).length).toBeGreaterThan(0)
    unmount()

    mockedGetTruckSlots.mockRejectedValueOnce(new Error('Slot projection unavailable.'))
    renderWithProviders(<TruckDetail truckId="truck-1" />)
    expect(await screen.findByText('Slot projection unavailable.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect((await screen.findAllByText('SHIP-2002 · Rescue')).length).toBeGreaterThan(0)
  })

  it('shows an empty slot state when the projection has no slots', async () => {
    mockedGetTruckSlots.mockResolvedValueOnce({
      truckId: 'truck-1',
      totalCapacity: 10,
      allocatedPallets: 0,
      availablePallets: 10,
      slots: [],
    })
    renderWithProviders(<TruckDetail truckId="truck-1" />)
    await screen.findByRole('heading', { name: /Truck TRUCK-001/ })

    expect(await screen.findByText('No slots to display')).toBeInTheDocument()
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
      originHub: null,
      destinationHub: null,
    })
    mockedGetTruckSlots.mockResolvedValueOnce({
      ...buildSlots(),
      allocatedPallets: 10,
      availablePallets: 0,
    })
    renderWithProviders(<TruckDetail truckId="truck-1" />)

    await screen.findByRole('heading', { name: /Truck TRUCK-001/ })
    expect(screen.getByText('No route')).toBeInTheDocument()
    expect(screen.getByText('No coordinates configured')).toBeInTheDocument()
    expect(screen.getByText(/fully allocated/)).toBeInTheDocument()
    expect(screen.getByText('Fully allocated')).toBeInTheDocument()
  })

  it('validates the telemetry form before submitting', async () => {
    renderWithProviders(<TruckDetail truckId="truck-1" />)
    await screen.findByRole('heading', { name: 'Record telemetry' })
    expect(screen.getByLabelText('Idempotency key')).not.toHaveAttribute('readonly')

    await userEvent.click(screen.getByRole('button', { name: 'Record telemetry' }))

    expect(await screen.findByText('Observed temperature is required.')).toBeInTheDocument()
    expect(mockedSubmitTelemetry).not.toHaveBeenCalled()
  })

  it('submits telemetry with the editable idempotency key and shows a non-breach result', async () => {
    mockedSubmitTelemetry.mockResolvedValueOnce(nonBreachResult)
    renderWithProviders(<TruckDetail truckId="truck-1" />)
    await screen.findByRole('heading', { name: 'Record telemetry' })

    await userEvent.type(screen.getByLabelText('Observed temperature (°C)'), '-20')
    await userEvent.type(screen.getByLabelText('Source (optional)'), 'sensor-1')
    const keyInput = screen.getByLabelText('Idempotency key')
    await userEvent.clear(keyInput)
    await userEvent.type(keyInput, 'telemetry-key-1')
    await userEvent.click(screen.getByRole('button', { name: 'Record telemetry' }))

    await waitFor(() =>
      expect(mockedSubmitTelemetry).toHaveBeenCalledWith(
        'truck-1',
        { observedTemp: -20, source: 'sensor-1' },
        'telemetry-key-1',
      ),
    )
    expect(await screen.findByText('No breach detected')).toBeInTheDocument()
    expect(await screen.findByText('Telemetry recorded')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('Idempotency key')).not.toHaveValue('telemetry-key-1'))
  })

  it('shows a breach result with severity, truck status and a link to the created disruption', async () => {
    mockedSubmitTelemetry.mockResolvedValueOnce(breachResult)
    renderWithProviders(<TruckDetail truckId="truck-1" />)
    await screen.findByRole('heading', { name: 'Record telemetry' })

    await userEvent.type(screen.getByLabelText('Observed temperature (°C)'), '-5')
    await userEvent.click(screen.getByRole('button', { name: 'Record telemetry' }))

    expect(await screen.findByText('Temperature breach detected')).toBeInTheDocument()
    expect(screen.getByText('High severity')).toBeInTheDocument()
    expect(screen.getByText('Maintenance')).toBeInTheDocument()
    expect(screen.getByText(/1 affected shipment · 8 pallets/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View disruption' })).toHaveAttribute('href', '/emergencies/emergency-1')
    expect(await screen.findByText('Temperature breach recorded')).toBeInTheDocument()
  })

  it('keeps inputs and shows a plain-language error when telemetry submission fails', async () => {
    mockedSubmitTelemetry.mockRejectedValueOnce(
      new Error('This Idempotency-Key was already used with a different payload.'),
    )
    renderWithProviders(<TruckDetail truckId="truck-1" />)
    await screen.findByRole('heading', { name: 'Record telemetry' })

    await userEvent.type(screen.getByLabelText('Observed temperature (°C)'), '-20')
    const keyInput = screen.getByLabelText('Idempotency key')
    await userEvent.clear(keyInput)
    await userEvent.type(keyInput, 'reused-key')
    await userEvent.click(screen.getByRole('button', { name: 'Record telemetry' }))

    expect(
      await screen.findByText('This Idempotency-Key was already used with a different payload.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Observed temperature (°C)')).toHaveValue(-20)
    expect(screen.getByLabelText('Idempotency key')).toHaveValue('reused-key')
    expect(screen.queryByText('No breach detected')).not.toBeInTheDocument()
  })

  it('disables telemetry submission while pending and resets after success', async () => {
    let resolveTelemetry: (result: TelemetryResult) => void = () => undefined
    mockedSubmitTelemetry.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveTelemetry = resolve
      }),
    )
    renderWithProviders(<TruckDetail truckId="truck-1" />)
    await screen.findByRole('heading', { name: 'Record telemetry' })

    await userEvent.type(screen.getByLabelText('Observed temperature (°C)'), '-20')
    await userEvent.click(screen.getByRole('button', { name: 'Record telemetry' }))

    expect(await screen.findByRole('button', { name: 'Recording…' })).toBeDisabled()
    expect(screen.getByLabelText('Observed temperature (°C)')).toBeDisabled()

    resolveTelemetry(nonBreachResult)
    expect(await screen.findByText('No breach detected')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Record telemetry' })).toBeEnabled()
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

  it('renders slot summary totals from the derived projection', async () => {
    renderWithProviders(<TruckDetail truckId="truck-1" />)
    await screen.findAllByText('SHIP-2002 · Rescue')
    const slotSection = screen.getByRole('heading', { name: 'Truck slots' }).closest('section')
    expect(slotSection).not.toBeNull()
    if (slotSection) {
      expect(within(slotSection).getByText('Total capacity (pallets)')).toBeInTheDocument()
      expect(within(slotSection).getByText('Allocated capacity (pallets)')).toBeInTheDocument()
      expect(within(slotSection).getAllByText('Available capacity (pallets)').length).toBeGreaterThan(0)
      expect(within(slotSection).getByText('6 of 10 available')).toBeInTheDocument()
    }
  })
})
