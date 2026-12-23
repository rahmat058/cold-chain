import { act, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTruck, deleteTruck, listTrucks, updateTruck, type Truck } from '@/services/trucks'
import { ApiError } from '@/services/http'
import { renderHookWithProviders } from '@/test/render'
import { useTrucks } from './useTrucks'

const routerReplace = vi.hoisted(() => vi.fn())
const searchParamsMock = vi.hoisted(() => ({ current: new URLSearchParams() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: routerReplace, push: vi.fn() }),
  useSearchParams: () => searchParamsMock.current,
  usePathname: () => '/trucks',
}))

vi.mock('@/services/trucks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/trucks')>()
  return { ...actual, listTrucks: vi.fn(), createTruck: vi.fn(), updateTruck: vi.fn(), deleteTruck: vi.fn() }
})

const mockedListTrucks = vi.mocked(listTrucks)
const mockedCreateTruck = vi.mocked(createTruck)
const mockedUpdateTruck = vi.mocked(updateTruck)
const mockedDeleteTruck = vi.mocked(deleteTruck)

const sampleTruck: Truck = {
  id: 'truck-1',
  truckNumber: 'TRUCK-001',
  status: 'AVAILABLE',
  version: 3,
  totalCapacity: 10,
  allocatedPallets: 0,
  availablePallets: 10,
  temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  temperatureBounds: { minTemp: -25, maxTemp: -15 },
  origin: 'Dhaka',
  destination: 'Chattogram',
  originHub: null,
  destinationHub: null,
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
    searchParamsMock.current = new URLSearchParams()
    mockedListTrucks.mockResolvedValue({ data: [sampleTruck], meta: { page: 1, limit: 10, total: 1 } })
    mockedCreateTruck.mockResolvedValue({ ...sampleTruck, id: 'truck-2', truckNumber: 'TRUCK-002' })
    mockedUpdateTruck.mockResolvedValue({ ...sampleTruck, truckNumber: 'TRUCK-002' })
    mockedDeleteTruck.mockResolvedValue({ id: 'truck-1' })
  })

  it('loads trucks and resets the page when filters change', async () => {
    const { result } = renderHookWithProviders(() => useTrucks())

    await waitFor(() => expect(result.current.data?.data).toHaveLength(1))
    expect(mockedListTrucks).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, limit: 10 }))

    act(() => result.current.setPage(2))
    act(() => result.current.updateStatusFilter('AVAILABLE'))
    expect(result.current.page).toBe(1)
  })

  it('initializes the search filter and highlight from the URL and syncs search changes', async () => {
    searchParamsMock.current = new URLSearchParams('search=TRUCK-002&highlight=truck-2')
    const { result } = renderHookWithProviders(() => useTrucks())

    expect(result.current.search).toBe('TRUCK-002')
    expect(result.current.highlightId).toBe('truck-2')
    await waitFor(() =>
      expect(mockedListTrucks).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'TRUCK-002' })),
    )

    act(() => result.current.updateSearch('TRUCK-003'))
    await waitFor(
      () => expect(routerReplace).toHaveBeenCalledWith('/trucks?search=TRUCK-003&highlight=truck-2', { scroll: false }),
      { timeout: 1500 },
    )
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
    await waitFor(() => expect(mockedUpdateTruck).toHaveBeenCalledWith('truck-1', { ...payload, expectedVersion: 3 }))
  })

  it('exposes the mutation error as the form server error', async () => {
    mockedCreateTruck.mockRejectedValueOnce(new Error('Truck number already exists.'))
    const { result } = renderHookWithProviders(() => useTrucks())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.openCreate())
    act(() => result.current.submitTruck(payload))

    await waitFor(() => expect(result.current.serverError).toBe('Truck number already exists.'))
  })

  it('refreshes truck data and closes the edit form on a stale version conflict', async () => {
    mockedUpdateTruck.mockRejectedValueOnce(
      new ApiError(409, 'TRUCK_VERSION_CONFLICT', 'Truck changed since it was loaded.', {
        expectedVersion: 3,
        currentVersion: 4,
      }),
    )
    const { result } = renderHookWithProviders(() => useTrucks())
    await waitFor(() => expect(result.current.data).toBeDefined())
    const callsBefore = mockedListTrucks.mock.calls.length

    act(() => result.current.openEdit(sampleTruck))
    act(() => result.current.submitTruck(payload))

    await waitFor(() => expect(result.current.isFormOpen).toBe(false))
    await waitFor(() => expect(mockedListTrucks.mock.calls.length).toBeGreaterThan(callsBefore))
    expect(result.current.serverError).toBe('Truck changed since it was loaded.')
    expect((await screen.findAllByText('Unable to save truck')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Truck changed since it was loaded.').length).toBeGreaterThan(0)
  })

  it('confirms and cancels truck deletion with a success toast', async () => {
    const { result } = renderHookWithProviders(() => useTrucks())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.requestDelete(sampleTruck))
    expect(result.current.deleteTarget?.id).toBe('truck-1')

    act(() => result.current.dismissDelete())
    expect(result.current.deleteTarget).toBeNull()

    act(() => result.current.requestDelete(sampleTruck))
    act(() => result.current.confirmDelete())

    await waitFor(() => expect(mockedDeleteTruck).toHaveBeenCalledWith('truck-1'))
    await waitFor(() => expect(result.current.deleteTarget).toBeNull())
    expect(await screen.findByText('Truck deleted')).toBeInTheDocument()
    expect(screen.getByText('TRUCK-001 was deleted.')).toBeInTheDocument()
  })

  it('keeps the delete dialog open and exposes a plain-language error on failure', async () => {
    mockedDeleteTruck.mockRejectedValueOnce(new Error('Truck has active allocations.'))
    const { result } = renderHookWithProviders(() => useTrucks())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.requestDelete(sampleTruck))
    act(() => result.current.confirmDelete())

    await waitFor(() => expect(result.current.deleteError).toBe('Truck has active allocations.'))
    expect(result.current.deleteTarget?.id).toBe('truck-1')
    expect(result.current.isDeleting).toBe(false)
  })

  it('prevents dismissing the delete confirmation while a delete is pending', async () => {
    let resolveDelete: (value: { id: string }) => void = () => undefined
    mockedDeleteTruck.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveDelete = resolve
      }),
    )
    const { result } = renderHookWithProviders(() => useTrucks())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.requestDelete(sampleTruck))
    act(() => result.current.confirmDelete())
    await waitFor(() => expect(result.current.isDeleting).toBe(true))

    act(() => result.current.dismissDelete())
    expect(result.current.deleteTarget?.id).toBe('truck-1')

    act(() => {
      resolveDelete({ id: 'truck-1' })
    })
    await waitFor(() => expect(result.current.deleteTarget).toBeNull())
  })
})
