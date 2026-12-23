import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, http } from '@/services/http'
import {
  createTruck,
  deleteTruck,
  getTruck,
  getTruckSlots,
  listTrucks,
  submitTelemetry,
  updateTruck,
} from './trucks.service'
import type { TelemetryResult, Truck, TruckSlots } from './trucks.types'

vi.mock('@/services/http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/http')>()
  return {
    ...actual,
    http: {
      get: vi.fn(),
      getWithMeta: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
  }
})

const hub = {
  id: 'hub-1',
  code: 'DAC',
  name: 'Dhaka Cold Hub',
  region: 'Dhaka',
  latitude: 23.8103,
  longitude: 90.4125,
}

const truck: Truck = {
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
  originHub: hub,
  destinationHub: null,
  latitude: 23.8103,
  longitude: 90.4125,
}

const slots: TruckSlots = {
  truckId: 'truck-1',
  totalCapacity: 4,
  allocatedPallets: 2,
  availablePallets: 2,
  slots: [
    {
      id: 'truck-1:1',
      slotNumber: 1,
      status: 'OCCUPIED',
      shipmentId: 'shipment-1',
      shipmentReference: 'SHIP-1001',
      allocationId: 'allocation-1',
      allocationType: 'BOOKING',
    },
    {
      id: 'truck-1:2',
      slotNumber: 2,
      status: 'RESERVED',
      shipmentId: 'shipment-2',
      shipmentReference: 'SHIP-1002',
      allocationId: 'allocation-2',
      allocationType: 'RESCUE',
    },
    {
      id: 'truck-1:3',
      slotNumber: 3,
      status: 'AVAILABLE',
      shipmentId: null,
      shipmentReference: null,
      allocationId: null,
      allocationType: null,
    },
    {
      id: 'truck-1:4',
      slotNumber: 4,
      status: 'AVAILABLE',
      shipmentId: null,
      shipmentReference: null,
      allocationId: null,
      allocationType: null,
    },
  ],
}

const telemetryResult: TelemetryResult = {
  telemetryId: 'telemetry-1',
  truckId: 'truck-1',
  observedTemp: -5,
  recordedAt: '2026-12-17T10:05:00.000Z',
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
    createdAt: '2026-12-17T10:05:00.000Z',
    updatedAt: '2026-12-17T10:05:00.000Z',
    affectedShipments: [],
  },
  affectedShipments: [],
}

describe('trucks.service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists trucks with query parameters and returns pagination meta', async () => {
    vi.mocked(http.getWithMeta).mockResolvedValue({
      data: [truck],
      meta: { page: 2, limit: 10, total: 11 },
    })
    const result = await listTrucks({ status: 'AVAILABLE', search: 'TRUCK', page: 2, limit: 10 })
    expect(http.getWithMeta).toHaveBeenCalledWith('/v1/trucks', {
      params: { status: 'AVAILABLE', search: 'TRUCK', page: 2, limit: 10 },
    })
    expect(result.data).toEqual([truck])
    expect(result.meta).toEqual({ page: 2, limit: 10, total: 11 })
  })

  it('gets a truck by id', async () => {
    vi.mocked(http.get).mockResolvedValue(truck)
    await expect(getTruck('truck-1')).resolves.toEqual(truck)
    expect(http.get).toHaveBeenCalledWith('/v1/trucks/truck-1')
  })

  it('loads the derived slot projection for a truck', async () => {
    vi.mocked(http.get).mockResolvedValue(slots)
    await expect(getTruckSlots('truck-1')).resolves.toEqual(slots)
    expect(http.get).toHaveBeenCalledWith('/v1/trucks/truck-1/slots')
  })

  it('creates and updates trucks through the documented v1 endpoints', async () => {
    vi.mocked(http.post).mockResolvedValue(truck)
    vi.mocked(http.patch).mockResolvedValue({ ...truck, status: 'MAINTENANCE', version: 4 })

    const payload = {
      truckNumber: 'TRUCK-001',
      totalCapacity: 10,
      temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
    }
    await expect(createTruck(payload)).resolves.toEqual(truck)
    expect(http.post).toHaveBeenCalledWith('/v1/trucks', payload)

    await expect(updateTruck('truck-1', { status: 'MAINTENANCE', expectedVersion: 3 })).resolves.toMatchObject({
      status: 'MAINTENANCE',
      version: 4,
    })
    expect(http.patch).toHaveBeenCalledWith('/v1/trucks/truck-1', { status: 'MAINTENANCE', expectedVersion: 3 })
  })

  it('submits telemetry with the Idempotency-Key header', async () => {
    vi.mocked(http.post).mockResolvedValue(telemetryResult)
    const payload = { observedTemp: -5, source: 'sensor-1' }
    await expect(submitTelemetry('truck-1', payload, 'telemetry-key-1')).resolves.toEqual(telemetryResult)
    expect(http.post).toHaveBeenCalledWith('/v1/trucks/truck-1/telemetry', payload, {
      headers: { 'Idempotency-Key': 'telemetry-key-1' },
    })
  })

  it('deletes a truck through the documented endpoint', async () => {
    vi.mocked(http.delete).mockResolvedValue({ id: 'truck-1' })
    await expect(deleteTruck('truck-1')).resolves.toEqual({ id: 'truck-1' })
    expect(http.delete).toHaveBeenCalledWith('/v1/trucks/truck-1')
  })

  it('propagates a typed ApiError from the http layer', async () => {
    const error = new ApiError(404, 'NOT_FOUND', 'Truck not found.')
    vi.mocked(http.get).mockRejectedValue(error)
    await expect(getTruck('missing')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      code: 'NOT_FOUND',
    })
  })

  it('propagates stale-version and telemetry conflict errors', async () => {
    vi.mocked(http.patch).mockRejectedValue(
      new ApiError(409, 'TRUCK_VERSION_CONFLICT', 'The truck was changed by another request.'),
    )
    await expect(updateTruck('truck-1', { status: 'MAINTENANCE', expectedVersion: 2 })).rejects.toMatchObject({
      status: 409,
      code: 'TRUCK_VERSION_CONFLICT',
    })

    vi.mocked(http.post).mockRejectedValue(
      new ApiError(409, 'IDEMPOTENCY_KEY_REUSED', 'This Idempotency-Key was already used with a different payload.'),
    )
    await expect(submitTelemetry('truck-1', { observedTemp: -5 }, 'reused-key')).rejects.toMatchObject({
      status: 409,
      code: 'IDEMPOTENCY_KEY_REUSED',
    })
  })
})
