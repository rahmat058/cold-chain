import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifySuccess } from '@/components/molecules'
import { useHighlightParam } from '@/hooks/useHighlightParam'
import {
  approvePlan,
  executePlan,
  getPlan,
  rejectPlan,
  type ApprovePlanResult,
  type ExecutePlanResult,
  type RejectPlanResult,
} from '@/services/rescue'

type DecisionInput =
  | { action: 'approve'; expectedRevision: number; dispatcher: string }
  | { action: 'execute'; expectedRevision: number; dispatcher: string }
  | { action: 'reject'; expectedRevision: number; dispatcher: string; reason: string }

type DecisionResult = ApprovePlanResult | ExecutePlanResult | RejectPlanResult

export function useRescuePlanDetail(rescuePlanId: string) {
  const queryClient = useQueryClient()
  const highlightId = useHighlightParam()
  const isHighlighted = highlightId !== null && highlightId === rescuePlanId
  const [dispatcher, setDispatcher] = useState('Operations Team')
  const [rejectReason, setRejectReason] = useState('')
  const [isConfirmingApprove, setIsConfirmingApprove] = useState(false)
  const [isConfirmingExecute, setIsConfirmingExecute] = useState(false)
  const [isConfirmingReject, setIsConfirmingReject] = useState(false)
  const [decisionError, setDecisionError] = useState<string | null>(null)

  const planQuery = useQuery({
    queryKey: ['rescue-plan', rescuePlanId],
    queryFn: () => getPlan(rescuePlanId),
    retry: false,
  })
  const plan = planQuery.data

  const invalidateRelatedQueries = (disruptionId: string | undefined) => {
    void queryClient.invalidateQueries({ queryKey: ['rescue-plan', rescuePlanId] })
    void queryClient.invalidateQueries({ queryKey: ['rescue-plans'] })
    void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
    void queryClient.invalidateQueries({ queryKey: ['trucks'] })
    void queryClient.invalidateQueries({ queryKey: ['bookings'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
    void queryClient.invalidateQueries({ queryKey: ['alerts'] })
    if (disruptionId) {
      void queryClient.invalidateQueries({ queryKey: ['emergency', disruptionId] })
    }
  }

  const decisionMutation = useMutation<DecisionResult, Error, DecisionInput>({
    mutationFn: (input: DecisionInput) => {
      if (input.action === 'approve') {
        return approvePlan(rescuePlanId, { expectedRevision: input.expectedRevision, dispatcher: input.dispatcher })
      }
      if (input.action === 'execute') {
        return executePlan(rescuePlanId, { expectedRevision: input.expectedRevision, dispatcher: input.dispatcher })
      }
      return rejectPlan(rescuePlanId, {
        expectedRevision: input.expectedRevision,
        dispatcher: input.dispatcher,
        reason: input.reason,
      })
    },
    onSuccess: (_result, input) => {
      setDecisionError(null)
      if (input.action === 'approve') {
        notifySuccess('Rescue plan approved.', 'Allocations are reserved. Execute the rescue when ready to dispatch.')
      } else if (input.action === 'execute') {
        notifySuccess(
          'Rescue plan executed and dispatched.',
          'Rescue allocations are dispatched and the email was sent.',
        )
      } else {
        notifySuccess('Rescue plan rejected.')
      }
      setIsConfirmingApprove(false)
      setIsConfirmingExecute(false)
      setIsConfirmingReject(false)
      setRejectReason('')
      invalidateRelatedQueries(plan?.disruptionId)
    },
    onError: (mutationFailure) => {
      setDecisionError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to update the rescue plan.')
      invalidateRelatedQueries(plan?.disruptionId)
    },
  })

  const startApproveConfirm = () => {
    setDecisionError(null)
    setIsConfirmingExecute(false)
    setIsConfirmingReject(false)
    setIsConfirmingApprove(true)
  }
  const cancelApproveConfirm = () => setIsConfirmingApprove(false)
  const startExecuteConfirm = () => {
    setDecisionError(null)
    setIsConfirmingApprove(false)
    setIsConfirmingReject(false)
    setIsConfirmingExecute(true)
  }
  const cancelExecuteConfirm = () => {
    setIsConfirmingExecute(false)
    setDecisionError(null)
  }
  const startRejectConfirm = () => {
    setDecisionError(null)
    setIsConfirmingApprove(false)
    setIsConfirmingExecute(false)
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
    if (plan.status !== 'PENDING_APPROVAL') {
      setDecisionError('Only pending rescue plans can be approved.')
      return
    }
    if (dispatcher.trim() === '') {
      setDecisionError('Enter the dispatcher label.')
      return
    }
    setDecisionError(null)
    decisionMutation.mutate({
      action: 'approve',
      expectedRevision: plan.revision,
      dispatcher: dispatcher.trim(),
    })
  }

  const execute = () => {
    if (!plan) {
      return
    }
    if (plan.status !== 'APPROVED') {
      setDecisionError('Only approved rescue plans can be executed.')
      return
    }
    if (dispatcher.trim() === '') {
      setDecisionError('Enter the dispatcher label.')
      return
    }
    setDecisionError(null)
    decisionMutation.mutate({
      action: 'execute',
      expectedRevision: plan.revision,
      dispatcher: dispatcher.trim(),
    })
  }

  const reject = () => {
    if (!plan) {
      return
    }
    if (plan.status !== 'PENDING_APPROVAL') {
      setDecisionError('Only pending rescue plans can be rejected.')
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
      expectedRevision: plan.revision,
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
    isConfirmingExecute,
    startExecuteConfirm,
    cancelExecuteConfirm,
    isConfirmingReject,
    startRejectConfirm,
    cancelRejectConfirm,
    decisionError,
    isSubmittingDecision: decisionMutation.isPending,
    pendingAction: decisionMutation.isPending ? (decisionMutation.variables?.action ?? null) : null,
    approve,
    execute,
    reject,
    isHighlighted,
  }
}
