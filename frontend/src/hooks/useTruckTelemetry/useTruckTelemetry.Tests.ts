import { act, screen, waitFor } from '@testing-library/react'
import { QueryClient } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { submitTelemetry, type TelemetryResult } from '@/services/trucks'
import { renderHookWithProviders } from '@/test/render'
import { useTruckTelemetry } from './useTruckTelemetry'

vi.mock('@/services/trucks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/trucks')>()
  return { ...actual, submitTelemetry: vi.fn() }
})

const mockedSubmitTelemetry = vi.mocked(submitTelemetry)

const nonBreachResult: TelemetryResult = {
  telemetryId: 'telemetry-1',
  truckId: 'truck-1',
  observedTemp: -20,
  recordedAt: '2026-12-17T10:05:00.000Z',
  breach: false,
  severity: null,
  truckStatus: 'AVAILABLE',
  disruption: null,
  affectedShipments: [],
}

const breachResult: TelemetryResult = {
  telemetryId: 'telemetry-2',
  truckId: 'truck-1',
  observedTemp: -5,
  recordedAt: '2026-12-17T10:06:00.000Z',
  breach: true,
  severity: 'HIGH',
  truckStatus: 'MAINTENANCE',
  disruption: {
    id: 'emergency-1',
    truckId: 'truck-1',
    truckNumber: 'TRUCK-001',
    type: 'TEMPERATURE_BREACH',
    severity: 'HIGH',
    status: 'DETECTED',
    description: 'Telemetry reading -5°C breached the required temperature range.',
    observedTemp: -5,
    createdAt: '2026-12-17T10:06:00.000Z',
    updatedAt: '2026-12-17T10:06:00.000Z',
    affectedShipments: [],
  },
  affectedShipments: [],
}

describe('useTruckTelemetry', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedSubmitTelemetry.mockResolvedValue(nonBreachResult)
  })

  it('submits telemetry with the idempotency key and stores a non-breach result', async () => {
    const invalidateSpy = vi.spyOn(QueryClient.prototype, 'invalidateQueries')
    const { result } = renderHookWithProviders(() => useTruckTelemetry('truck-1'))

    act(() => result.current.recordTelemetry({ observedTemp: -20, source: 'sensor-1' }, 'telemetry-key-1'))

    await waitFor(() => expect(result.current.result?.telemetryId).toBe('telemetry-1'))
    expect(mockedSubmitTelemetry).toHaveBeenCalledWith(
      'truck-1',
      { observedTemp: -20, source: 'sensor-1' },
      'telemetry-key-1',
    )
    expect(result.current.error).toBeNull()
    expect(await screen.findByText('Telemetry recorded')).toBeInTheDocument()
    const invalidatedKeys = invalidateSpy.mock.calls.map((call) => call[0]?.queryKey)
    expect(invalidatedKeys).toEqual(
      expect.arrayContaining([['truck', 'truck-1'], ['trucks'], ['emergencies'], ['dashboard'], ['audit-logs']]),
    )
    invalidateSpy.mockRestore()
  })

  it('surfaces a breach result with a warning toast', async () => {
    mockedSubmitTelemetry.mockResolvedValueOnce(breachResult)
    const { result } = renderHookWithProviders(() => useTruckTelemetry('truck-1'))

    act(() => result.current.recordTelemetry({ observedTemp: -5 }, 'telemetry-key-2'))

    await waitFor(() => expect(result.current.result?.breach).toBe(true))
    expect(result.current.result?.severity).toBe('HIGH')
    expect(result.current.result?.disruption?.id).toBe('emergency-1')
    expect(await screen.findByText('Temperature breach recorded')).toBeInTheDocument()
  })

  it('exposes a plain-language error and clears the result on failure', async () => {
    mockedSubmitTelemetry.mockRejectedValueOnce(
      new Error('This Idempotency-Key was already used with a different payload.'),
    )
    const { result } = renderHookWithProviders(() => useTruckTelemetry('truck-1'))

    act(() => result.current.recordTelemetry({ observedTemp: -20 }, 'telemetry-key-3'))

    await waitFor(() =>
      expect(result.current.error).toBe('This Idempotency-Key was already used with a different payload.'),
    )
    expect(result.current.result).toBeNull()
    expect(mockedSubmitTelemetry).toHaveBeenCalledWith('truck-1', { observedTemp: -20 }, 'telemetry-key-3')
  })

  it('tracks the submitting state while the request is pending', async () => {
    let resolveTelemetry: (value: TelemetryResult) => void = () => undefined
    mockedSubmitTelemetry.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveTelemetry = resolve
      }),
    )
    const { result } = renderHookWithProviders(() => useTruckTelemetry('truck-1'))

    act(() => result.current.recordTelemetry({ observedTemp: -20 }, 'telemetry-key-4'))
    await waitFor(() => expect(result.current.isSubmitting).toBe(true))

    act(() => {
      resolveTelemetry(nonBreachResult)
    })
    await waitFor(() => expect(result.current.isSubmitting).toBe(false))
    expect(result.current.result?.telemetryId).toBe('telemetry-1')
  })
})
