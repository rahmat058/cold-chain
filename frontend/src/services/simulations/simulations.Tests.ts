import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, http } from '@/services/http'
import { runFlashSurge, runRetryStorm } from './simulations.service'
import type { FlashSurgeResult, RetryStormResult } from './simulations.types'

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

describe('simulations.service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('runs a flash surge simulation with the documented payload', async () => {
    vi.mocked(http.post).mockResolvedValue(flashSurgeResult)
    const payload = { attempts: 8, palletCount: 1, capacity: 2 }
    await expect(runFlashSurge(payload)).resolves.toEqual(flashSurgeResult)
    expect(http.post).toHaveBeenCalledWith('/v1/simulations/flash-surge', payload)
  })

  it('runs a flash surge simulation with defaults when no payload is given', async () => {
    vi.mocked(http.post).mockResolvedValue(flashSurgeResult)
    await runFlashSurge()
    expect(http.post).toHaveBeenCalledWith('/v1/simulations/flash-surge', {})
  })

  it('runs a retry storm simulation with the documented payload', async () => {
    vi.mocked(http.post).mockResolvedValue(retryStormResult)
    const payload = { attempts: 10, palletCount: 1 }
    await expect(runRetryStorm(payload)).resolves.toEqual(retryStormResult)
    expect(http.post).toHaveBeenCalledWith('/v1/simulations/retry-storm', payload)
  })

  it('propagates typed validation errors from the http layer', async () => {
    vi.mocked(http.post).mockRejectedValue(
      new ApiError(400, 'VALIDATION_ERROR', 'capacity must be smaller than attempts * palletCount'),
    )
    await expect(runFlashSurge({ attempts: 2, palletCount: 1, capacity: 2 })).rejects.toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
    })
  })
})
