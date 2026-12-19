import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getOverview } from '@/services/dashboard'
import { useAlertStore } from '@/store/alerts'
import { renderHookWithProviders } from '@/test/render'
import { useAlertCountSync } from './useAlertCountSync'

vi.mock('@/services/dashboard', () => ({ getOverview: vi.fn() }))

const mockedGetOverview = vi.mocked(getOverview)

const overview = {
  totalTrucks: 4,
  availableTrucks: 2,
  activeBookings: 3,
  activeEmergencies: 5,
  pendingRescuePlans: 1,
  totalPalletCapacity: 40,
  allocatedPallets: 10,
  availablePallets: 30,
}

describe('useAlertCountSync', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAlertStore.setState({ alertCount: 0 })
  })

  it('syncs the active emergency count from the overview endpoint into the global store', async () => {
    mockedGetOverview.mockResolvedValue(overview)

    renderHookWithProviders(() => useAlertCountSync())

    await waitFor(() => expect(useAlertStore.getState().alertCount).toBe(5))
  })

  it('keeps the previous count when the overview request fails', async () => {
    useAlertStore.setState({ alertCount: 2 })
    mockedGetOverview.mockRejectedValue(new Error('Overview unavailable'))

    renderHookWithProviders(() => useAlertCountSync())

    await waitFor(() => expect(mockedGetOverview).toHaveBeenCalledOnce())
    expect(useAlertStore.getState().alertCount).toBe(2)
  })
})
