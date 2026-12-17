import { describe, expect, it, vi } from 'vitest'
import { http } from '@/services/http'
import { getOverview } from './dashboard.service'
import type { DashboardOverview } from './dashboard.types'

vi.mock('@/services/http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/http')>()
  return {
    ...actual,
    http: {
      get: vi.fn(),
      getWithMeta: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
    },
  }
})

describe('dashboard.service', () => {
  it('requests the dashboard overview endpoint', async () => {
    const overview: DashboardOverview = {
      totalTrucks: 5,
      availableTrucks: 4,
      activeBookings: 2,
      activeEmergencies: 1,
      pendingRescuePlans: 1,
      totalPalletCapacity: 48,
      allocatedPallets: 12,
      availablePallets: 36,
    }
    vi.mocked(http.get).mockResolvedValue(overview)
    await expect(getOverview()).resolves.toEqual(overview)
    expect(http.get).toHaveBeenCalledWith('/dashboard/overview')
  })
})
