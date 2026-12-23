import { act, screen, waitFor } from '@testing-library/react'
import { QueryClient } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { runFlashSurge, runRetryStorm, type FlashSurgeResult, type RetryStormResult } from '@/services/simulations'
import { renderHookWithProviders } from '@/test/render'
import { useSimulations } from './useSimulations'

vi.mock('@/services/simulations', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/simulations')>()
  return { ...actual, runFlashSurge: vi.fn(), runRetryStorm: vi.fn() }
})

const mockedRunFlashSurge = vi.mocked(runFlashSurge)
const mockedRunRetryStorm = vi.mocked(runRetryStorm)

const flashSurgeResult: FlashSurgeResult = {
  simulationId: 'simulation-1',
  scenario: 'flash-surge',
  attempts: 8,
  succeeded: 2,
  conflicted: 6,
  failed: 0,
  capacity: 2,
  palletCount: 1,
  allocatedPallets: 2,
  oversold: false,
  durationMs: 42,
}

const retryStormResult: RetryStormResult = {
  simulationId: 'simulation-2',
  scenario: 'retry-storm',
  attempts: 10,
  created: 1,
  replayed: 9,
  conflicted: 0,
  failed: 0,
  distinctBookingIds: 1,
  allocatedPallets: 1,
  idempotencyHeld: true,
  durationMs: 55,
}

describe('useSimulations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedRunFlashSurge.mockResolvedValue(flashSurgeResult)
    mockedRunRetryStorm.mockResolvedValue(retryStormResult)
  })

  it('runs a flash surge simulation and invalidates affected queries', async () => {
    const invalidateSpy = vi.spyOn(QueryClient.prototype, 'invalidateQueries')
    const { result } = renderHookWithProviders(() => useSimulations())

    act(() => result.current.runFlashSurge({ attempts: 8, palletCount: 1, capacity: 2 }))

    await waitFor(() => expect(result.current.flashSurgeResult?.simulationId).toBe('simulation-1'))
    expect(mockedRunFlashSurge).toHaveBeenCalledWith({ attempts: 8, palletCount: 1, capacity: 2 })
    expect(result.current.flashSurgeError).toBeNull()
    expect(await screen.findByText('Flash surge completed')).toBeInTheDocument()
    const invalidatedKeys = invalidateSpy.mock.calls.map((call) => call[0]?.queryKey)
    expect(invalidatedKeys).toEqual(expect.arrayContaining([['trucks'], ['bookings'], ['audit-logs'], ['dashboard']]))
    invalidateSpy.mockRestore()
  })

  it('runs a retry storm simulation and normalizes a short idempotency-held message', async () => {
    const { result } = renderHookWithProviders(() => useSimulations())

    act(() => result.current.runRetryStorm({ attempts: 10, palletCount: 1 }))

    await waitFor(() => expect(result.current.retryStormResult?.idempotencyHeld).toBe(true))
    expect(mockedRunRetryStorm).toHaveBeenCalledWith({ attempts: 10, palletCount: 1 })
    expect(await screen.findByText('Retry storm completed')).toBeInTheDocument()
  })

  it('exposes a plain-language error and clears the result on failure', async () => {
    mockedRunFlashSurge.mockRejectedValueOnce(new Error('capacity must be smaller than attempts * palletCount'))
    const { result } = renderHookWithProviders(() => useSimulations())

    act(() => result.current.runFlashSurge({ attempts: 2, palletCount: 1, capacity: 2 }))

    await waitFor(() =>
      expect(result.current.flashSurgeError).toBe('capacity must be smaller than attempts * palletCount'),
    )
    expect(result.current.flashSurgeResult).toBeNull()
  })

  it('tracks the pending state for each simulation independently', async () => {
    let resolveFlash: (result: FlashSurgeResult) => void = () => undefined
    mockedRunFlashSurge.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFlash = resolve
      }),
    )
    const { result } = renderHookWithProviders(() => useSimulations())

    act(() => result.current.runFlashSurge({ attempts: 8, palletCount: 1 }))
    await waitFor(() => expect(result.current.isRunningFlashSurge).toBe(true))
    expect(result.current.isRunningRetryStorm).toBe(false)

    act(() => {
      resolveFlash(flashSurgeResult)
    })
    await waitFor(() => expect(result.current.isRunningFlashSurge).toBe(false))
    expect(result.current.flashSurgeResult?.simulationId).toBe('simulation-1')
  })
})
