'use client'

import { Icon, LinkButton } from '@/components/atoms'
import { StateBlock } from '@/components/molecules'
import { MainLayout } from '@/components/templates'
import { useRescuePlanDetail } from '@/hooks/useRescuePlanDetail'
import { RejectedCandidates } from './Parts/RejectedCandidates.Component'
import { RescueCandidates } from './Parts/RescueCandidates.Component'
import { RescueCargo } from './Parts/RescueCargo.Component'
import { RescueDecisionPanel } from './Parts/RescueDecisionPanel.Component'
import { RescuePlanDetailSkeleton } from './Parts/RescuePlanDetailSkeleton.Component'
import { RescuePlanHeader } from './Parts/RescuePlanHeader.Component'
import { RescueTriageAssistant } from './Parts/RescueTriageAssistant.Component'
import type { RescuePlanDetailProps } from './RescuePlanDetail.Types'

const INCOMPLETE_LIMITATION_PREFIX = 'Incomplete rescue:'

export function RescuePlanDetail({ rescuePlanId }: RescuePlanDetailProps) {
  const {
    plan,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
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
    pendingAction,
    approve,
    execute,
    reject,
    isHighlighted,
  } = useRescuePlanDetail(rescuePlanId)

  if (isPending) {
    return (
      <MainLayout active="rescue">
        <RescuePlanDetailSkeleton />
      </MainLayout>
    )
  }

  if (isError || !plan) {
    return (
      <MainLayout active="rescue">
        <StateBlock
          kind="error"
          title={error instanceof Error ? error.message : 'Unable to load the rescue plan.'}
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      </MainLayout>
    )
  }

  const plannerNotes = plan.limitations.filter((limitation) => !limitation.startsWith(INCOMPLETE_LIMITATION_PREFIX))

  return (
    <MainLayout active="rescue">
      <div className="space-y-5">
        <RescuePlanHeader plan={plan} highlighted={isHighlighted} />

        {!plan.complete ? (
          <section
            className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 shadow-soft sm:flex-row sm:items-start sm:justify-between"
            aria-label="Incomplete rescue warning">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Icon name="alert-triangle" size={18} strokeWidth={2} />
              </span>
              <div>
                <p className="m-0 text-sm font-semibold">This rescue plan is incomplete and cannot be approved</p>
                <p className="mt-1 mb-0 text-xs leading-relaxed text-amber-800">
                  Only {plan.coveredPallets} of {plan.totalAffectedPallets} affected pallets can be covered. Reject this
                  plan with a reason, or return to the emergency and generate a new plan after reviewing truck
                  availability.
                </p>
              </div>
            </div>
            <LinkButton
              href={`/emergencies/${plan.disruptionId}`}
              variant="outline"
              size="sm"
              className="shrink-0 self-start border-amber-300 bg-white text-amber-900 hover:bg-amber-100 sm:self-auto">
              Review emergency
              <Icon name="arrow-right" size={14} strokeWidth={2} />
            </LinkButton>
          </section>
        ) : null}

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <RescueDecisionPanel
            className="xl:sticky xl:top-6 xl:order-2 xl:col-span-4 xl:self-start"
            plan={plan}
            dispatcher={dispatcher}
            onDispatcherChange={setDispatcher}
            rejectReason={rejectReason}
            onRejectReasonChange={setRejectReason}
            isConfirmingApprove={isConfirmingApprove}
            onStartApproveConfirm={startApproveConfirm}
            onCancelApproveConfirm={cancelApproveConfirm}
            isConfirmingExecute={isConfirmingExecute}
            onStartExecuteConfirm={startExecuteConfirm}
            onCancelExecuteConfirm={cancelExecuteConfirm}
            isConfirmingReject={isConfirmingReject}
            onStartRejectConfirm={startRejectConfirm}
            onCancelRejectConfirm={cancelRejectConfirm}
            decisionError={decisionError}
            pendingAction={pendingAction}
            onApprove={approve}
            onExecute={execute}
            onReject={reject}
          />

          <div className="space-y-5 xl:order-1 xl:col-span-8">
            {plan.assistant ? <RescueTriageAssistant assistant={plan.assistant} /> : null}
            <RescueCandidates candidates={plan.candidates} />
            <RescueCargo shipments={plan.affectedShipments} allocations={plan.allocations} />
            <RejectedCandidates candidates={plan.rejectedCandidates} defaultOpen={plan.candidates.length === 0} />
            {plannerNotes.length > 0 ? (
              <section
                className="rounded-2xl border border-amber-200/70 bg-amber-50/70 p-4 shadow-soft"
                aria-label="Planner notes">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                    <Icon name="info" size={15} strokeWidth={2} />
                  </span>
                  <h2 className="m-0 text-sm font-bold text-amber-900">Planner notes</h2>
                  <span className="text-2xs font-medium text-amber-700">Advisory · {plan.plannerVersion}</span>
                </div>
                <ul className="mt-3 mb-0 list-none space-y-2 p-0 text-xs leading-relaxed text-amber-900/85">
                  {plannerNotes.map((limitation) => (
                    <li key={limitation} className="flex items-start gap-2">
                      <Icon
                        name="alert-triangle"
                        size={14}
                        strokeWidth={2}
                        className="mt-0.5 shrink-0 text-amber-600"
                      />
                      <span>{limitation}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
