'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Badge, Button, Icon, Input, Textarea } from '@/components/atoms'
import { FormField, StateBlock } from '@/components/molecules'
import { MainLayout } from '@/components/templates'
import {
  approvePlan,
  getPlan,
  rejectPlan,
  type ApprovePlanResult,
  type RejectPlanResult,
  type RescueCandidate,
} from '@/services/rescue'
import { formatDateTime, formatShortId, formatTemperatureRange } from '@/utils/Format.Utils'
import { rescueAllocationStatusMeta, rescuePlanStatusMeta } from '@/utils/Status.Utils'
import type { RescuePlanDetailProps } from './RescuePlanDetail.Types'

type DecisionInput =
  | { action: 'approve'; expectedVersion: number; dispatcher: string }
  | { action: 'reject'; expectedVersion: number; dispatcher: string; reason: string }

function ScoreBreakdown({ candidate }: { candidate: RescueCandidate }) {
  const items = [
    { label: 'Distance', value: candidate.scoreBreakdown.distance },
    { label: 'ETA', value: candidate.scoreBreakdown.eta },
    { label: 'Capacity fit', value: candidate.scoreBreakdown.capacityFit },
    { label: 'Route compatibility', value: candidate.scoreBreakdown.routeCompatibility },
  ]
  return (
    <dl className="mt-3 grid grid-cols-2 gap-2 text-2xs">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg bg-slate-50 px-2.5 py-1.5">
          <dt className="text-slate-400">{item.label}</dt>
          <dd className="m-0 mt-0.5 font-semibold text-slate-700">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function RescuePlanDetail({ rescuePlanId }: RescuePlanDetailProps) {
  const queryClient = useQueryClient()
  const [dispatcher, setDispatcher] = useState('Operations Team')
  const [rejectReason, setRejectReason] = useState('')
  const [isConfirmingApprove, setIsConfirmingApprove] = useState(false)
  const [decisionError, setDecisionError] = useState<string | null>(null)
  const [decisionMessage, setDecisionMessage] = useState<string | null>(null)

  const {
    data: plan,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['rescue-plan', rescuePlanId],
    queryFn: () => getPlan(rescuePlanId),
    retry: false,
  })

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
      setDecisionMessage(input.action === 'approve' ? 'Rescue plan approved and dispatched.' : 'Rescue plan rejected.')
      setIsConfirmingApprove(false)
      setRejectReason('')
      void queryClient.invalidateQueries({ queryKey: ['rescue-plan', rescuePlanId] })
      void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
      void queryClient.invalidateQueries({ queryKey: ['rescue-plans'] })
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
      void queryClient.invalidateQueries({ queryKey: ['bookings'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
      if (plan) {
        void queryClient.invalidateQueries({ queryKey: ['emergency', plan.emergencyId] })
      }
    },
    onError: (mutationFailure) => {
      setDecisionMessage(null)
      setDecisionError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to update the rescue plan.')
      void queryClient.invalidateQueries({ queryKey: ['rescue-plan', rescuePlanId] })
      if (plan) {
        void queryClient.invalidateQueries({ queryKey: ['emergency', plan.emergencyId] })
      }
    },
  })

  if (isPending) {
    return (
      <MainLayout active="rescue">
        <StateBlock kind="loading" title="Loading rescue plan…" />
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

  const status = rescuePlanStatusMeta[plan.status]
  const isPendingApproval = plan.status === 'PENDING_APPROVAL'
  const recommendedCandidateId = plan.candidates.find((candidate) => candidate.proposedPallets > 0)?.truckId

  const handleApprove = () => {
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

  const handleReject = () => {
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

  return (
    <MainLayout active="rescue">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href={`/emergencies/${plan.emergencyId}`}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline">
              ← Back to emergency
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Rescue Plan {formatShortId(plan.rescuePlanId)}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Version {plan.version} · {plan.plannerVersion} · created {formatDateTime(plan.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge label={status.label} tone={status.tone} />
            <Badge label={plan.complete ? 'Complete' : 'Incomplete'} tone={plan.complete ? 'success' : 'warning'} />
          </div>
        </div>

        {decisionMessage ? (
          <p
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
            role="status">
            {decisionMessage}
          </p>
        ) : null}

        {decisionError ? (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
            {decisionError}
          </p>
        ) : null}

        {!plan.complete ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
            Incomplete rescue: only {plan.coveredPallets} of {plan.totalAffectedPallets} affected pallets can be
            covered. This plan cannot be approved as complete.
          </p>
        ) : null}

        {plan.limitations.length > 0 ? (
          <section
            className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
            aria-label="Planner limitations">
            <h2 className="mb-3 text-base font-bold text-text-primary">Planner Limitations</h2>
            <ul className="m-0 list-none space-y-2 p-0 text-xs text-slate-600">
              {plan.limitations.map((limitation) => (
                <li key={limitation} className="flex items-start gap-2">
                  <Icon name="alert-triangle" size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-amber-500" />
                  <span>{limitation}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card" aria-label="Plan summary">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-2xs font-medium tracking-wide text-slate-400 uppercase">Covered pallets</p>
              <p className="mt-1 text-sm font-semibold text-text-primary">
                {plan.coveredPallets} / {plan.totalAffectedPallets}
              </p>
            </div>
            <div>
              <p className="text-2xs font-medium tracking-wide text-slate-400 uppercase">Proposed allocations</p>
              <p className="mt-1 text-sm font-semibold text-text-primary">{plan.allocations.length}</p>
            </div>
            <div>
              <p className="text-2xs font-medium tracking-wide text-slate-400 uppercase">Updated</p>
              <p className="mt-1 text-sm font-semibold text-text-primary">{formatDateTime(plan.updatedAt)}</p>
            </div>
            <div>
              <p className="text-2xs font-medium tracking-wide text-slate-400 uppercase">Decision</p>
              <p className="mt-1 text-sm font-semibold text-text-primary">
                {plan.approvedBy ? `${plan.approvedBy}` : 'Awaiting review'}
              </p>
              {plan.decisionReason ? <p className="mt-0.5 text-xs text-slate-500">{plan.decisionReason}</p> : null}
            </div>
          </div>
        </section>

        {isPendingApproval ? (
          <section
            className="space-y-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
            aria-label="Approve or reject rescue plan">
            <h2 className="m-0 text-base font-bold text-text-primary">Decision</h2>
            <FormField label="Dispatcher label" htmlFor="rescue-dispatcher">
              <Input
                id="rescue-dispatcher"
                value={dispatcher}
                onChange={(event) => setDispatcher(event.target.value)}
                disabled={decisionMutation.isPending}
                className="max-w-sm"
              />
            </FormField>

            <div className="flex flex-wrap items-center gap-3">
              {isConfirmingApprove ? (
                <>
                  <Button
                    variant="default"
                    disabled={decisionMutation.isPending || !plan.complete}
                    onClick={handleApprove}>
                    {decisionMutation.isPending ? 'Approving…' : 'Confirm approve'}
                  </Button>
                  <Button
                    variant="destructive"
                    disabled={decisionMutation.isPending}
                    onClick={() => setIsConfirmingApprove(false)}>
                    Cancel
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => setIsConfirmingApprove(true)}
                  disabled={decisionMutation.isPending || !plan.complete}>
                  Approve Plan
                </Button>
              )}
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-4">
              <FormField label="Rejection reason" htmlFor="rescue-reject-reason">
                <Textarea
                  id="rescue-reject-reason"
                  value={rejectReason}
                  onChange={(event) => setRejectReason(event.target.value)}
                  placeholder="Explain why this rescue plan is rejected."
                  disabled={decisionMutation.isPending}
                />
              </FormField>
              <Button variant="destructive" disabled={decisionMutation.isPending} onClick={handleReject}>
                {decisionMutation.isPending ? 'Submitting…' : 'Reject Plan'}
              </Button>
            </div>
          </section>
        ) : (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            This plan is {status.label.toLowerCase()} and can no longer be changed.
          </p>
        )}

        <section
          className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
          aria-labelledby="eligible-candidates-title">
          <h2 id="eligible-candidates-title" className="mb-4 text-base font-bold text-text-primary">
            Eligible Candidates
          </h2>
          {plan.candidates.length === 0 ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
              No eligible rescue trucks were found.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {plan.candidates.map((candidate) => {
                const recommended = candidate.truckId === recommendedCandidateId
                return (
                  <article
                    key={candidate.truckId}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-soft"
                    aria-label={`Candidate ${candidate.truckNumber}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className="m-0 text-sm font-bold text-text-primary">{candidate.truckNumber}</h3>
                        <Badge
                          label={recommended ? 'Recommended' : 'Eligible'}
                          tone={recommended ? 'success' : 'info'}
                        />
                      </div>
                      <span className="text-xs font-semibold text-slate-600">Score {candidate.score}</span>
                    </div>
                    <p className="mt-2 mb-0 text-xs text-slate-600">
                      Proposed allocation: <strong className="text-text-primary">{candidate.proposedPallets}</strong>{' '}
                      pallets
                    </p>
                    <ScoreBreakdown candidate={candidate} />
                    {candidate.reasons.length > 0 ? (
                      <ul className="mt-3 mb-0 list-none space-y-1 p-0 text-2xs text-slate-500">
                        {candidate.reasons.map((reason) => (
                          <li key={reason} className="flex items-start gap-1.5">
                            <Icon
                              name="check"
                              size={12}
                              strokeWidth={2.2}
                              className="mt-0.5 shrink-0 text-emerald-600"
                            />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {candidate.proposedPallets === 0 ? (
                      <p className="mt-2 mb-0 text-2xs text-slate-400">No pallets assigned to this candidate.</p>
                    ) : null}
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <section
          className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
          aria-labelledby="rejected-candidates-title">
          <h2 id="rejected-candidates-title" className="mb-4 text-base font-bold text-text-primary">
            Rejected Candidates
          </h2>
          {plan.rejectedCandidates.length === 0 ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
              No trucks were rejected by the planner.
            </p>
          ) : (
            <div className="space-y-3">
              {plan.rejectedCandidates.map((candidate) => (
                <div key={candidate.truckId} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center gap-2">
                    <h3 className="m-0 text-sm font-bold text-text-primary">{candidate.truckNumber}</h3>
                    <Badge label="Blocked" tone="danger" />
                  </div>
                  <ul className="mt-2 mb-0 list-none space-y-1 p-0 text-2xs text-slate-600">
                    {candidate.reasons.map((reason) => (
                      <li key={reason} className="flex items-start gap-1.5">
                        <Icon name="x" size={12} strokeWidth={2.2} className="mt-0.5 shrink-0 text-rose-500" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        <section
          className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
          aria-labelledby="affected-shipments-title">
          <h2 id="affected-shipments-title" className="mb-4 text-base font-bold text-text-primary">
            Affected Shipments
          </h2>
          {plan.affectedShipments.length === 0 ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
              No affected shipments were recorded for this plan.
            </p>
          ) : (
            <div className="custom-scroll -mx-5 overflow-x-auto px-5">
              <table className="w-full min-w-[520px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                    <th className="pr-3 pb-3">Shipment</th>
                    <th className="pr-3 pb-3">Affected Pallets</th>
                    <th className="pb-3">Required Temp.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {plan.affectedShipments.map((shipment) => (
                    <tr key={shipment.shipmentId}>
                      <td className="py-3.5 pr-3 font-semibold text-text-primary">{shipment.shipmentReference}</td>
                      <td className="py-3.5 pr-3 text-slate-600">{shipment.affectedPallets}</td>
                      <td className="py-3.5 text-slate-600">
                        {formatTemperatureRange(shipment.requiredMinTemp, shipment.requiredMaxTemp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section
          className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
          aria-labelledby="plan-allocations-title">
          <h2 id="plan-allocations-title" className="mb-4 text-base font-bold text-text-primary">
            Allocations
          </h2>
          {plan.allocations.length === 0 ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
              This plan has no proposed allocations.
            </p>
          ) : (
            <div className="custom-scroll -mx-5 overflow-x-auto px-5">
              <table className="w-full min-w-[560px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                    <th className="pr-3 pb-3">Truck</th>
                    <th className="pr-3 pb-3">Shipment</th>
                    <th className="pr-3 pb-3">Pallets</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {plan.allocations.map((allocation) => {
                    const allocationStatus = rescueAllocationStatusMeta[allocation.status]
                    return (
                      <tr key={allocation.id}>
                        <td className="py-3.5 pr-3 font-semibold text-text-primary">{allocation.truckNumber}</td>
                        <td className="py-3.5 pr-3 text-slate-600">{allocation.shipmentReference}</td>
                        <td className="py-3.5 pr-3 text-slate-600">{allocation.palletCount}</td>
                        <td className="py-3.5">
                          <Badge label={allocationStatus.label} tone={allocationStatus.tone} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </MainLayout>
  )
}
