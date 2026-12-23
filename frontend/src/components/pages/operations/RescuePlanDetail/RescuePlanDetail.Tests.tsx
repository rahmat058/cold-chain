import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/services/http'
import {
  approvePlan,
  executePlan,
  getPlan,
  rejectPlan,
  type ExecutePlanResult,
  type RescuePlanDetail as RescuePlanDetailData,
} from '@/services/rescue'
import { renderWithProviders } from '@/test/render'
import { RescuePlanDetail } from './RescuePlanDetail.Layout'

const searchParamsMock = vi.hoisted(() => ({ current: new URLSearchParams() }))

vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParamsMock.current,
}))

vi.mock('@/services/rescue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/rescue')>()
  return { ...actual, getPlan: vi.fn(), approvePlan: vi.fn(), executePlan: vi.fn(), rejectPlan: vi.fn() }
})

const mockedGetPlan = vi.mocked(getPlan)
const mockedApprovePlan = vi.mocked(approvePlan)
const mockedExecutePlan = vi.mocked(executePlan)
const mockedRejectPlan = vi.mocked(rejectPlan)

const samplePlan: RescuePlanDetailData = {
  rescuePlanId: 'plan-1',
  disruptionId: 'emergency-1',
  revision: 1,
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
  assistant: {
    provider: 'local-heuristic',
    version: 'local-triage-v1',
    summary:
      'All 8 pallets can be covered by 1 eligible truck; top candidate TRUCK-003 proposes 8 pallets at score 94.5.',
    recommendation: 'READY_FOR_REVIEW',
    riskFlags: ['Emergency severity is CRITICAL; prioritize dispatcher review.'],
    candidateNotes: [{ truckId: 'truck-3', truckNumber: 'TRUCK-003', note: '8 pallets proposed at score 94.5.' }],
  },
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

const incompletePlan: RescuePlanDetailData = {
  ...samplePlan,
  complete: false,
  totalAffectedPallets: 4,
  coveredPallets: 0,
  candidates: [],
  limitations: [
    'ETA scoring uses deterministic straight-line distance at 60 km/h.',
    'Incomplete rescue: only 0 of 4 affected pallets can be covered.',
  ],
  assistant: {
    provider: 'local-heuristic',
    version: 'local-triage-v1',
    summary: 'Only 0 of 4 affected pallets can be covered; approval is blocked until a complete plan is available.',
    recommendation: 'INCOMPLETE_RESCUE',
    riskFlags: ['Incomplete coverage: only 0 of 4 affected pallets can be covered.'],
    candidateNotes: [],
  },
  allocations: [],
}

const executeResult: ExecutePlanResult = {
  rescuePlanId: 'plan-1',
  disruptionId: 'emergency-1',
  revision: 3,
  status: 'DISPATCHED',
  approvedBy: 'Operations Team',
  allocations: [
    { truckId: 'truck-3', truckNumber: 'TRUCK-003', shipmentId: 'shipment-1', palletCount: 8, status: 'DISPATCHED' },
  ],
}

describe('Rescue plan detail page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchParamsMock.current = new URLSearchParams()
    mockedGetPlan.mockResolvedValue(samplePlan)
    mockedApprovePlan.mockResolvedValue({
      rescuePlanId: 'plan-1',
      disruptionId: 'emergency-1',
      revision: 2,
      status: 'APPROVED',
      approvedBy: 'Operations Team',
      allocations: [
        {
          truckId: 'truck-3',
          truckNumber: 'TRUCK-003',
          shipmentId: 'shipment-1',
          palletCount: 8,
          status: 'RESERVED',
        },
      ],
    })
    mockedExecutePlan.mockResolvedValue(executeResult)
    mockedRejectPlan.mockResolvedValue({
      rescuePlanId: 'plan-1',
      disruptionId: 'emergency-1',
      revision: 2,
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
    expect(screen.getAllByText('SHIP-1001').length).toBeGreaterThan(0)
    expect(screen.getByText('Revision 1')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'AI-assisted triage' })).toBeInTheDocument()
    expect(screen.getByText('local-heuristic · local-triage-v1')).toBeInTheDocument()
    expect(screen.getByText('Ready for review')).toBeInTheDocument()
    expect(screen.getByText(/Deterministic eligibility, temperature and capacity checks/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('heading', { name: 'Rejected candidates' }))
    expect(screen.getByText('Blocked')).toBeInTheDocument()
    expect(screen.getByText('TRUCK-005')).toBeInTheDocument()
  })

  it('approves a pending plan with a confirmation step and the current revision', async () => {
    renderWithProviders(<RescuePlanDetail rescuePlanId="plan-1" />)
    await screen.findByRole('heading', { name: /Rescue Plan/ })
    await userEvent.click(screen.getByRole('button', { name: 'Approve Plan' }))
    expect(screen.getByRole('group', { name: 'Confirm approval' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Confirm approve' }))

    expect(mockedApprovePlan).toHaveBeenCalledWith('plan-1', {
      expectedRevision: 1,
      dispatcher: 'Operations Team',
    })
    expect(await screen.findByText('Rescue plan approved.')).toBeInTheDocument()
    expect(screen.queryByText('Rescue plan approved and dispatched.')).not.toBeInTheDocument()
    expect(mockedExecutePlan).not.toHaveBeenCalled()
  })

  it('executes an approved plan and only toasts after the backend confirms', async () => {
    mockedGetPlan.mockResolvedValueOnce({
      ...samplePlan,
      status: 'APPROVED',
      revision: 2,
      approvedBy: 'Operations Team',
    })
    let resolveExecute: (result: ExecutePlanResult) => void = () => undefined
    mockedExecutePlan.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveExecute = resolve
      }),
    )
    renderWithProviders(<RescuePlanDetail rescuePlanId="plan-1" />)
    await screen.findByRole('heading', { name: /Rescue Plan/ })

    expect(screen.queryByRole('button', { name: 'Approve Plan' })).not.toBeInTheDocument()
    expect(screen.getByText('Rescue approved')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Execute rescue' }))
    expect(screen.getByRole('group', { name: 'Confirm execution' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Confirm execute' }))

    expect(mockedExecutePlan).toHaveBeenCalledWith('plan-1', {
      expectedRevision: 2,
      dispatcher: 'Operations Team',
    })
    expect(screen.getByRole('button', { name: 'Executing…' })).toBeDisabled()
    expect(screen.queryByText('Rescue plan executed and dispatched.')).not.toBeInTheDocument()

    resolveExecute(executeResult)
    expect(await screen.findByText('Rescue plan executed and dispatched.')).toBeInTheDocument()
  })

  it('requires a rejection reason after opening the reject confirmation', async () => {
    renderWithProviders(<RescuePlanDetail rescuePlanId="plan-1" />)
    await screen.findByRole('heading', { name: /Rescue Plan/ })
    await userEvent.click(screen.getByRole('button', { name: 'Reject Plan' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirm reject' }))
    expect(screen.getByText('A rejection reason is required.')).toBeInTheDocument()
    expect(mockedRejectPlan).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText('Rejection reason'), 'Not safe')
    await userEvent.click(screen.getByRole('button', { name: 'Confirm reject' }))
    await waitFor(() =>
      expect(mockedRejectPlan).toHaveBeenCalledWith('plan-1', {
        expectedRevision: 1,
        dispatcher: 'Operations Team',
        reason: 'Not safe',
      }),
    )
    expect(await screen.findByText('Rescue plan rejected.')).toBeInTheDocument()
  })

  it('shows a plain-language conflict message and refetches the plan', async () => {
    mockedApprovePlan.mockRejectedValueOnce(
      new ApiError(409, 'RESCUE_PLAN_ALREADY_PROCESSED', 'The rescue plan is no longer pending at this revision.'),
    )
    renderWithProviders(<RescuePlanDetail rescuePlanId="plan-1" />)
    await screen.findByRole('heading', { name: /Rescue Plan/ })
    const callsAfterLoad = mockedGetPlan.mock.calls.length

    await userEvent.click(screen.getByRole('button', { name: 'Approve Plan' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirm approve' }))

    expect(await screen.findByText('The rescue plan is no longer pending at this revision.')).toBeInTheDocument()
    await waitFor(() => expect(mockedGetPlan.mock.calls.length).toBeGreaterThan(callsAfterLoad))
    expect(screen.getByRole('alert')).toHaveTextContent('The rescue plan is no longer pending at this revision.')
  })

  it('blocks approval for an incomplete plan and explains why', async () => {
    mockedGetPlan.mockResolvedValueOnce(incompletePlan)
    renderWithProviders(<RescuePlanDetail rescuePlanId="plan-1" />)
    await screen.findByRole('heading', { name: /Rescue Plan/ })

    expect(screen.getByText('This rescue plan is incomplete and cannot be approved')).toBeInTheDocument()
    const triage = screen.getByRole('region', { name: 'AI-assisted triage' })
    expect(within(triage).getByText('Incomplete rescue')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Approve Plan' })).toBeDisabled()
    expect(screen.getByText('Approval is blocked until every affected pallet is covered.')).toBeInTheDocument()
    expect(screen.getByText('No eligible rescue trucks were found')).toBeInTheDocument()
    expect(screen.getByText('TRUCK-005')).toBeInTheDocument()
    expect(
      screen.queryByText('Incomplete rescue: only 0 of 4 affected pallets can be covered.'),
    ).not.toBeInTheDocument()
    expect(screen.getByText('Planner notes')).toBeInTheDocument()
  })

  it('highlights and scrolls the header when the highlight query matches the plan id', async () => {
    searchParamsMock.current = new URLSearchParams('highlight=plan-1')
    const scrollSpy = vi.spyOn(Element.prototype, 'scrollIntoView')
    renderWithProviders(<RescuePlanDetail rescuePlanId="plan-1" />)
    const heading = await screen.findByRole('heading', { name: /Rescue Plan/ })
    const header = heading.closest('header')
    expect(header).toHaveAttribute('data-highlighted', 'true')
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' })
    scrollSpy.mockRestore()
  })
})
