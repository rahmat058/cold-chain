import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { notifySuccess, notifyWarning } from '@/components/molecules'
import { submitTelemetry, type TelemetryPayload, type TelemetryResult } from '@/services/trucks'

export function useTruckTelemetry(truckId: string) {
  const queryClient = useQueryClient()
  const [result, setResult] = useState<TelemetryResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const invalidateTelemetryQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ['truck', truckId] })
    void queryClient.invalidateQueries({ queryKey: ['trucks'] })
    void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
    void queryClient.invalidateQueries({ queryKey: ['emergency'] })
    void queryClient.invalidateQueries({ queryKey: ['rescue-plans'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
    void queryClient.invalidateQueries({ queryKey: ['alerts'] })
  }

  const mutation = useMutation({
    mutationFn: (variables: { payload: TelemetryPayload; idempotencyKey: string }) =>
      submitTelemetry(truckId, variables.payload, variables.idempotencyKey),
    onSuccess: (telemetry) => {
      setResult(telemetry)
      setError(null)
      if (telemetry.breach) {
        notifyWarning(
          'Temperature breach recorded',
          `Severity ${telemetry.severity ?? 'unknown'} · truck status ${telemetry.truckStatus}.`,
        )
      } else {
        notifySuccess('Telemetry recorded', `Reading ${telemetry.observedTemp}°C is within the required range.`)
      }
      invalidateTelemetryQueries()
    },
    onError: (mutationFailure) => {
      setResult(null)
      setError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to record telemetry.')
      invalidateTelemetryQueries()
    },
  })

  const recordTelemetry = (payload: TelemetryPayload, idempotencyKey: string) => {
    setResult(null)
    setError(null)
    mutation.mutate({ payload, idempotencyKey })
  }

  return {
    result,
    error,
    isSubmitting: mutation.isPending,
    recordTelemetry,
  }
}
