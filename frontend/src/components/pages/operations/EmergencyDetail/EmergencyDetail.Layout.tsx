'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Badge, Button, Icon, LinkButton, Tooltip, TooltipContent, TooltipTrigger } from '@/components/atoms'
import { StateBlock } from '@/components/molecules'
import { MainLayout } from '@/components/templates'
import { getEmergency } from '@/services/emergencies'
import { generatePlan } from '@/services/rescue'
import { formatDateTime, formatTemperatureRange, formatShortId } from '@/utils/Format.Utils'
import {
  emergencySeverityMeta,
  emergencyStatusMeta,
  emergencyTypeLabels,
  rescuePlanStatusMeta,
} from '@/utils/Status.Utils'
import type { EmergencyDetailProps } from './EmergencyDetail.Types'

export function EmergencyDetail({ emergencyId }: EmergencyDetailProps) {
  const queryClient = useQueryClient()
  const [generatedPlanId, setGeneratedPlanId] = useState<string | null>(null)
  const [generateError, setGenerateError] = useState<string | null>(null)

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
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
    },
  })

  if (isPending) {
    return (
      <MainLayout active="emergencies">
        <StateBlock kind="loading" title="Loading emergency…" />
      </MainLayout>
    )
  }

  if (isError || !data) {
    return (
      <MainLayout active="emergencies">
        <StateBlock
          kind="error"
          title={error instanceof Error ? error.message : 'Unable to load the emergency.'}
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      </MainLayout>
    )
  }

  const status = emergencyStatusMeta[data.status]
  const severity = emergencySeverityMeta[data.severity]

  return (
    <MainLayout active="emergencies">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/emergencies"
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline">
              ← Back to emergencies
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">Emergency {data.truckNumber}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {emergencyTypeLabels[data.type]} · reported {formatDateTime(data.createdAt)}
            </p>
          </div>
          <Button onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending}>
            <Icon name="shield-plus" size={16} strokeWidth={2} />
            {generateMutation.isPending ? 'Generating…' : 'Generate Rescue Plan'}
          </Button>
        </div>

        {generatedPlanId ? (
          <p
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
            role="status">
            Rescue plan generated.{' '}
            <Link href={`/rescue-plans/${generatedPlanId}`} className="font-semibold underline">
              Open rescue plan
            </Link>
          </p>
        ) : null}

        {generateError ? (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
            {generateError}
          </p>
        ) : null}

        <section
          className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
          aria-label="Emergency summary">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-2xs font-medium tracking-wide text-slate-400 uppercase">Truck</p>
              <p className="mt-1 text-sm font-semibold text-text-primary">{data.truckNumber}</p>
            </div>
            <div>
              <p className="text-2xs font-medium tracking-wide text-slate-400 uppercase">Type</p>
              <p className="mt-1 text-sm font-semibold text-text-primary">{emergencyTypeLabels[data.type]}</p>
            </div>
            <div>
              <p className="text-2xs font-medium tracking-wide text-slate-400 uppercase">Severity</p>
              <div className="mt-1">
                <Badge label={severity.label} tone={severity.tone} />
              </div>
            </div>
            <div>
              <p className="text-2xs font-medium tracking-wide text-slate-400 uppercase">Status</p>
              <div className="mt-1">
                <Badge label={status.label} tone={status.tone} />
              </div>
            </div>
            <div>
              <p className="text-2xs font-medium tracking-wide text-slate-400 uppercase">Observed temp</p>
              <p className="mt-1 text-sm font-semibold text-text-primary">
                {data.observedTemp === null ? '—' : `${data.observedTemp}°C`}
              </p>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <p className="text-2xs font-medium tracking-wide text-slate-400 uppercase">Description</p>
              <p className="mt-1 text-sm text-slate-600">{data.description}</p>
            </div>
          </div>
        </section>

        <section
          className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
          aria-labelledby="affected-cargo-title">
          <h2 id="affected-cargo-title" className="mb-4 text-base font-bold text-text-primary">
            Affected Cargo
          </h2>
          {data.affectedShipments.length === 0 ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
              No active cargo is affected by this emergency.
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
                  {data.affectedShipments.map((shipment) => (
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
          aria-labelledby="rescue-plan-history-title">
          <h2 id="rescue-plan-history-title" className="mb-4 text-base font-bold text-text-primary">
            Rescue Plans
          </h2>
          {data.rescuePlans.length === 0 ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
              No rescue plans yet. Generate a plan to find eligible rescue trucks.
            </p>
          ) : (
            <div className="custom-scroll -mx-5 overflow-x-auto px-5">
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                    <th className="pr-3 pb-3">Plan</th>
                    <th className="pr-3 pb-3">Status</th>
                    <th className="pr-3 pb-3">Version</th>
                    <th className="pr-3 pb-3">Planner</th>
                    <th className="pr-3 pb-3">Coverage</th>
                    <th className="pr-3 pb-3">Created</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {data.rescuePlans.map((plan) => {
                    const planStatus = rescuePlanStatusMeta[plan.status]
                    return (
                      <tr key={plan.rescuePlanId} className="transition-colors hover:bg-slate-50/80">
                        <td className="py-3.5 pr-3 font-semibold text-text-primary">
                          {formatShortId(plan.rescuePlanId)}
                        </td>
                        <td className="py-3.5 pr-3">
                          <Badge label={planStatus.label} tone={planStatus.tone} />
                        </td>
                        <td className="py-3.5 pr-3 text-slate-600">v{plan.version}</td>
                        <td className="py-3.5 pr-3 text-slate-600">{plan.plannerVersion}</td>
                        <td className="py-3.5 pr-3">
                          <Badge
                            label={plan.complete ? 'Complete' : 'Incomplete'}
                            tone={plan.complete ? 'success' : 'warning'}
                          />
                        </td>
                        <td className="py-3.5 pr-3 text-slate-600">{formatDateTime(plan.createdAt)}</td>
                        <td className="py-3.5 text-right">
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <LinkButton
                                  href={`/rescue-plans/${plan.rescuePlanId}`}
                                  variant="outline"
                                  size="icon-sm"
                                  aria-label={`View plan ${formatShortId(plan.rescuePlanId)}`}>
                                  <Icon name="clipboard" size={15} strokeWidth={2} />
                                </LinkButton>
                              }
                            />
                            <TooltipContent>View plan</TooltipContent>
                          </Tooltip>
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
