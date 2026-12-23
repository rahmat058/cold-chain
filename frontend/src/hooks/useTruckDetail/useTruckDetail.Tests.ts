import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getTruck, type Truck } from '@/services/trucks'
import { renderHookWithProviders } from '@/test/render'
import { useTruckDetail } from './useTruckDetail'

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
  version: 1,
  totalCapacity: 10,
  allocatedPallets: 4,
  availablePallets: 6,
  temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  temperatureBounds: { minTemp: -25, maxTemp: -15 },
  origin: 'Dhaka',
  destination: 'Chattogram',
  originHub: null,
  destinationHub: null,
  latitude: 23.8103,
  longitude: 90.4125,
}

describe('useTruckDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchParamsMock.current = new URLSearchParams()
    mockedGetTruck.mockResolvedValue(sampleTruck)
  })

  it('loads the truck detail by id', async () => {
    const { result } = renderHookWithProviders(() => useTruckDetail('truck-1'))

    await waitFor(() => expect(result.current.data?.truckNumber).toBe('TRUCK-001'))
    expect(mockedGetTruck).toHaveBeenCalledWith('truck-1')
    expect(result.current.isError).toBe(false)
  })

  it('exposes a plain-language error when the truck cannot be loaded', async () => {
    mockedGetTruck.mockRejectedValueOnce(new Error('Truck not found.'))
    const { result } = renderHookWithProviders(() => useTruckDetail('missing'))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('Truck not found.')
  })

  it('marks the truck as highlighted only when the highlight query matches its id', async () => {
    searchParamsMock.current = new URLSearchParams('highlight=truck-1')
    const matching = renderHookWithProviders(() => useTruckDetail('truck-1'))
    await waitFor(() => expect(matching.result.current.data).toBeDefined())
    expect(matching.result.current.isHighlighted).toBe(true)

    searchParamsMock.current = new URLSearchParams('highlight=other-truck')
    const other = renderHookWithProviders(() => useTruckDetail('truck-1'))
    await waitFor(() => expect(other.result.current.data).toBeDefined())
    expect(other.result.current.isHighlighted).toBe(false)
  })
})
