import { http } from '@/services/http'
import type { FlashSurgeInput, FlashSurgeResult, RetryStormInput, RetryStormResult } from './simulations.types'

export function runFlashSurge(payload: FlashSurgeInput = {}): Promise<FlashSurgeResult> {
  return http.post<FlashSurgeResult>('/v1/simulations/flash-surge', payload)
}

export function runRetryStorm(payload: RetryStormInput = {}): Promise<RetryStormResult> {
  return http.post<RetryStormResult>('/v1/simulations/retry-storm', payload)
}
