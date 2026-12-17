export interface RouteLike {
  origin: string | null
  destination: string | null
}

export interface ShipmentRoute {
  origin: string
  destination: string
}

const normalizePlace = (value: string | null | undefined): string | null => {
  if (!value) return null
  const normalized = value.trim().toLowerCase()
  return normalized === '' ? null : normalized
}

export const routeFitScore = (truck: RouteLike, shipment: ShipmentRoute): number => {
  const truckOrigin = normalizePlace(truck.origin)
  const truckDestination = normalizePlace(truck.destination)
  const shipmentOrigin = normalizePlace(shipment.origin)
  const shipmentDestination = normalizePlace(shipment.destination)
  const originMatches = truckOrigin !== null && truckOrigin === shipmentOrigin
  const destinationMatches = truckDestination !== null && truckDestination === shipmentDestination
  if (originMatches && destinationMatches) return 2
  if (originMatches || destinationMatches) return 1
  return 0
}

export interface AllocatableTruck {
  truckId: string
  truckNumber: string
  availablePallets: number
  routeFit: number
}

export interface PalletAllocation {
  truckId: string
  truckNumber: string
  palletCount: number
}

export const compareStableStrings = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)

export const allocatePalletsDeterministic = (
  candidates: AllocatableTruck[],
  palletCount: number,
): { allocations: PalletAllocation[]; uncoveredPallets: number } => {
  const sorted = [...candidates].sort(
    (a, b) =>
      b.routeFit - a.routeFit || b.availablePallets - a.availablePallets || compareStableStrings(a.truckId, b.truckId),
  )
  const allocations: PalletAllocation[] = []
  let remaining = palletCount

  for (const candidate of sorted) {
    if (remaining <= 0) break
    const available = Math.max(0, candidate.availablePallets)
    if (available === 0) continue
    const take = Math.min(available, remaining)
    allocations.push({
      truckId: candidate.truckId,
      truckNumber: candidate.truckNumber,
      palletCount: take,
    })
    remaining -= take
  }

  return { allocations, uncoveredPallets: remaining }
}
