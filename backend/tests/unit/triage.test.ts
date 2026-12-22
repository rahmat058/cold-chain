import { describe, expect, it } from 'vitest'
import { buildRescuePlanDraft } from '../../src/features/rescue/rescue.planner.js'
import {
  TRIAGE_ASSISTANT_PROVIDER,
  TRIAGE_ASSISTANT_VERSION,
  localTriageAssistant,
} from '../../src/features/rescue/rescue.triage.js'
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

const emergency = {
  type: 'COOLING_FAILURE' as const,
  severity: 'CRITICAL' as const,
  observedTemp: -5,
}

describe('local triage assistant', () => {
  it('summarises a complete plan deterministically without changing planner output', () => {
    const draft = buildRescuePlanDraft({
      affectedTruck,
      affectedUnits: [affectedUnit],
      candidateTrucks: [candidate({})],
    })
    const snapshot = structuredClone(draft)

    const first = localTriageAssistant.assist({ draft, emergency })
    const second = localTriageAssistant.assist({ draft, emergency })

    expect(first).toEqual(second)
    expect(draft).toEqual(snapshot)
    expect(first).toMatchObject({
      provider: TRIAGE_ASSISTANT_PROVIDER,
      version: TRIAGE_ASSISTANT_VERSION,
      recommendation: 'READY_FOR_REVIEW',
    })
    expect(first.summary).toContain('4 pallets')
    expect(first.summary).toContain('TRUCK-003')
    expect(first.riskFlags).toContain('Emergency severity is CRITICAL; prioritize dispatcher review.')
    expect(first.candidateNotes).toEqual([
      expect.objectContaining({ truckId: 'truck-candidate', truckNumber: 'TRUCK-003' }),
    ])
  })

  it('blocks recommendations when rescue coverage is incomplete', () => {
    const draft = buildRescuePlanDraft({
      affectedTruck,
      affectedUnits: [{ ...affectedUnit, palletCount: 6 }],
      candidateTrucks: [candidate({ availablePallets: 4 })],
    })

    const result = localTriageAssistant.assist({ draft, emergency: { ...emergency, severity: 'MEDIUM' } })

    expect(result.recommendation).toBe('INCOMPLETE_RESCUE')
    expect(result.summary).toContain('Only 4 of 6 affected pallets')
    expect(result.riskFlags).toContain('Incomplete coverage: only 4 of 6 affected pallets can be covered.')
    expect(result.riskFlags.some((flag) => flag.includes('Emergency severity'))).toBe(false)
  })

  it('reports no affected cargo without proposing candidates', () => {
    const draft = buildRescuePlanDraft({
      affectedTruck,
      affectedUnits: [],
      candidateTrucks: [candidate({})],
    })

    const result = localTriageAssistant.assist({ draft, emergency })

    expect(result.recommendation).toBe('NO_AFFECTED_CARGO')
    expect(result.summary).toContain('No active cargo is affected')
    expect(result.riskFlags).toContain('No active cargo is affected; no rescue transfer is required.')
    expect(result.candidateNotes).toEqual([])
  })

  it('exposes missing location, ETA and route fallbacks as risk flags', () => {
    const draft = buildRescuePlanDraft({
      affectedTruck: { ...affectedTruck, latitude: null, longitude: null, origin: null, destination: null },
      affectedUnits: [affectedUnit],
      candidateTrucks: [candidate({ origin: null, destination: null })],
    })

    const result = localTriageAssistant.assist({ draft, emergency })

    expect(result.riskFlags.some((flag) => flag.includes('Location data is missing'))).toBe(true)
    expect(result.riskFlags.some((flag) => flag.includes('Route data is missing'))).toBe(true)
    expect(result.riskFlags.some((flag) => flag.includes('ETA uses deterministic straight-line distance'))).toBe(true)
  })

  it('flags when no eligible truck satisfies deterministic constraints', () => {
    const draft = buildRescuePlanDraft({
      affectedTruck,
      affectedUnits: [affectedUnit],
      candidateTrucks: [
        candidate({
          id: 'truck-chilled',
          truckNumber: 'TRUCK-CHILLED',
          temperatureZones: [{ minTemp: 2, maxTemp: 8 }],
        }),
      ],
    })

    const result = localTriageAssistant.assist({ draft, emergency })

    expect(result.recommendation).toBe('INCOMPLETE_RESCUE')
    expect(result.riskFlags.some((flag) => flag.includes('No eligible rescue truck'))).toBe(true)
  })
})
