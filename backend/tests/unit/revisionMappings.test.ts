import { describe, expect, it } from 'vitest'
import { createBookingSchema } from '../../src/features/bookings/bookings.validation.js'
import {
  toLegacyEmergencyDetail,
  toLegacyRescuePlanSummary,
} from '../../src/features/emergencies/emergencies.adapters.js'
import { hashRequest } from '../../src/shared/idempotency.js'
import { toLegacyRescuePlanDetail, toLegacyRescuePlanGeneration } from '../../src/features/rescue/rescue.adapters.js'
import type { RescuePlanDetailDto, RescuePlanGenerationDto } from '../../src/features/rescue/rescue.types.js'
import type { EmergencyDetailDto, RescuePlanSummaryDto } from '../../src/features/emergencies/emergencies.types.js'

const shipmentBase = {
  reference: 'SHIP-ADAPTER-1',
  palletCount: 2,
  requiredMinTemp: -22,
  requiredMaxTemp: -18,
  origin: 'Dhaka',
  destination: 'Chattogram',
}

describe('v1 spoilageDeadline alias validation', () => {
  it('normalizes spoilageDeadline to deliveryBy', () => {
    const parsed = createBookingSchema.parse({
      shipment: { ...shipmentBase, spoilageDeadline: '2026-12-30T10:00:00.000Z' },
    })
    expect(parsed.shipment).toEqual({ ...shipmentBase, deliveryBy: '2026-12-30T10:00:00.000Z' })
    expect(parsed.shipment).not.toHaveProperty('spoilageDeadline')
  })

  it('produces the same idempotency hash for deliveryBy and spoilageDeadline aliases', () => {
    const viaDeliveryBy = createBookingSchema.parse({
      shipment: { ...shipmentBase, deliveryBy: '2026-12-30T10:00:00.000Z' },
    })
    const viaSpoilageDeadline = createBookingSchema.parse({
      shipment: { ...shipmentBase, spoilageDeadline: '2026-12-30T10:00:00.000Z' },
    })
    expect(hashRequest(viaSpoilageDeadline)).toBe(hashRequest(viaDeliveryBy))
  })

  it('rejects payloads providing both deliveryBy and spoilageDeadline', () => {
    expect(() =>
      createBookingSchema.parse({
        shipment: {
          ...shipmentBase,
          deliveryBy: '2026-12-30T10:00:00.000Z',
          spoilageDeadline: '2026-12-30T10:00:00.000Z',
        },
      }),
    ).toThrow()
  })
})

describe('legacy revision and disruption mappings', () => {
  const summary: RescuePlanSummaryDto = {
    rescuePlanId: 'plan-1',
    disruptionId: 'disruption-1',
    status: 'PENDING_APPROVAL',
    revision: 3,
    plannerVersion: 'heuristic-v1',
    complete: true,
    createdAt: '2026-12-17T10:00:00.000Z',
  }

  it('maps v1 plan summaries back to legacy version shape', () => {
    expect(toLegacyRescuePlanSummary(summary)).toEqual({
      rescuePlanId: 'plan-1',
      status: 'PENDING_APPROVAL',
      version: 3,
      plannerVersion: 'heuristic-v1',
      complete: true,
      createdAt: '2026-12-17T10:00:00.000Z',
    })
  })

  it('maps v1 emergency detail summaries back to legacy version shape', () => {
    const detail: EmergencyDetailDto = {
      id: 'disruption-1',
      truckId: 'truck-1',
      truckNumber: 'TRUCK-001',
      type: 'BREAKDOWN',
      severity: 'HIGH',
      status: 'PENDING_APPROVAL',
      description: 'Vendor reported a mechanical failure.',
      observedTemp: null,
      createdAt: '2026-12-17T10:00:00.000Z',
      updatedAt: '2026-12-17T10:00:00.000Z',
      affectedShipments: [],
      rescuePlans: [summary],
    }
    expect(toLegacyEmergencyDetail(detail)).toEqual({
      ...detail,
      rescuePlans: [toLegacyRescuePlanSummary(summary)],
    })
  })

  it('maps canonical v1 plan generation and detail DTOs to legacy version/emergencyId shapes', () => {
    const generation: RescuePlanGenerationDto = {
      rescuePlanId: 'plan-1',
      disruptionId: 'disruption-1',
      revision: 2,
      status: 'PENDING_APPROVAL',
      plannerVersion: 'heuristic-v1',
      createdAt: '2026-12-17T10:00:00.000Z',
      complete: true,
      candidates: [],
      rejectedCandidates: [],
      limitations: [],
      assistant: null,
    }
    expect(toLegacyRescuePlanGeneration(generation)).toEqual({
      rescuePlanId: 'plan-1',
      version: 2,
      status: 'PENDING_APPROVAL',
      plannerVersion: 'heuristic-v1',
      createdAt: '2026-12-17T10:00:00.000Z',
      complete: true,
      candidates: [],
      rejectedCandidates: [],
      limitations: [],
      assistant: null,
    })
    expect(toLegacyRescuePlanGeneration(generation)).not.toHaveProperty('disruptionId')

    const detail: RescuePlanDetailDto = {
      rescuePlanId: 'plan-1',
      disruptionId: 'disruption-1',
      revision: 2,
      status: 'APPROVED',
      plannerVersion: 'heuristic-v1',
      createdAt: '2026-12-17T10:00:00.000Z',
      updatedAt: '2026-12-17T10:05:00.000Z',
      approvedBy: 'dispatcher-1',
      decisionReason: null,
      complete: true,
      totalAffectedPallets: 4,
      coveredPallets: 4,
      candidates: [],
      rejectedCandidates: [],
      limitations: [],
      affectedShipments: [],
      assistant: null,
      allocations: [],
    }
    expect(toLegacyRescuePlanDetail(detail)).toMatchObject({
      rescuePlanId: 'plan-1',
      emergencyId: 'disruption-1',
      version: 2,
      status: 'APPROVED',
    })
    expect(toLegacyRescuePlanDetail(detail)).not.toHaveProperty('disruptionId')
  })
})
