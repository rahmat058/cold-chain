import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getTruckSlots, type TruckSlots } from '@/services/trucks'
import { renderHookWithProviders } from '@/test/render'
import { useTruckSlots } from './useTruckSlots'

vi.mock('@/services/trucks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/trucks')>()
  return { ...actual, getTruckSlots: vi.fn() }
})

const mockedGetTruckSlots = vi.mocked(getTruckSlots)

const sampleSlots: TruckSlots = {
  truckId: 'truck-1',
  totalCapacity: 3,
  allocatedPallets: 2,
  availablePallets: 1,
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
  ],
}

describe('useTruckSlots', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedGetTruckSlots.mockResolvedValue(sampleSlots)
  })

  it('loads the derived slot projection for the truck', async () => {
    const { result } = renderHookWithProviders(() => useTruckSlots('truck-1'))

    await waitFor(() => expect(result.current.data?.slots).toHaveLength(3))
    expect(mockedGetTruckSlots).toHaveBeenCalledWith('truck-1')
    expect(result.current.isError).toBe(false)
  })

  it('exposes a plain-language error and retries through refetch', async () => {
    mockedGetTruckSlots.mockRejectedValueOnce(new Error('Truck slots unavailable.'))
    const { result } = renderHookWithProviders(() => useTruckSlots('truck-1'))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('Truck slots unavailable.')

    act(() => {
      void result.current.refetch()
    })
    await waitFor(() => expect(result.current.data?.slots).toHaveLength(3))
    expect(mockedGetTruckSlots).toHaveBeenCalledTimes(2)
  })
})
