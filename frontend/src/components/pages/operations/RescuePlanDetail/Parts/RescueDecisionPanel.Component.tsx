'use client'

import { Badge, Button, Icon, Input, Separator, Textarea } from '@/components/atoms'
import { FormField } from '@/components/molecules'
import { cn } from '@/utils/ClassNames.Utils'
import { formatDateTime } from '@/utils/Format.Utils'
import { rescuePlanStatusMeta } from '@/utils/Status.Utils'
import type { RescueDecisionPanelProps } from '../RescuePlanDetail.Types'

const DISPATCHER_ERROR = 'Enter the dispatcher label.'
const REJECT_REASON_ERROR = 'A rejection reason is required.'

export function RescueDecisionPanel({
  plan,
  dispatcher,
  onDispatcherChange,
  rejectReason,
  onRejectReasonChange,
  isConfirmingApprove,
  onStartApproveConfirm,
  onCancelApproveConfirm,
  isConfirmingExecute,
  onStartExecuteConfirm,
  onCancelExecuteConfirm,
  isConfirmingReject,
  onStartRejectConfirm,
  onCancelRejectConfirm,
  decisionError,
  pendingAction,
  onApprove,
  onExecute,
  onReject,
  className,
}: RescueDecisionPanelProps) {
  const status = rescuePlanStatusMeta[plan.status]
  const isPendingApproval = plan.status === 'PENDING_APPROVAL'
  const isApproved = plan.status === 'APPROVED'
  const isBusy = pendingAction !== null
  const coveragePercent =
    plan.totalAffectedPallets > 0 ? Math.round((plan.coveredPallets / plan.totalAffectedPallets) * 100) : 100
  const uncoveredPallets = Math.max(0, plan.totalAffectedPallets - plan.coveredPallets)
  const assignedTruckCount = new Set(plan.allocations.map((allocation) => allocation.truckId)).size
  const dispatcherError = decisionError === DISPATCHER_ERROR ? decisionError : undefined
  const rejectReasonError = decisionError === REJECT_REASON_ERROR ? decisionError : undefined
  const conflictError = decisionError && !dispatcherError && !rejectReasonError ? decisionError : null
  const palletLabel = `${plan.coveredPallets} pallet${plan.coveredPallets === 1 ? '' : 's'}`
  const truckLabel = `${assignedTruckCount} rescue truck${assignedTruckCount === 1 ? '' : 's'}`

  return (
    <section
      className={cn('rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card', className)}
      aria-label="Approve or reject rescue plan">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Icon name="shield" size={18} strokeWidth={1.9} />
          </span>
          <h2 className="m-0 text-base font-bold tracking-tight text-text-primary">Decision</h2>
        </div>
        <Badge label={status.label} tone={status.tone} />
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-slate-500">Pallet coverage</span>
          <span
            className={cn('text-xs font-semibold tabular-nums', plan.complete ? 'text-emerald-700' : 'text-amber-700')}>
            {plan.coveredPallets} / {plan.totalAffectedPallets} · {coveragePercent}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Pallet coverage"
          aria-valuemin={0}
          aria-valuemax={Math.max(plan.totalAffectedPallets, 1)}
          aria-valuenow={plan.coveredPallets}
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
          <div
            className={cn('h-full rounded-full transition-all', plan.complete ? 'bg-emerald-500' : 'bg-amber-500')}
            style={{ width: `${coveragePercent}%` }}
          />
        </div>
        <p className="mt-2 mb-0 text-2xs leading-relaxed text-slate-500">
          {plan.totalAffectedPallets === 0
            ? 'No affected pallets require rescue.'
            : plan.complete
              ? 'Every affected pallet is covered by the proposed rescue.'
              : `${uncoveredPallets} pallet${uncoveredPallets === 1 ? '' : 's'} cannot be covered by this plan.`}
        </p>
      </div>

      {conflictError ? (
        <p
          className="mt-4 mb-0 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-relaxed font-medium text-rose-700"
          role="alert">
          <Icon name="octagon-x" size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-rose-600" />
          <span>{conflictError}</span>
        </p>
      ) : null}

      {isPendingApproval || isApproved ? (
        <>
          <FormField
            label="Dispatcher label"
            htmlFor="rescue-dispatcher"
            hint="Recorded with the decision and audit event."
            error={dispatcherError}
            className="mt-4">
            <Input
              id="rescue-dispatcher"
              value={dispatcher}
              onChange={(event) => onDispatcherChange(event.target.value)}
              disabled={isBusy}
              invalid={Boolean(dispatcherError)}
            />
          </FormField>

          {isPendingApproval ? (
            <div className="mt-4 space-y-3">
              {isConfirmingApprove && plan.complete ? (
                <div
                  className="rounded-xl border border-brand-200 bg-brand-50 p-3.5"
                  role="group"
                  aria-label="Confirm approval">
                  <p className="m-0 text-sm font-semibold text-brand-700">Approve rescue capacity?</p>
                  <p className="mt-1 mb-0 text-xs leading-relaxed text-brand-700/80">
                    {palletLabel} will be reserved on {truckLabel} and transferred from the affected truck. Execution is
                    a separate step that dispatches the rescue.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button onClick={onApprove} disabled={isBusy} className="flex-1">
                      <Icon
                        name={pendingAction === 'approve' ? 'loader' : 'check'}
                        size={16}
                        strokeWidth={2}
                        className={pendingAction === 'approve' ? 'animate-spin motion-reduce:animate-none' : undefined}
                      />
                      {pendingAction === 'approve' ? 'Approving…' : 'Confirm approve'}
                    </Button>
                    <Button variant="outline" onClick={onCancelApproveConfirm} disabled={isBusy}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <Button onClick={onStartApproveConfirm} disabled={!plan.complete || isBusy} className="w-full">
                    <Icon name="circle-check" size={16} strokeWidth={2} />
                    Approve Plan
                  </Button>
                  {!plan.complete ? (
                    <p
                      className="m-0 flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-2 text-2xs leading-relaxed text-amber-800"
                      role="note">
                      <Icon
                        name="alert-triangle"
                        size={13}
                        strokeWidth={2}
                        className="mt-0.5 shrink-0 text-amber-600"
                      />
                      <span>Approval is blocked until every affected pallet is covered.</span>
                    </p>
                  ) : null}
                </>
              )}

              <Separator className="bg-slate-100" />

              {isConfirmingReject ? (
                <div
                  className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5"
                  role="group"
                  aria-label="Confirm rejection">
                  <p className="m-0 text-sm font-semibold text-rose-700">Reject this rescue plan?</p>
                  <div className="mt-3">
                    <FormField
                      label="Rejection reason"
                      htmlFor="rescue-reject-reason"
                      hint={`Required · ${rejectReason.length}/500 characters`}
                      error={rejectReasonError}>
                      <Textarea
                        id="rescue-reject-reason"
                        value={rejectReason}
                        onChange={(event) => onRejectReasonChange(event.target.value)}
                        placeholder="Explain why this rescue plan is rejected."
                        disabled={isBusy}
                        invalid={Boolean(rejectReasonError)}
                        maxLength={500}
                        aria-required="true"
                        autoFocus
                      />
                    </FormField>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="destructive" onClick={onReject} disabled={isBusy} className="flex-1">
                      <Icon
                        name={pendingAction === 'reject' ? 'loader' : 'x'}
                        size={16}
                        strokeWidth={2}
                        className={pendingAction === 'reject' ? 'animate-spin motion-reduce:animate-none' : undefined}
                      />
                      {pendingAction === 'reject' ? 'Rejecting…' : 'Confirm reject'}
                    </Button>
                    <Button variant="outline" onClick={onCancelRejectConfirm} disabled={isBusy}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <Button variant="destructive" onClick={onStartRejectConfirm} disabled={isBusy} className="w-full">
                    <Icon name="x" size={16} strokeWidth={2} />
                    Reject Plan
                  </Button>
                  <p className="m-0 text-center text-2xs text-slate-400">
                    Rejecting requires a written reason and cannot be undone.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-brand-200 bg-brand-50 p-3.5">
                <p className="m-0 text-sm font-semibold text-brand-700">Rescue approved</p>
                <p className="mt-1 mb-0 text-xs leading-relaxed text-brand-700/80">
                  {palletLabel} are reserved on {truckLabel}. Execute the rescue to dispatch the allocations and send
                  the dispatch email.
                </p>
              </div>

              {isConfirmingExecute ? (
                <div
                  className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5"
                  role="group"
                  aria-label="Confirm execution">
                  <p className="m-0 text-sm font-semibold text-emerald-800">Execute rescue?</p>
                  <p className="mt-1 mb-0 text-xs leading-relaxed text-emerald-800">
                    {palletLabel} on {truckLabel} will be dispatched and a dispatch email will be sent. This cannot be
                    undone.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button onClick={onExecute} disabled={isBusy} className="flex-1">
                      <Icon
                        name={pendingAction === 'execute' ? 'loader' : 'play'}
                        size={16}
                        strokeWidth={2}
                        className={pendingAction === 'execute' ? 'animate-spin motion-reduce:animate-none' : undefined}
                      />
                      {pendingAction === 'execute' ? 'Executing…' : 'Confirm execute'}
                    </Button>
                    <Button variant="outline" onClick={onCancelExecuteConfirm} disabled={isBusy}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <Button onClick={onStartExecuteConfirm} disabled={isBusy} className="w-full">
                    <Icon name="play" size={16} strokeWidth={2} />
                    Execute rescue
                  </Button>
                  <p className="m-0 text-center text-2xs text-slate-400">
                    Allocations stay reserved until the rescue is executed.
                  </p>
                </>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="m-0 text-sm font-semibold text-text-primary">Decision recorded</p>
            <Badge label={status.label} tone={status.tone} />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Decided by</dt>
              <dd className="mt-0.5 font-semibold text-slate-700">{plan.approvedBy ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Updated</dt>
              <dd className="mt-0.5 font-semibold text-slate-700">{formatDateTime(plan.updatedAt)}</dd>
            </div>
          </dl>
          {plan.decisionReason ? (
            <p className="mt-3 mb-0 rounded-lg border border-rose-100 bg-rose-50/70 p-3 text-xs leading-relaxed text-rose-700">
              <span className="font-semibold">Reason: </span>
              {plan.decisionReason}
            </p>
          ) : null}
          <p className="mt-3 mb-0 text-2xs leading-relaxed text-slate-500">
            This plan is {status.label.toLowerCase()} and can no longer be changed
            {plan.status === 'DISPATCHED' ? ' — allocations were dispatched and truck capacity was updated.' : '.'}
          </p>
        </div>
      )}
    </section>
  )
}
