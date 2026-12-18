'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Badge, Label, Select } from '@/components/atoms'
import { StateBlock } from '@/components/molecules'
import { MainLayout } from '@/components/templates'
import type { RescuePlanStatus } from '@/services/rescue'
import { formatDateTime, formatShortId } from '@/utils/Format.Utils'
import { emergencyTypeLabels, rescuePlanStatusMeta } from '@/utils/Status.Utils'
import { loadRescuePlans } from './RescuePlans.Services'

const statusFilterOptions = [
  { value: '', label: 'All statuses' },
  { value: 'PENDING_APPROVAL', label: 'Pending approval' },
  { value: 'DISPATCHED', label: 'Dispatched' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export function RescuePlans() {
  const [statusFilter, setStatusFilter] = useState<RescuePlanStatus | ''>('')

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['rescue-plans'],
    queryFn: loadRescuePlans,
    retry: false,
  })

  const plans = (data ?? []).filter((plan) => statusFilter === '' || plan.status === statusFilter)

  return (
    <MainLayout active="rescue">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">Rescue Operations</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Review rescue plans generated from emergencies and open each plan for approval or rejection.
            </p>
          </div>
          <Link
            href="/emergencies"
            className="inline-flex items-center justify-center rounded-lg border border-brand-600/40 bg-white/90 px-6 py-2.5 text-sm font-semibold text-brand-600 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
            View Emergencies
          </Link>
        </div>

        <section
          className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
          aria-label="Rescue plans list">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="m-0 text-base font-bold text-text-primary">Rescue Plans</h2>
            <div className="w-full sm:w-52">
              <Label
                htmlFor="rescue-plans-status-filter"
                className="mb-1.5 block text-xs leading-normal font-medium text-text-secondary">
                Status
              </Label>
              <Select
                id="rescue-plans-status-filter"
                value={statusFilter}
                onValueChange={(value) => setStatusFilter(value as RescuePlanStatus | '')}
                options={statusFilterOptions}
                className="bg-white"
              />
            </div>
          </div>

          {isPending ? (
            <StateBlock kind="loading" title="Loading rescue plans…" />
          ) : isError ? (
            <StateBlock
              kind="error"
              title={error instanceof Error ? error.message : 'Unable to load rescue plans.'}
              onRetry={() => void refetch()}
              retrying={isFetching}
            />
          ) : plans.length === 0 ? (
            <StateBlock
              kind="empty"
              title="No rescue plans found"
              description="Open an emergency and generate a rescue plan to see it here."
            />
          ) : (
            <div className="custom-scroll -mx-5 overflow-x-auto px-5">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                    <th className="pr-3 pb-3">Plan</th>
                    <th className="pr-3 pb-3">Truck</th>
                    <th className="pr-3 pb-3">Emergency</th>
                    <th className="pr-3 pb-3">Status</th>
                    <th className="pr-3 pb-3">Version</th>
                    <th className="pr-3 pb-3">Coverage</th>
                    <th className="pr-3 pb-3">Created</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {plans.map((plan) => {
                    const status = rescuePlanStatusMeta[plan.status]
                    return (
                      <tr key={plan.rescuePlanId} className="transition-colors hover:bg-slate-50/80">
                        <td className="py-3.5 pr-3 font-semibold text-text-primary">
                          {formatShortId(plan.rescuePlanId)}
                        </td>
                        <td className="py-3.5 pr-3 text-slate-600">{plan.truckNumber}</td>
                        <td className="py-3.5 pr-3 text-slate-600">{emergencyTypeLabels[plan.emergencyType]}</td>
                        <td className="py-3.5 pr-3">
                          <Badge label={status.label} tone={status.tone} />
                        </td>
                        <td className="py-3.5 pr-3 text-slate-600">v{plan.version}</td>
                        <td className="py-3.5 pr-3">
                          <Badge
                            label={plan.complete ? 'Complete' : 'Incomplete'}
                            tone={plan.complete ? 'success' : 'warning'}
                          />
                        </td>
                        <td className="py-3.5 pr-3 text-slate-600">{formatDateTime(plan.createdAt)}</td>
                        <td className="py-3.5">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <Link
                              href={`/emergencies/${plan.emergencyId}`}
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
                              Emergency
                            </Link>
                            <Link
                              href={`/rescue-plans/${plan.rescuePlanId}`}
                              className="inline-flex items-center justify-center rounded-lg border border-brand-600/40 bg-white/90 px-3 py-1.5 text-xs font-semibold text-brand-600 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
                              View Plan
                            </Link>
                          </div>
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
