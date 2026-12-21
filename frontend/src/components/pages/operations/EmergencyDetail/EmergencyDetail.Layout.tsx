'use client'

import Link from 'next/link'
import { Icon } from '@/components/atoms'
import { StateBlock } from '@/components/molecules'
import { ConfirmDialog, MainLayout } from '@/components/templates'
import { useDeleteRescuePlan } from '@/hooks/useDeleteRescuePlan'
import { useEmergencyDetail } from '@/hooks/useEmergencyDetail'
import { formatShortId } from '@/utils/Format.Utils'
import { EmergencyCargo } from './Parts/EmergencyCargo.Component'
import { EmergencyDetailHeader } from './Parts/EmergencyDetailHeader.Component'
import { EmergencyDetailSkeleton } from './Parts/EmergencyDetailSkeleton.Component'
import { EmergencyPlans } from './Parts/EmergencyPlans.Component'
import { EmergencyReportDetails } from './Parts/EmergencyReportDetails.Component'
import { EmergencyRescuePanel } from './Parts/EmergencyRescuePanel.Component'
import type { EmergencyDetailProps } from './EmergencyDetail.Types'

export function EmergencyDetail({ emergencyId }: EmergencyDetailProps) {
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
    generatedPlanId,
    generateError,
    isGenerating,
    generateRescuePlan,
    isHighlighted,
  } = useEmergencyDetail(emergencyId)
  const planDelete = useDeleteRescuePlan()

  if (isPending) {
    return (
      <MainLayout active="emergencies">
        <EmergencyDetailSkeleton />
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

  return (
    <MainLayout active="emergencies">
      <div className="space-y-5">
        <EmergencyDetailHeader emergency={data} highlighted={isHighlighted} />

        {generatedPlanId ? (
          <div
            className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 shadow-soft sm:flex-row sm:items-center sm:justify-between"
            role="status">
            <p className="m-0 flex items-start gap-2.5 text-sm font-medium text-emerald-800">
              <Icon name="circle-check" size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-emerald-600" />
              <span>Rescue plan generated.</span>
            </p>
            <Link
              href={`/rescue-plans/${generatedPlanId}`}
              className="inline-flex items-center justify-center gap-1.5 self-start rounded-lg border border-emerald-600/30 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-700 shadow-soft transition-colors hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:self-auto">
              Open rescue plan
              <Icon name="arrow-right" size={14} strokeWidth={2} />
            </Link>
          </div>
        ) : null}

        {generateError ? (
          <p
            className="m-0 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-medium text-rose-700 shadow-soft"
            role="alert">
            <Icon name="octagon-x" size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-rose-600" />
            <span>{generateError}</span>
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <EmergencyRescuePanel
            className="xl:sticky xl:top-6 xl:order-2 xl:col-span-4 xl:self-start"
            emergency={data}
            isGenerating={isGenerating}
            onGenerate={generateRescuePlan}
          />
          <div className="space-y-5 xl:order-1 xl:col-span-8">
            <EmergencyReportDetails emergency={data} />
            <EmergencyCargo shipments={data.affectedShipments} />
            <EmergencyPlans
              plans={data.rescuePlans}
              onDeletePlan={(plan) =>
                planDelete.requestDelete({
                  rescuePlanId: plan.rescuePlanId,
                  label: `${formatShortId(plan.rescuePlanId)} for ${data.truckNumber}`,
                })
              }
            />
          </div>
        </div>

        <ConfirmDialog
          open={planDelete.deleteTarget !== null}
          title={
            planDelete.deleteTarget ? `Delete rescue plan ${planDelete.deleteTarget.label}?` : 'Delete rescue plan?'
          }
          description={
            planDelete.deleteTarget
              ? `Deleting rescue plan ${planDelete.deleteTarget.label} removes its proposed candidates and allocations from this emergency. Audit history is kept. This action cannot be undone.`
              : ''
          }
          confirmLabel="Delete rescue plan"
          pending={planDelete.isDeleting}
          error={planDelete.deleteError}
          onConfirm={planDelete.confirmDelete}
          onClose={planDelete.dismissDelete}
        />
      </div>
    </MainLayout>
  )
}
