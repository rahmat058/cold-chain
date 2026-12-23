import { useMutation, useQueryClient } from '@tanstack/react-query'
import { notifySuccess } from '@/components/molecules'
import { runFlashSurge, runRetryStorm, type FlashSurgeInput, type RetryStormInput } from '@/services/simulations'

export function useSimulations() {
  const queryClient = useQueryClient()

  const invalidateSimulationQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ['trucks'] })
    void queryClient.invalidateQueries({ queryKey: ['bookings'] })
    void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const flashSurgeMutation = useMutation({
    mutationFn: (input: FlashSurgeInput) => runFlashSurge(input),
    onSuccess: (result) => {
      notifySuccess(
        'Flash surge completed',
        `${result.succeeded} succeeded · ${result.conflicted} conflicted · ${result.oversold ? 'oversell detected' : 'no oversell'} (${result.durationMs} ms).`,
      )
      invalidateSimulationQueries()
    },
    onError: () => {
      invalidateSimulationQueries()
    },
  })

  const retryStormMutation = useMutation({
    mutationFn: (input: RetryStormInput) => runRetryStorm(input),
    onSuccess: (result) => {
      notifySuccess(
        'Retry storm completed',
        `${result.created} created · ${result.replayed} replayed · idempotency ${result.idempotencyHeld ? 'held' : 'not held'} (${result.durationMs} ms).`,
      )
      invalidateSimulationQueries()
    },
    onError: () => {
      invalidateSimulationQueries()
    },
  })

  const flashSurgeError = flashSurgeMutation.isError
    ? flashSurgeMutation.error instanceof Error
      ? flashSurgeMutation.error.message
      : 'Unable to run the flash surge simulation.'
    : null

  const retryStormError = retryStormMutation.isError
    ? retryStormMutation.error instanceof Error
      ? retryStormMutation.error.message
      : 'Unable to run the retry storm simulation.'
    : null

  const runFlashSurgeSimulation = (input: FlashSurgeInput) => {
    flashSurgeMutation.reset()
    flashSurgeMutation.mutate(input)
  }

  const runRetryStormSimulation = (input: RetryStormInput) => {
    retryStormMutation.reset()
    retryStormMutation.mutate(input)
  }

  return {
    flashSurgeResult: flashSurgeMutation.data ?? null,
    flashSurgeError,
    isRunningFlashSurge: flashSurgeMutation.isPending,
    runFlashSurge: runFlashSurgeSimulation,
    retryStormResult: retryStormMutation.data ?? null,
    retryStormError,
    isRunningRetryStorm: retryStormMutation.isPending,
    runRetryStorm: runRetryStormSimulation,
  }
}
