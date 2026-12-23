import type { FlashSurgeInput, FlashSurgeResult, RetryStormInput, RetryStormResult } from '@/services/simulations'

export interface FlashSurgeFormValues {
  attempts: string
  palletCount: string
  capacity: string
}

export interface RetryStormFormValues {
  attempts: string
  palletCount: string
}

export interface FlashSurgeCardProps {
  result: FlashSurgeResult | null
  apiError: string | null
  isRunning: boolean
  onRun: (input: FlashSurgeInput) => void
}

export interface RetryStormCardProps {
  result: RetryStormResult | null
  apiError: string | null
  isRunning: boolean
  onRun: (input: RetryStormInput) => void
}
