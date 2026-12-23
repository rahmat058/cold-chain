export type SimulationScenario = 'flash-surge' | 'retry-storm'

export interface FlashSurgeInput {
  attempts?: number
  palletCount?: number
  capacity?: number
}

export interface RetryStormInput {
  attempts?: number
  palletCount?: number
}

export interface FlashSurgeResult {
  simulationId: string
  scenario: 'flash-surge'
  attempts: number
  succeeded: number
  conflicted: number
  failed: number
  capacity: number
  palletCount: number
  allocatedPallets: number
  oversold: boolean
  durationMs: number
}

export interface RetryStormResult {
  simulationId: string
  scenario: 'retry-storm'
  attempts: number
  created: number
  replayed: number
  conflicted: number
  failed: number
  distinctBookingIds: number
  allocatedPallets: number
  idempotencyHeld: boolean
  durationMs: number
}
