import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, http } from '@/services/http'
import { approvePlan, deletePlan, executePlan, generatePlan, getPlan, listPlans, rejectPlan } from './rescue.service'
import type { ApprovePlanResult, ExecutePlanResult, RescuePlanDetail, RescuePlanGeneration } from './rescue.types'

vi.mock('@/services/http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/http')>()
  return {
    ...actual,
    http: {
      get: vi.fn(),
      getWithMeta: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
  }
})

const generation: RescuePlanGeneration = {
  rescuePlanId: 'plan-1',
  disruptionId: 'emergency-1',
  revision: 1,
  status: 'PENDING_APPROVAL',
  plannerVersion: 'heuristic-v1',
  createdAt: '2026-12-17T10:00:00.000Z',
  complete: true,
  candidates: [
    {
      truckId: 'truck-3',
      truckNumber: 'TRUCK-003',
      eligible: true,
      proposedPallets: 4,
      score: 91.5,
      scoreBreakdown: { distance: 95, eta: 90, capacityFit: 85, routeCompatibility: 100 },
      reasons: ['Temperature range is compatible with the affected cargo.'],
    },
  ],
  rejectedCandidates: [
    {
      truckId: 'truck-4',
      truckNumber: 'TRUCK-004',
      reasons: ['Temperature range is incompatible with the affected cargo.'],
    },
  ],
  limitations: [],
  assistant: {
    provider: 'local-heuristic',
    version: 'local-triage-v1',
    summary: 'All 4 affected pallets can be covered by 1 eligible truck; dispatcher review is required.',
    recommendation: 'READY_FOR_REVIEW',
    riskFlags: [],
    candidateNotes: [{ truckId: 'truck-3', truckNumber: 'TRUCK-003', note: '4 pallets proposed at score 91.5.' }],
  },
}

const detail: RescuePlanDetail = {
  rescuePlanId: 'plan-1',
  disruptionId: 'emergency-1',
  revision: 1,
  status: 'PENDING_APPROVAL',
  plannerVersion: 'heuristic-v1',
  createdAt: '2026-12-17T10:00:00.000Z',
  updatedAt: '2026-12-17T10:00:00.000Z',
  approvedBy: null,
  decisionReason: null,
  complete: true,
  totalAffectedPallets: 4,
  coveredPallets: 4,
  candidates: generation.candidates,
  rejectedCandidates: generation.rejectedCandidates,
  limitations: [],
  affectedShipments: [],
  assistant: generation.assistant,
  allocations: [
    {
      id: 'allocation-1',
      truckId: 'truck-3',
      truckNumber: 'TRUCK-003',
      shipmentId: 'shipment-1',
      shipmentReference: 'SHIP-1001',
      palletCount: 4,
      status: 'PROPOSED',
      sourceAllocationId: 'booking-allocation-1',
    },
  ],
}

describe('rescue.service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('generates a plan on the v1 disruption rescue-plans endpoint', async () => {
    vi.mocked(http.post).mockResolvedValue(generation)
    await expect(generatePlan('emergency-1')).resolves.toEqual(generation)
    expect(http.post).toHaveBeenCalledWith('/v1/disruptions/emergency-1/rescue-plans/generate', {
      strategy: 'BALANCED',
    })
  })

  it('lists and gets rescue plans via v1 endpoints', async () => {
    vi.mocked(http.get).mockResolvedValueOnce([detail]).mockResolvedValueOnce(detail)

    await expect(listPlans('emergency-1')).resolves.toEqual([detail])
    expect(http.get).toHaveBeenCalledWith('/v1/disruptions/emergency-1/rescue-plans')

    await expect(getPlan('plan-1')).resolves.toEqual(detail)
    expect(http.get).toHaveBeenCalledWith('/v1/rescue-plans/plan-1')
  })

  it('approves a rescue plan into APPROVED with reserved allocations', async () => {
    const approveResult: ApprovePlanResult = {
      rescuePlanId: 'plan-1',
      disruptionId: 'emergency-1',
      revision: 2,
      status: 'APPROVED',
      approvedBy: 'dispatcher-1',
      allocations: [
        { truckId: 'truck-3', truckNumber: 'TRUCK-003', shipmentId: 'shipment-1', palletCount: 4, status: 'RESERVED' },
      ],
    }
    vi.mocked(http.post).mockResolvedValueOnce(approveResult)
    await expect(approvePlan('plan-1', { expectedRevision: 1, dispatcher: 'dispatcher-1' })).resolves.toEqual(
      approveResult,
    )
    expect(http.post).toHaveBeenCalledWith('/v1/rescue-plans/plan-1/approve', {
      expectedRevision: 1,
      dispatcher: 'dispatcher-1',
    })
  })

  it('executes an approved rescue plan into DISPATCHED', async () => {
    const executeResult: ExecutePlanResult = {
      rescuePlanId: 'plan-1',
      disruptionId: 'emergency-1',
      revision: 3,
      status: 'DISPATCHED',
      approvedBy: 'dispatcher-1',
      allocations: [
        {
          truckId: 'truck-3',
          truckNumber: 'TRUCK-003',
          shipmentId: 'shipment-1',
          palletCount: 4,
          status: 'DISPATCHED',
        },
      ],
    }
    vi.mocked(http.post).mockResolvedValueOnce(executeResult)
    await expect(executePlan('plan-1', { expectedRevision: 2, dispatcher: 'dispatcher-1' })).resolves.toEqual(
      executeResult,
    )
    expect(http.post).toHaveBeenCalledWith('/v1/rescue-plans/plan-1/execute', {
      expectedRevision: 2,
      dispatcher: 'dispatcher-1',
    })
  })

  it('rejects a rescue plan with expectedRevision', async () => {
    vi.mocked(http.post).mockResolvedValueOnce({
      rescuePlanId: 'plan-1',
      disruptionId: 'emergency-1',
      revision: 2,
      status: 'REJECTED',
      dispatcher: 'dispatcher-2',
      reason: 'Alternative transport arranged.',
      rejectedAt: '2026-12-17T10:05:00.000Z',
    })
    await expect(
      rejectPlan('plan-1', {
        expectedRevision: 1,
        dispatcher: 'dispatcher-2',
        reason: 'Alternative transport arranged.',
      }),
    ).resolves.toMatchObject({ status: 'REJECTED', revision: 2 })
    expect(http.post).toHaveBeenCalledWith('/v1/rescue-plans/plan-1/reject', {
      expectedRevision: 1,
      dispatcher: 'dispatcher-2',
      reason: 'Alternative transport arranged.',
    })
  })

  it('deletes a rescue plan through the documented endpoint', async () => {
    vi.mocked(http.delete).mockResolvedValue({ id: 'plan-1' })
    await expect(deletePlan('plan-1')).resolves.toEqual({ id: 'plan-1' })
    expect(http.delete).toHaveBeenCalledWith('/v1/rescue-plans/plan-1')
  })

  it('propagates a typed approval conflict', async () => {
    vi.mocked(http.post).mockRejectedValue(
      new ApiError(409, 'RESCUE_PLAN_ALREADY_PROCESSED', 'The rescue plan is no longer pending at this revision.'),
    )
    await expect(approvePlan('plan-1', { expectedRevision: 1, dispatcher: 'dispatcher-1' })).rejects.toMatchObject({
      status: 409,
      code: 'RESCUE_PLAN_ALREADY_PROCESSED',
    })
  })

  it('propagates capacity and eligibility conflicts on execute', async () => {
    vi.mocked(http.post).mockRejectedValueOnce(
      new ApiError(409, 'RESCUE_CAPACITY_CHANGED', 'A rescue candidate is no longer available.'),
    )
    await expect(executePlan('plan-1', { expectedRevision: 2, dispatcher: 'dispatcher-1' })).rejects.toMatchObject({
      status: 409,
      code: 'RESCUE_CAPACITY_CHANGED',
    })

    vi.mocked(http.post).mockRejectedValueOnce(
      new ApiError(422, 'TRUCK_NOT_ELIGIBLE', 'Incomplete rescue plans cannot be approved as complete.'),
    )
    await expect(approvePlan('plan-1', { expectedRevision: 1, dispatcher: 'dispatcher-1' })).rejects.toMatchObject({
      status: 422,
      code: 'TRUCK_NOT_ELIGIBLE',
    })
  })
})
