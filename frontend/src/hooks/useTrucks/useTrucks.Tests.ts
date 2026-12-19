import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTruck, listTrucks, updateTruck, type Truck } from '@/services/trucks'
import { renderHookWithProviders } from '@/test/render'
import { useTrucks } from './useTrucks'

vi.mock('@/services/trucks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/trucks')>()
  return { ...actual, listTrucks: vi.fn(), createTruck: vi.fn(), updateTruck: vi.fn() }
})

const mockedListTrucks = vi.mocked(listTrucks)
const mockedCreateTruck = vi.mocked(createTruck)
const mockedUpdateTruck = vi.mocked(updateTruck)

const sampleTruck: Truck = {
  id: 'truck-1',
  truckNumber: 'TRUCK-001',
  status: 'AVAILABLE',
  totalCapacity: 10,
  allocatedPallets: 0,
  availablePallets: 10,
  temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  origin: 'Dhaka',
  destination: 'Chattogram',
  latitude: null,
  longitude: null,
}

const payload = {
  truckNumber: 'TRUCK-002',
  totalCapacity: 12,
  status: 'AVAILABLE' as const,
  temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
}

describe('useTrucks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedListTrucks.mockResolvedValue({ data: [sampleTruck], meta: { page: 1, limit: 10, total: 1 } })
    mockedCreateTruck.mockResolvedValue({ ...sampleTruck, id: 'truck-2', truckNumber: 'TRUCK-002' })
    mockedUpdateTruck.mockResolvedValue({ ...sampleTruck, truckNumber: 'TRUCK-002' })
  })

  it('loads trucks and resets the page when filters change', async () => {
    const { result } = renderHookWithProviders(() => useTrucks())

    await waitFor(() => expect(result.current.data?.data).toHaveLength(1))
    expect(mockedListTrucks).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, limit: 10 }))

    act(() => result.current.setPage(2))
    act(() => result.current.updateStatusFilter('AVAILABLE'))
    expect(result.current.page).toBe(1)
  })

  it('submits create and edit payloads through the matching service call', async () => {
    const { result } = renderHookWithProviders(() => useTrucks())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.openCreate())
    expect(result.current.formMode).toBe('create')
    expect(result.current.isFormOpen).toBe(true)

    act(() => result.current.submitTruck(payload))
    await waitFor(() => expect(mockedCreateTruck).toHaveBeenCalledWith(payload))
    await waitFor(() => expect(result.current.isFormOpen).toBe(false))

    act(() => result.current.openEdit(sampleTruck))
    expect(result.current.formMode).toBe('edit')
    expect(result.current.editingTruck).toBe(sampleTruck)

    act(() => result.current.submitTruck(payload))
    await waitFor(() => expect(mockedUpdateTruck).toHaveBeenCalledWith('truck-1', payload))
  })

  it('exposes the mutation error as the form server error', async () => {
    mockedCreateTruck.mockRejectedValueOnce(new Error('Truck number already exists.'))
    const { result } = renderHookWithProviders(() => useTrucks())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.openCreate())
    act(() => result.current.submitTruck(payload))

    await waitFor(() => expect(result.current.serverError).toBe('Truck number already exists.'))
  })
})
