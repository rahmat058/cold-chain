import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useHighlightParam } from '@/hooks/useHighlightParam'
import { getEmergency } from '@/services/emergencies'
import { generatePlan } from '@/services/rescue'

export function useEmergencyDetail(emergencyId: string) {
  const queryClient = useQueryClient()
  const highlightId = useHighlightParam()
  const isHighlighted = highlightId !== null && highlightId === emergencyId
  const [generatedPlanId, setGeneratedPlanId] = useState<string | null>(null)
  const [generateError, setGenerateError] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['emergency', emergencyId],
    queryFn: () => getEmergency(emergencyId),
    retry: false,
  })

  const generateMutation = useMutation({
    mutationFn: () => generatePlan(emergencyId),
    onSuccess: (plan) => {
      setGenerateError(null)
      setGeneratedPlanId(plan.rescuePlanId)
      void queryClient.invalidateQueries({ queryKey: ['emergency', emergencyId] })
      void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
      void queryClient.invalidateQueries({ queryKey: ['rescue-plans'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (mutationFailure) => {
      setGeneratedPlanId(null)
      setGenerateError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to generate a rescue plan.')
      void queryClient.invalidateQueries({ queryKey: ['emergency', emergencyId] })
      void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
      void queryClient.invalidateQueries({ queryKey: ['rescue-plans'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  const generateRescuePlan = () => generateMutation.mutate()

  return {
    data: query.data,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    isFetching: query.isFetching,
    generatedPlanId,
    generateError,
    isGenerating: generateMutation.isPending,
    generateRescuePlan,
    isHighlighted,
  }
}
