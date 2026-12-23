import { Badge, Icon } from '@/components/atoms'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/molecules'
import { formatTemperatureRange } from '@/utils/Format.Utils'
import type { EmergencyCargoProps } from '../EmergencyDetail.Types'
import { EmergencySectionHeading } from './EmergencySectionHeading.Component'

export function EmergencyCargo({ shipments }: EmergencyCargoProps) {
  const totalPallets = shipments.reduce((sum, shipment) => sum + shipment.affectedPallets, 0)

  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="affected-cargo-title">
      <EmergencySectionHeading
        icon={<Icon name="box" size={18} strokeWidth={1.9} />}
        title="Affected cargo"
        titleId="affected-cargo-title"
        description="Active shipments loaded on the distressed truck when the emergency was reported."
        action={<Badge label={`${totalPallets} pallet${totalPallets === 1 ? '' : 's'}`} tone="info" />}
      />

      {shipments.length === 0 ? (
        <Empty className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-9">
          <EmptyHeader>
            <EmptyMedia className="mb-1 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-purple text-white shadow-tile-brand">
              <Icon name="box" size={26} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>No active cargo is affected</EmptyTitle>
            <EmptyDescription>
              This truck has no active shipment allocations at the time of this emergency.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="custom-scroll overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <thead className="bg-surface-subtle">
              <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                <th className="px-3.5 py-3">Shipment</th>
                <th className="px-3.5 py-3">Affected capacity (pallets)</th>
                <th className="px-3.5 py-3">Required temperature range</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {shipments.map((shipment) => (
                <tr key={shipment.shipmentId}>
                  <td className="px-3.5 py-3 font-semibold text-text-primary">{shipment.shipmentReference}</td>
                  <td className="px-3.5 py-3 font-semibold text-slate-700 tabular-nums">{shipment.affectedPallets}</td>
                  <td className="px-3.5 py-3 text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon name="thermometer" size={14} strokeWidth={1.9} className="text-brand-500" />
                      {formatTemperatureRange(shipment.requiredMinTemp, shipment.requiredMaxTemp)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
