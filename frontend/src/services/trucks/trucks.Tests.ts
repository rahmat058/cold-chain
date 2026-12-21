import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, http } from '@/services/http'
import { createTruck, deleteTruck, getTruck, listTrucks, updateTruck } from './trucks.service'
import type { Truck } from './trucks.types'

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

const truck: Truck = {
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
    expect(http.getWithMeta).toHaveBeenCalledWith('/trucks', {
      params: { status: 'AVAILABLE', search: 'TRUCK', page: 2, limit: 10 },
    })
    expect(result.data).toEqual([truck])
    expect(result.meta).toEqual({ page: 2, limit: 10, total: 11 })
  })

  it('gets a truck by id', async () => {
    vi.mocked(http.get).mockResolvedValue(truck)
    await expect(getTruck('truck-1')).resolves.toEqual(truck)
    expect(http.get).toHaveBeenCalledWith('/trucks/truck-1')
  })

  it('creates and updates trucks through the documented endpoints', async () => {
    vi.mocked(http.post).mockResolvedValue(truck)
    vi.mocked(http.patch).mockResolvedValue({ ...truck, status: 'MAINTENANCE' })

    const payload = {
      truckNumber: 'TRUCK-001',
      totalCapacity: 10,
      temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
    }
    await expect(createTruck(payload)).resolves.toEqual(truck)
    expect(http.post).toHaveBeenCalledWith('/trucks', payload)

    await expect(updateTruck('truck-1', { status: 'MAINTENANCE' })).resolves.toMatchObject({
      status: 'MAINTENANCE',
    })
    expect(http.patch).toHaveBeenCalledWith('/trucks/truck-1', { status: 'MAINTENANCE' })
  })

  it('deletes a truck through the documented endpoint', async () => {
    vi.mocked(http.delete).mockResolvedValue({ id: 'truck-1' })
    await expect(deleteTruck('truck-1')).resolves.toEqual({ id: 'truck-1' })
    expect(http.delete).toHaveBeenCalledWith('/trucks/truck-1')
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
})
