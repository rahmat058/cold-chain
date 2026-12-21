import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { searchGlobal, type GlobalSearchResponse } from '@/services/search'
import { useCommandPaletteStore } from '@/store/commandPalette'
import { renderHookWithProviders } from '@/test/render'
import { useGlobalSearch } from './useGlobalSearch'

const routerPush = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: routerPush }),
}))

vi.mock('@/services/search', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/search')>()
  return { ...actual, searchGlobal: vi.fn() }
})

const mockedSearchGlobal = vi.mocked(searchGlobal)

const searchResponse: GlobalSearchResponse = {
  query: 'ship',
  results: [
    {
      id: 'truck-1',
      entityType: 'TRUCK',
      title: 'TRUCK-001',
      subtitle: 'Dhaka → Chattogram',
      reference: 'TRUCK-001',
      matchedField: 'truckNumber',
    },
    {
      id: 'booking-1',
      entityType: 'BOOKING',
      title: 'SHIP-1001',
      subtitle: 'Confirmed · 8 pallets',
      reference: 'SHIP-1001',
      matchedField: 'reference',
    },
    {
      id: 'emergency-1',
      entityType: 'EMERGENCY',
      title: 'Cooling failure · TRUCK-002',
      subtitle: 'Critical',
      reference: null,
      matchedField: 'truckNumber',
    },
    {
      id: 'plan-1',
      entityType: 'RESCUE_PLAN',
      title: 'Rescue plan plan-1',
      subtitle: 'Pending approval',
      reference: null,
      matchedField: null,
    },
    {
      id: 'location-dhaka',
      entityType: 'LOCATION',
      title: 'Dhaka',
      subtitle: 'Origin / destination',
      reference: null,
      matchedField: 'origin',
    },
  ],
}

describe('useGlobalSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useCommandPaletteStore.setState({ isOpen: false })
    mockedSearchGlobal.mockResolvedValue(searchResponse)
  })

  it('toggles the palette from Ctrl+K and Meta+K and prevents the browser default', () => {
    renderHookWithProviders(() => useGlobalSearch())

    const ctrlK = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true, bubbles: true })
    act(() => {
      window.dispatchEvent(ctrlK)
    })
    expect(useCommandPaletteStore.getState().isOpen).toBe(true)
    expect(ctrlK.defaultPrevented).toBe(true)

    const metaK = new KeyboardEvent('keydown', { key: 'K', metaKey: true, cancelable: true, bubbles: true })
    act(() => {
      window.dispatchEvent(metaK)
    })
    expect(useCommandPaletteStore.getState().isOpen).toBe(false)
    expect(metaK.defaultPrevented).toBe(true)
  })

  it('debounces searches only while the palette is open and groups results with deep links', async () => {
    const { result } = renderHookWithProviders(() => useGlobalSearch())

    act(() => result.current.setQuery('ship'))
    expect(mockedSearchGlobal).not.toHaveBeenCalled()

    act(() => result.current.openPalette())
    act(() => result.current.setQuery('ship'))

    await waitFor(() => expect(mockedSearchGlobal).toHaveBeenCalledWith('ship'), { timeout: 1200 })
    await waitFor(() => expect(result.current.groups).toHaveLength(5), { timeout: 1200 })

    expect(result.current.groups.map((group) => group.entityType)).toEqual([
      'TRUCK',
      'BOOKING',
      'EMERGENCY',
      'RESCUE_PLAN',
      'LOCATION',
    ])
    expect(result.current.groups[0]?.results[0]?.href).toBe('/trucks?search=TRUCK-001&highlight=truck-1')
    expect(result.current.groups[1]?.results[0]?.href).toBe('/bookings?shipmentReference=SHIP-1001&highlight=booking-1')
    expect(result.current.groups[2]?.results[0]?.href).toBe('/emergencies/emergency-1?highlight=emergency-1')
    expect(result.current.groups[3]?.results[0]?.href).toBe('/rescue-plans/plan-1?highlight=plan-1')
    expect(result.current.groups[4]?.results[0]?.href).toBe('/trucks?search=Dhaka')

    act(() => result.current.selectResult(result.current.groups[0]!.results[0]!))
    expect(routerPush).toHaveBeenCalledWith('/trucks?search=TRUCK-001&highlight=truck-1')
    expect(useCommandPaletteStore.getState().isOpen).toBe(false)
  })

  it('does not search while the palette is closed', async () => {
    const { result } = renderHookWithProviders(() => useGlobalSearch())

    act(() => result.current.setQuery('ship'))
    await new Promise((resolve) => setTimeout(resolve, 320))

    expect(mockedSearchGlobal).not.toHaveBeenCalled()
    expect(result.current.results).toEqual([])
  })

  it('exposes a plain-language error when the search request fails', async () => {
    mockedSearchGlobal.mockRejectedValueOnce(new Error('Search service is unavailable.'))
    const { result } = renderHookWithProviders(() => useGlobalSearch())

    act(() => result.current.openPalette())
    act(() => result.current.setQuery('ship'))

    await waitFor(() => expect(result.current.error).toBe('Search service is unavailable.'), { timeout: 1200 })
    expect(result.current.isError).toBe(true)
    expect(result.current.isLoading).toBe(false)
  })

  it('navigates to a quick link and closes the palette', () => {
    const { result } = renderHookWithProviders(() => useGlobalSearch())

    act(() => result.current.openPalette())
    act(() => result.current.navigateTo('/dashboard'))

    expect(routerPush).toHaveBeenCalledWith('/dashboard')
    expect(useCommandPaletteStore.getState().isOpen).toBe(false)
  })
})
