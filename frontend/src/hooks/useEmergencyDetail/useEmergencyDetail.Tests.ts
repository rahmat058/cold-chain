import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getEmergency, type EmergencyDetail } from '@/services/emergencies'
import { generatePlan } from '@/services/rescue'
import { renderHookWithProviders } from '@/test/render'
import { useEmergencyDetail } from './useEmergencyDetail'

const searchParamsMock = vi.hoisted(() => ({ current: new URLSearchParams() }))

vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParamsMock.current,
}))

vi.mock('@/services/emergencies', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/emergencies')>()
  return { ...actual, getEmergency: vi.fn() }
})

vi.mock('@/services/rescue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/rescue')>()
  return { ...actual, generatePlan: vi.fn() }
})

const mockedGetEmergency = vi.mocked(getEmergency)
const mockedGeneratePlan = vi.mocked(generatePlan)

const sampleDetail: EmergencyDetail = {
  id: 'emergency-1',
  truckId: 'truck-1',
  truckNumber: 'TRUCK-001',
  type: 'COOLING_FAILURE',
  severity: 'CRITICAL',
  status: 'PENDING_APPROVAL',
  description: 'Compressor failed',
  observedTemp: -8.5,
  createdAt: '2026-12-17T08:40:00.000Z',
  updatedAt: '2026-12-17T08:40:00.000Z',
  affectedShipments: [],
  rescuePlans: [],
}

describe('useEmergencyDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchParamsMock.current = new URLSearchParams()
    mockedGetEmergency.mockResolvedValue(sampleDetail)
    mockedGeneratePlan.mockResolvedValue({
      rescuePlanId: 'plan-2',
      disruptionId: 'emergency-1',
      revision: 1,
      status: 'PENDING_APPROVAL',
      plannerVersion: 'heuristic-v1',
      createdAt: '2026-12-17T09:00:00.000Z',
      complete: true,
      candidates: [],
      rejectedCandidates: [],
      limitations: [],
      assistant: null,
    })
  })

  it('loads the emergency detail and generates a rescue plan', async () => {
    const { result } = renderHookWithProviders(() => useEmergencyDetail('emergency-1'))

    await waitFor(() => expect(result.current.data?.truckNumber).toBe('TRUCK-001'))

    act(() => result.current.generateRescuePlan())
    await waitFor(() => expect(mockedGeneratePlan).toHaveBeenCalledWith('emergency-1'))
    await waitFor(() => expect(result.current.generatedPlanId).toBe('plan-2'))
    expect(result.current.generateError).toBeNull()
  })

  it('exposes a plain-language generate error', async () => {
    mockedGeneratePlan.mockRejectedValueOnce(new Error('No eligible rescue trucks.'))
    const { result } = renderHookWithProviders(() => useEmergencyDetail('emergency-1'))
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.generateRescuePlan())
    await waitFor(() => expect(result.current.generateError).toBe('No eligible rescue trucks.'))
    expect(result.current.generatedPlanId).toBeNull()
  })

  it('refetches the emergency after a failed generate', async () => {
    mockedGeneratePlan.mockRejectedValueOnce(new Error('Emergency is not in a plannable state.'))
    const { result } = renderHookWithProviders(() => useEmergencyDetail('emergency-1'))
    await waitFor(() => expect(result.current.data).toBeDefined())
    const callsAfterLoad = mockedGetEmergency.mock.calls.length

    act(() => result.current.generateRescuePlan())

    await waitFor(() => expect(result.current.generateError).toBe('Emergency is not in a plannable state.'))
    await waitFor(() => expect(mockedGetEmergency.mock.calls.length).toBeGreaterThan(callsAfterLoad))
  })

  it('marks the emergency as highlighted only when the highlight query matches its id', async () => {
    searchParamsMock.current = new URLSearchParams('highlight=emergency-1')
    const matching = renderHookWithProviders(() => useEmergencyDetail('emergency-1'))
    await waitFor(() => expect(matching.result.current.data).toBeDefined())
    expect(matching.result.current.isHighlighted).toBe(true)

    searchParamsMock.current = new URLSearchParams('highlight=other-emergency')
    const other = renderHookWithProviders(() => useEmergencyDetail('emergency-1'))
    await waitFor(() => expect(other.result.current.data).toBeDefined())
    expect(other.result.current.isHighlighted).toBe(false)
  })
})
