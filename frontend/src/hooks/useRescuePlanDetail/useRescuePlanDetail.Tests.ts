import { act, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/services/http'
import { approvePlan, executePlan, getPlan, rejectPlan, type RescuePlanDetail } from '@/services/rescue'
import { renderHookWithProviders } from '@/test/render'
import { useRescuePlanDetail } from './useRescuePlanDetail'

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

const samplePlan: RescuePlanDetail = {
  rescuePlanId: 'plan-1',
  disruptionId: 'emergency-1',
  revision: 2,
  status: 'PENDING_APPROVAL',
  plannerVersion: 'heuristic-v1',
  createdAt: '2026-12-17T08:45:00.000Z',
  updatedAt: '2026-12-17T08:45:00.000Z',
  approvedBy: null,
  decisionReason: null,
  complete: true,
  totalAffectedPallets: 8,
  coveredPallets: 8,
  candidates: [],
  rejectedCandidates: [],
  limitations: [],
  affectedShipments: [],
  assistant: null,
  allocations: [],
}

describe('useRescuePlanDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchParamsMock.current = new URLSearchParams()
    mockedGetPlan.mockResolvedValue(samplePlan)
    mockedApprovePlan.mockResolvedValue({
      rescuePlanId: 'plan-1',
      disruptionId: 'emergency-1',
      revision: 3,
      status: 'APPROVED',
      approvedBy: 'Operations Team',
      allocations: [],
    })
    mockedExecutePlan.mockResolvedValue({
      rescuePlanId: 'plan-1',
      disruptionId: 'emergency-1',
      revision: 4,
      status: 'DISPATCHED',
      approvedBy: 'Operations Team',
      allocations: [],
    })
    mockedRejectPlan.mockResolvedValue({
      rescuePlanId: 'plan-1',
      disruptionId: 'emergency-1',
      revision: 3,
      status: 'REJECTED',
      dispatcher: 'Operations Team',
      reason: 'Not safe',
      rejectedAt: '2026-12-17T10:00:00.000Z',
    })
  })

  it('approves a pending plan with the current revision', async () => {
    const { result } = renderHookWithProviders(() => useRescuePlanDetail('plan-1'))
    await waitFor(() => expect(result.current.plan?.revision).toBe(2))

    act(() => result.current.startApproveConfirm())
    expect(result.current.isConfirmingApprove).toBe(true)

    act(() => result.current.approve())
    await waitFor(() =>
      expect(mockedApprovePlan).toHaveBeenCalledWith('plan-1', {
        expectedRevision: 2,
        dispatcher: 'Operations Team',
      }),
    )
    await waitFor(() => expect(screen.getByText('Rescue plan approved.')).toBeInTheDocument())
    expect(result.current.isConfirmingApprove).toBe(false)
    expect(mockedExecutePlan).not.toHaveBeenCalled()
  })

  it('executes an approved plan with the current revision', async () => {
    mockedGetPlan.mockResolvedValue({
      ...samplePlan,
      status: 'APPROVED',
      revision: 3,
      approvedBy: 'Operations Team',
    })
    const { result } = renderHookWithProviders(() => useRescuePlanDetail('plan-1'))
    await waitFor(() => expect(result.current.plan?.status).toBe('APPROVED'))

    act(() => result.current.startExecuteConfirm())
    expect(result.current.isConfirmingExecute).toBe(true)

    act(() => result.current.execute())
    await waitFor(() =>
      expect(mockedExecutePlan).toHaveBeenCalledWith('plan-1', {
        expectedRevision: 3,
        dispatcher: 'Operations Team',
      }),
    )
    await waitFor(() => expect(screen.getByText('Rescue plan executed and dispatched.')).toBeInTheDocument())
    expect(result.current.isConfirmingExecute).toBe(false)
    expect(mockedApprovePlan).not.toHaveBeenCalled()
  })

  it('requires a rejection reason before rejecting', async () => {
    const { result } = renderHookWithProviders(() => useRescuePlanDetail('plan-1'))
    await waitFor(() => expect(result.current.plan).toBeDefined())

    act(() => result.current.startRejectConfirm())
    expect(result.current.isConfirmingReject).toBe(true)

    act(() => result.current.reject())
    expect(result.current.decisionError).toBe('A rejection reason is required.')
    expect(mockedRejectPlan).not.toHaveBeenCalled()

    act(() => result.current.setRejectReason('Not safe'))
    act(() => result.current.reject())
    await waitFor(() =>
      expect(mockedRejectPlan).toHaveBeenCalledWith('plan-1', {
        expectedRevision: 2,
        dispatcher: 'Operations Team',
        reason: 'Not safe',
      }),
    )
    await waitFor(() => expect(result.current.isConfirmingReject).toBe(false))
    await waitFor(() => expect(screen.getByText('Rescue plan rejected.')).toBeInTheDocument())
  })

  it('keeps approve, execute and reject confirmations mutually exclusive', async () => {
    const { result } = renderHookWithProviders(() => useRescuePlanDetail('plan-1'))
    await waitFor(() => expect(result.current.plan).toBeDefined())

    act(() => result.current.startApproveConfirm())
    expect(result.current.isConfirmingApprove).toBe(true)
    act(() => result.current.startExecuteConfirm())
    expect(result.current.isConfirmingApprove).toBe(false)
    expect(result.current.isConfirmingExecute).toBe(true)
    act(() => result.current.startRejectConfirm())
    expect(result.current.isConfirmingExecute).toBe(false)
    expect(result.current.isConfirmingReject).toBe(true)
    act(() => result.current.cancelRejectConfirm())
    expect(result.current.isConfirmingReject).toBe(false)
  })

  it('shows a plain-language conflict message and refetches the plan', async () => {
    mockedApprovePlan.mockRejectedValueOnce(
      new ApiError(409, 'RESCUE_PLAN_ALREADY_PROCESSED', 'The rescue plan is no longer pending at this revision.'),
    )
    const { result } = renderHookWithProviders(() => useRescuePlanDetail('plan-1'))
    await waitFor(() => expect(result.current.plan).toBeDefined())
    const callsAfterLoad = mockedGetPlan.mock.calls.length

    act(() => result.current.startApproveConfirm())
    act(() => result.current.approve())

    await waitFor(() =>
      expect(result.current.decisionError).toBe('The rescue plan is no longer pending at this revision.'),
    )
    await waitFor(() => expect(mockedGetPlan.mock.calls.length).toBeGreaterThan(callsAfterLoad))
  })

  it('marks the plan as highlighted only when the highlight query matches its id', async () => {
    searchParamsMock.current = new URLSearchParams('highlight=plan-1')
    const matching = renderHookWithProviders(() => useRescuePlanDetail('plan-1'))
    await waitFor(() => expect(matching.result.current.plan).toBeDefined())
    expect(matching.result.current.isHighlighted).toBe(true)

    searchParamsMock.current = new URLSearchParams('highlight=other-plan')
    const other = renderHookWithProviders(() => useRescuePlanDetail('plan-1'))
    await waitFor(() => expect(other.result.current.plan).toBeDefined())
    expect(other.result.current.isHighlighted).toBe(false)
  })
})
