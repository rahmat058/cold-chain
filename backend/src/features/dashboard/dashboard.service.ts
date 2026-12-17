import * as model from './dashboard.model.js'
import type { DashboardOverview } from './dashboard.types.js'

export const getOverview = async (): Promise<DashboardOverview> => {
  const [counts, capacity] = await Promise.all([model.getDashboardCounts(), model.getDashboardCapacity()])
  return {
    ...counts,
    totalPalletCapacity: capacity.totalPalletCapacity,
    allocatedPallets: capacity.allocatedPallets,
    availablePallets: Math.max(0, capacity.totalPalletCapacity - capacity.allocatedPallets),
  }
}
