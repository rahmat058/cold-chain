import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifySuccess } from '@/components/molecules'
import { useHighlightParam } from '@/hooks/useHighlightParam'
import { approvePlan, getPlan, rejectPlan, type ApprovePlanResult, type RejectPlanResult } from '@/services/rescue'

type DecisionInput =
  | { action: 'approve'; expectedVersion: number; dispatcher: string }
  | { action: 'reject'; expectedVersion: number; dispatcher: string; reason: string }

export function useRescuePlanDetail(rescuePlanId: string) {
  const queryClient = useQueryClient()
  const highlightId = useHighlightParam()
  const isHighlighted = highlightId !== null && highlightId === rescuePlanId
  const [dispatcher, setDispatcher] = useState('Operations Team')
  const [rejectReason, setRejectReason] = useState('')
  const [isConfirmingApprove, setIsConfirmingApprove] = useState(false)
  const [isConfirmingReject, setIsConfirmingReject] = useState(false)
  const [decisionError, setDecisionError] = useState<string | null>(null)

  const planQuery = useQuery({
    queryKey: ['rescue-plan', rescuePlanId],
    queryFn: () => getPlan(rescuePlanId),
    retry: false,
  })
  const plan = planQuery.data

  const decisionMutation = useMutation<ApprovePlanResult | RejectPlanResult, Error, DecisionInput>({
    mutationFn: (input: DecisionInput) => {
      if (input.action === 'approve') {
        return approvePlan(rescuePlanId, { expectedVersion: input.expectedVersion, dispatcher: input.dispatcher })
      }
      return rejectPlan(rescuePlanId, {
        expectedVersion: input.expectedVersion,
        dispatcher: input.dispatcher,
        reason: input.reason,
      })
    },
    onSuccess: (_result, input) => {
      setDecisionError(null)
      if (input.action === 'approve') {
        notifySuccess('Rescue plan approved and dispatched.')
      } else {
        notifySuccess('Rescue plan rejected.')
      }
      setIsConfirmingApprove(false)
      setIsConfirmingReject(false)
      setRejectReason('')
      void queryClient.invalidateQueries({ queryKey: ['rescue-plan', rescuePlanId] })
      void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
      void queryClient.invalidateQueries({ queryKey: ['rescue-plans'] })
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
      void queryClient.invalidateQueries({ queryKey: ['bookings'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
      void queryClient.invalidateQueries({ queryKey: ['alerts'] })
      if (plan) {
        void queryClient.invalidateQueries({ queryKey: ['emergency', plan.emergencyId] })
      }
    },
    onError: (mutationFailure) => {
      setDecisionError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to update the rescue plan.')
      void queryClient.invalidateQueries({ queryKey: ['rescue-plan', rescuePlanId] })
      if (plan) {
        void queryClient.invalidateQueries({ queryKey: ['emergency', plan.emergencyId] })
      }
    },
  })

  const startApproveConfirm = () => {
    setDecisionError(null)
    setIsConfirmingReject(false)
    setIsConfirmingApprove(true)
  }
  const cancelApproveConfirm = () => setIsConfirmingApprove(false)
  const startRejectConfirm = () => {
    setDecisionError(null)
    setIsConfirmingApprove(false)
    setIsConfirmingReject(true)
  }
  const cancelRejectConfirm = () => {
    setIsConfirmingReject(false)
    setDecisionError(null)
  }

  const approve = () => {
    if (!plan) {
      return
    }
    if (dispatcher.trim() === '') {
      setDecisionError('Enter the dispatcher label.')
      return
    }
    setDecisionError(null)
    decisionMutation.mutate({
      action: 'approve',
      expectedVersion: plan.version,
      dispatcher: dispatcher.trim(),
    })
  }

  const reject = () => {
    if (!plan) {
      return
    }
    if (dispatcher.trim() === '') {
      setDecisionError('Enter the dispatcher label.')
      return
    }
    if (rejectReason.trim() === '') {
      setDecisionError('A rejection reason is required.')
      return
    }
    setDecisionError(null)
    decisionMutation.mutate({
      action: 'reject',
      expectedVersion: plan.version,
      dispatcher: dispatcher.trim(),
      reason: rejectReason.trim(),
    })
  }

  return {
    plan,
    isPending: planQuery.isPending,
    isError: planQuery.isError,
    error: planQuery.error,
    refetch: planQuery.refetch,
    isFetching: planQuery.isFetching,
    dispatcher,
    setDispatcher,
    rejectReason,
    setRejectReason,
    isConfirmingApprove,
    startApproveConfirm,
    cancelApproveConfirm,
    isConfirmingReject,
    startRejectConfirm,
    cancelRejectConfirm,
    decisionError,
    isSubmittingDecision: decisionMutation.isPending,
    pendingAction: decisionMutation.isPending ? (decisionMutation.variables?.action ?? null) : null,
    approve,
    reject,
    isHighlighted,
  }
}
