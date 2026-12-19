import { describe, expect, it } from 'vitest'
import {
  NEUTRAL_FACTOR_SCORE,
  PLANNER_VERSION,
  PLANNER_WEIGHTS,
  buildRescuePlanDraft,
  haversineKm,
} from '../../src/features/rescue/rescue.planner.js'
import type { AffectedCargoUnit, PlanningTruck } from '../../src/features/rescue/rescue.types.js'

const affectedTruck: PlanningTruck = {
  id: 'truck-affected',
  truckNumber: 'TRUCK-001',
  status: 'OUT_OF_SERVICE',
  origin: 'Dhaka',
  destination: 'Chattogram',
  latitude: 23.8103,
  longitude: 90.4125,
  temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  availablePallets: 0,
}

const affectedUnit: AffectedCargoUnit = {
  sourceAllocationId: 'alloc-1',
  shipmentId: 'shipment-1',
  shipmentReference: 'SHIP-1',
  palletCount: 4,
  requiredMinTemp: -22,
  requiredMaxTemp: -18,
  origin: 'Dhaka',
  destination: 'Chattogram',
}

const candidate = (overrides: Partial<PlanningTruck>): PlanningTruck => ({
  id: 'truck-candidate',
  truckNumber: 'TRUCK-003',
  status: 'AVAILABLE',
  origin: 'Dhaka',
  destination: 'Chattogram',
  latitude: 23.82,
  longitude: 90.42,
  temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  availablePallets: 6,
  ...overrides,
})

describe('rescue planner', () => {
  it('keeps planner version and weights centralized', () => {
    expect(PLANNER_VERSION).toBe('heuristic-v1')
    expect(PLANNER_WEIGHTS).toEqual({ distance: 40, eta: 30, capacityFit: 20, routeCompatibility: 10 })
    expect(
      PLANNER_WEIGHTS.distance + PLANNER_WEIGHTS.eta + PLANNER_WEIGHTS.capacityFit + PLANNER_WEIGHTS.routeCompatibility,
    ).toBe(100)
  })

  it('rejects ineligible candidates before scoring and explains why', () => {
    const draft = buildRescuePlanDraft({
      affectedTruck,
      affectedUnits: [affectedUnit],
      candidateTrucks: [
        candidate({}),
        candidate({
          id: 'truck-chilled',
          truckNumber: 'TRUCK-004',
          temperatureZones: [{ minTemp: 2, maxTemp: 8 }],
        }),
        candidate({
          id: 'truck-full',
          truckNumber: 'TRUCK-005',
          availablePallets: 0,
        }),
        candidate({
          id: 'truck-route',
          truckNumber: 'TRUCK-006',
          destination: 'Sylhet',
        }),
        candidate({
          id: 'truck-maint',
          truckNumber: 'TRUCK-007',
          status: 'MAINTENANCE',
        }),
      ],
    })

    expect(draft.complete).toBe(true)
    expect(draft.candidates).toHaveLength(1)
    expect(draft.candidates[0]).toMatchObject({
      truckId: 'truck-candidate',
      truckNumber: 'TRUCK-003',
      eligible: true,
      proposedPallets: 4,
    })
    expect(draft.allocations).toEqual([
      { truckId: 'truck-candidate', shipmentId: 'shipment-1', palletCount: 4, sourceAllocationId: 'alloc-1' },
    ])

    const rejected = new Map(draft.rejectedCandidates.map((entry) => [entry.truckId, entry.reasons]))
    expect(rejected.get('truck-chilled')).toContain('Temperature range is incompatible with the affected cargo.')
    expect(rejected.get('truck-full')).toContain('No remaining pallet capacity is available.')
    expect(rejected.get('truck-route')).toContain('Route is incompatible with the affected truck.')
    expect(rejected.get('truck-maint')?.some((reason) => reason.includes('only AVAILABLE trucks'))).toBe(true)
  })

  it('produces deterministic ordering and scores for the same input', () => {
    const input = {
      affectedTruck,
      affectedUnits: [affectedUnit],
      candidateTrucks: [
        candidate({ id: 'truck-far', truckNumber: 'TRUCK-FAR', latitude: 24.5, longitude: 91.0 }),
        candidate({ id: 'truck-near', truckNumber: 'TRUCK-NEAR', latitude: 23.82, longitude: 90.42 }),
        candidate({ id: 'truck-mid', truckNumber: 'TRUCK-MID', latitude: 23.95, longitude: 90.6 }),
      ],
    }
    const first = buildRescuePlanDraft(input)
    const second = buildRescuePlanDraft(input)
    expect(second).toEqual(first)
    expect(first.candidates.map((entry) => entry.truckId)).toEqual(['truck-near', 'truck-mid', 'truck-far'])
    const scores = first.candidates.map((entry) => entry.score)
    expect(scores[0]).toBeGreaterThanOrEqual(scores[1] ?? 0)
    expect(scores[1]).toBeGreaterThanOrEqual(scores[2] ?? 0)
  })

  it('uses neutral fallbacks and exposes limitations for missing location and route data', () => {
    const draft = buildRescuePlanDraft({
      affectedTruck: { ...affectedTruck, latitude: null, longitude: null, origin: null, destination: null },
      affectedUnits: [affectedUnit],
      candidateTrucks: [candidate({ origin: null, destination: null })],
    })
    const scored = draft.candidates[0]
    expect(scored?.scoreBreakdown.distance).toBe(NEUTRAL_FACTOR_SCORE)
    expect(scored?.scoreBreakdown.eta).toBe(NEUTRAL_FACTOR_SCORE)
    expect(scored?.scoreBreakdown.routeCompatibility).toBe(NEUTRAL_FACTOR_SCORE)
    expect(draft.limitations.some((entry) => entry.includes('Location data is missing'))).toBe(true)
    expect(draft.limitations.some((entry) => entry.includes('Route data is missing'))).toBe(true)
  })

  it('marks an incomplete rescue and limits proposed pallets to available capacity', () => {
    const draft = buildRescuePlanDraft({
      affectedTruck,
      affectedUnits: [{ ...affectedUnit, palletCount: 6 }],
      candidateTrucks: [candidate({ availablePallets: 4 })],
    })
    expect(draft.complete).toBe(false)
    expect(draft.coveredPallets).toBe(4)
    expect(draft.totalAffectedPallets).toBe(6)
    expect(draft.candidates[0]?.proposedPallets).toBe(4)
    expect(draft.limitations.some((entry) => entry.includes('Incomplete rescue'))).toBe(true)
  })

  it('breaks equal score and equal capacity ties by truck ID regardless of input order', () => {
    const truckA = candidate({ id: 'truck-a', truckNumber: 'TRUCK-Z' })
    const truckB = candidate({ id: 'truck-b', truckNumber: 'TRUCK-A' })

    const first = buildRescuePlanDraft({
      affectedTruck,
      affectedUnits: [affectedUnit],
      candidateTrucks: [truckB, truckA],
    })
    const second = buildRescuePlanDraft({
      affectedTruck,
      affectedUnits: [affectedUnit],
      candidateTrucks: [truckA, truckB],
    })

    expect(first.candidates.map((entry) => entry.truckId)).toEqual(['truck-a', 'truck-b'])
    expect(second.candidates.map((entry) => entry.truckId)).toEqual(['truck-a', 'truck-b'])
    expect(first.candidates[0]?.score).toBe(first.candidates[1]?.score)
    expect(first.candidates[0]?.proposedPallets).toBe(4)
    expect(first.allocations).toEqual([
      { truckId: 'truck-a', shipmentId: 'shipment-1', palletCount: 4, sourceAllocationId: 'alloc-1' },
    ])
    expect(second).toEqual(first)
  })

  it('computes deterministic haversine distance', () => {
    const distance = haversineKm({ latitude: 23.8103, longitude: 90.4125 }, { latitude: 22.3569, longitude: 91.7832 })
    expect(distance).toBeGreaterThan(200)
    expect(distance).toBeLessThan(240)
  })
})
