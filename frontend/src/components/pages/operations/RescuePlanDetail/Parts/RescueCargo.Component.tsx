import { Badge, Icon } from '@/components/atoms'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/molecules'
import type { AffectedShipmentSnapshot } from '@/services/rescue'
import { formatTemperatureRange } from '@/utils/Format.Utils'
import { rescueAllocationStatusMeta } from '@/utils/Status.Utils'
import type { BadgeTone } from '@/components/atoms'
import type { RescueCargoProps } from '../RescuePlanDetail.Types'
import { RescueSectionHeading } from './RescueSectionHeading.Component'

function shipmentCoverageMeta(
  shipment: AffectedShipmentSnapshot,
  coveredPallets: number,
): { label: string; tone: BadgeTone } {
  if (coveredPallets <= 0) return { label: 'Uncovered', tone: 'danger' }
  if (coveredPallets >= shipment.affectedPallets) return { label: 'Covered', tone: 'success' }
  return { label: 'Partial', tone: 'warning' }
}

export function RescueCargo({ shipments, allocations }: RescueCargoProps) {
  const allocatedByShipment = new Map<string, number>()
  for (const allocation of allocations) {
    allocatedByShipment.set(
      allocation.shipmentId,
      (allocatedByShipment.get(allocation.shipmentId) ?? 0) + allocation.palletCount,
    )
  }

  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="cargo-coverage-title">
      <RescueSectionHeading
        icon={<Icon name="box" size={18} strokeWidth={1.9} />}
        title="Cargo coverage"
        titleId="cargo-coverage-title"
        description="Affected shipments on the distressed truck and how the planner proposes to reallocate their pallets."
        action={<Badge label={`${allocations.length} allocation${allocations.length === 1 ? '' : 's'}`} tone="info" />}
      />

      <h3 className="m-0 text-xs font-semibold tracking-wide text-slate-400 uppercase">Affected shipments</h3>
      {shipments.length === 0 ? (
        <p className="mt-2.5 mb-0 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-500">
          No affected shipments were recorded for this plan.
        </p>
      ) : (
        <div className="custom-scroll mt-2.5 overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead className="bg-surface-subtle">
              <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                <th className="px-3.5 py-3">Shipment</th>
                <th className="px-3.5 py-3">Affected capacity (pallets)</th>
                <th className="px-3.5 py-3">Required temperature range</th>
                <th className="px-3.5 py-3">Proposed coverage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {shipments.map((shipment) => {
                const covered = allocatedByShipment.get(shipment.shipmentId) ?? 0
                const coverage = shipmentCoverageMeta(shipment, covered)
                return (
                  <tr key={shipment.shipmentId}>
                    <td className="px-3.5 py-3 font-semibold text-text-primary">{shipment.shipmentReference}</td>
                    <td className="px-3.5 py-3 text-slate-600 tabular-nums">{shipment.affectedPallets}</td>
                    <td className="px-3.5 py-3 text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="thermometer" size={14} strokeWidth={1.9} className="text-brand-500" />
                        {formatTemperatureRange(shipment.requiredMinTemp, shipment.requiredMaxTemp)}
                      </span>
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge label={coverage.label} tone={coverage.tone} />
                        <span className="text-2xs text-slate-500 tabular-nums">
                          {covered} / {shipment.affectedPallets} pallets
                        </span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-5 border-t border-slate-100 pt-4">
        <h3 className="m-0 text-xs font-semibold tracking-wide text-slate-400 uppercase">Proposed allocations</h3>
        {allocations.length === 0 ? (
          <Empty className="mt-2.5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-7">
            <EmptyHeader>
              <EmptyMedia className="mb-1 flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-accent-red text-white shadow-soft">
                <Icon name="layers" size={22} strokeWidth={2} />
              </EmptyMedia>
              <EmptyTitle>This plan has no proposed allocations</EmptyTitle>
              <EmptyDescription>The planner could not assign any affected pallets to a rescue truck.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="custom-scroll mt-2.5 overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead className="bg-surface-subtle">
                <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                  <th className="px-3.5 py-3">Rescue truck</th>
                  <th className="px-3.5 py-3">Shipment</th>
                  <th className="px-3.5 py-3">Capacity (pallets)</th>
                  <th className="px-3.5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {allocations.map((allocation) => {
                  const status = rescueAllocationStatusMeta[allocation.status]
                  return (
                    <tr key={allocation.id}>
                      <td className="px-3.5 py-3 font-semibold text-text-primary">{allocation.truckNumber}</td>
                      <td className="px-3.5 py-3 text-slate-600">{allocation.shipmentReference}</td>
                      <td className="px-3.5 py-3 font-semibold text-slate-700 tabular-nums">
                        {allocation.palletCount}
                      </td>
                      <td className="px-3.5 py-3">
                        <Badge label={status.label} tone={status.tone} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
