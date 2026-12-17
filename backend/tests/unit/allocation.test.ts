import { describe, expect, it } from 'vitest'
import { allocatePalletsDeterministic, routeFitScore } from '../../src/shared/routing.js'

describe('route fit', () => {
  it('prefers exact route matches over partial and unrelated routes', () => {
    const shipment = { origin: 'Dhaka', destination: 'Chattogram' }
    expect(routeFitScore({ origin: 'Dhaka', destination: 'Chattogram' }, shipment)).toBe(2)
    expect(routeFitScore({ origin: 'Dhaka', destination: 'Sylhet' }, shipment)).toBe(1)
    expect(routeFitScore({ origin: 'Khulna', destination: 'Sylhet' }, shipment)).toBe(0)
    expect(routeFitScore({ origin: null, destination: null }, shipment)).toBe(0)
  })
})

describe('deterministic allocation', () => {
  it('splits pallets by route fit, then remaining capacity, then stable truck id', () => {
    const result = allocatePalletsDeterministic(
      [
        { truckId: 'truck-b', truckNumber: 'TRUCK-B', availablePallets: 4, routeFit: 2 },
        { truckId: 'truck-a', truckNumber: 'TRUCK-A', availablePallets: 4, routeFit: 2 },
        { truckId: 'truck-c', truckNumber: 'TRUCK-C', availablePallets: 5, routeFit: 1 },
      ],
      6,
    )
    expect(result.uncoveredPallets).toBe(0)
    expect(result.allocations).toEqual([
      { truckId: 'truck-a', truckNumber: 'TRUCK-A', palletCount: 4 },
      { truckId: 'truck-b', truckNumber: 'TRUCK-B', palletCount: 2 },
    ])
  })

  it('allocates 4 + 2 for the demo split across 4 and 3 free slots', () => {
    const result = allocatePalletsDeterministic(
      [
        { truckId: 'truck-3', truckNumber: 'TRUCK-3', availablePallets: 3, routeFit: 2 },
        { truckId: 'truck-4', truckNumber: 'TRUCK-4', availablePallets: 4, routeFit: 2 },
      ],
      6,
    )
    expect(result.allocations.map((allocation) => allocation.palletCount)).toEqual([4, 2])
    expect(result.uncoveredPallets).toBe(0)
  })

  it('reports uncovered pallets when total capacity is insufficient', () => {
    const result = allocatePalletsDeterministic(
      [{ truckId: 'truck-1', truckNumber: 'TRUCK-1', availablePallets: 2, routeFit: 2 }],
      5,
    )
    expect(result.allocations).toEqual([{ truckId: 'truck-1', truckNumber: 'TRUCK-1', palletCount: 2 }])
    expect(result.uncoveredPallets).toBe(3)
  })
})
