import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { approvePlan, getPlan, rejectPlan, type RescuePlanDetail as RescuePlanDetailData } from '@/services/rescue'
import { RescuePlanDetail } from './RescuePlanDetail.Layout'

vi.mock('@/services/rescue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/rescue')>()
  return { ...actual, getPlan: vi.fn(), approvePlan: vi.fn(), rejectPlan: vi.fn() }
})

const mockedGetPlan = vi.mocked(getPlan)
const mockedApprovePlan = vi.mocked(approvePlan)
const mockedRejectPlan = vi.mocked(rejectPlan)

const samplePlan: RescuePlanDetailData = {
  rescuePlanId: 'plan-1',
  emergencyId: 'emergency-1',
  version: 1,
  status: 'PENDING_APPROVAL',
  plannerVersion: 'heuristic-v1',
  createdAt: '2026-12-17T08:45:00.000Z',
  updatedAt: '2026-12-17T08:45:00.000Z',
  approvedBy: null,
  decisionReason: null,
  complete: true,
  totalAffectedPallets: 8,
  coveredPallets: 8,
  candidates: [
    {
      truckId: 'truck-3',
      truckNumber: 'TRUCK-003',
      eligible: true,
      proposedPallets: 8,
      score: 94.5,
      scoreBreakdown: { distance: 95, eta: 90, capacityFit: 100, routeCompatibility: 100 },
      reasons: ['Temperature range is compatible with the affected cargo.'],
    },
  ],
  rejectedCandidates: [
    {
      truckId: 'truck-5',
      truckNumber: 'TRUCK-005',
      reasons: ['Truck status is MAINTENANCE; only AVAILABLE trucks are eligible.'],
    },
  ],
  limitations: ['ETA scoring uses deterministic straight-line distance at 60 km/h.'],
  affectedShipments: [
    {
      shipmentId: 'shipment-1',
      shipmentReference: 'SHIP-1001',
      affectedPallets: 8,
      requiredMinTemp: -22,
      requiredMaxTemp: -18,
    },
  ],
  allocations: [
    {
      id: 'alloc-1',
      truckId: 'truck-3',
      truckNumber: 'TRUCK-003',
      shipmentId: 'shipment-1',
      shipmentReference: 'SHIP-1001',
      palletCount: 8,
      status: 'PROPOSED',
      sourceAllocationId: 'source-1',
    },
  ],
}

describe('Rescue plan detail page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedGetPlan.mockResolvedValue(samplePlan)
    mockedApprovePlan.mockResolvedValue({
      rescuePlanId: 'plan-1',
      status: 'DISPATCHED',
      approvedBy: 'Operations Team',
      allocations: [{ truckId: 'truck-3', truckNumber: 'TRUCK-003', shipmentId: 'shipment-1', palletCount: 8 }],
    })
    mockedRejectPlan.mockResolvedValue({
      rescuePlanId: 'plan-1',
      status: 'REJECTED',
      dispatcher: 'Operations Team',
      reason: 'Not safe',
      rejectedAt: '2026-12-17T10:00:00.000Z',
    })
  })

  it('renders candidates, rejected candidates and allocations', async () => {
    renderWithProviders(<RescuePlanDetail rescuePlanId="plan-1" />)
    expect(await screen.findByRole('heading', { name: /Rescue Plan/ })).toBeInTheDocument()
    expect(screen.getByText('Recommended')).toBeInTheDocument()
    expect(screen.getAllByText('TRUCK-003').length).toBeGreaterThan(0)
    expect(screen.getByText('Blocked')).toBeInTheDocument()
    expect(screen.getByText('TRUCK-005')).toBeInTheDocument()
    expect(screen.getAllByText('SHIP-1001').length).toBeGreaterThan(0)
  })

  it('approves a pending plan with a confirmation step', async () => {
    renderWithProviders(<RescuePlanDetail rescuePlanId="plan-1" />)
    await screen.findByRole('heading', { name: /Rescue Plan/ })
    await userEvent.click(screen.getByRole('button', { name: 'Approve Plan' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirm approve' }))

    expect(mockedApprovePlan).toHaveBeenCalledWith('plan-1', {
      expectedVersion: 1,
      dispatcher: 'Operations Team',
    })
    expect(await screen.findByText('Rescue plan approved and dispatched.')).toBeInTheDocument()
  })

  it('requires a rejection reason', async () => {
    renderWithProviders(<RescuePlanDetail rescuePlanId="plan-1" />)
    await screen.findByRole('heading', { name: /Rescue Plan/ })
    await userEvent.click(screen.getByRole('button', { name: 'Reject Plan' }))
    expect(screen.getByText('A rejection reason is required.')).toBeInTheDocument()
    expect(mockedRejectPlan).not.toHaveBeenCalled()
  })
})
