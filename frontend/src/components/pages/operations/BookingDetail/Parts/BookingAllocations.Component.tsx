import { Badge, Icon } from '@/components/atoms'
import { bookingAllocationStatusMeta } from '@/utils/Status.Utils'
import type { BookingAllocationsProps } from '../BookingDetail.Types'
import { BookingSectionHeading } from './BookingSectionHeading.Component'

export function BookingAllocations({ booking }: BookingAllocationsProps) {
  const palletLabel = `${booking.totalAllocated} pallet${booking.totalAllocated === 1 ? '' : 's'}`

  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="truck-allocations-title">
      <BookingSectionHeading
        icon={<Icon name="truck" size={18} strokeWidth={1.9} />}
        title="Truck allocations"
        titleId="truck-allocations-title"
        description="Pallet slots assigned across eligible trucks for this shipment."
        action={<Badge label={palletLabel} tone="info" />}
      />

      {booking.allocations.length === 0 ? (
        <p className="m-0 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-500">
          No truck allocations are recorded for this booking.
        </p>
      ) : (
        <div className="custom-scroll overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full min-w-[420px] border-collapse text-left">
            <thead className="bg-surface-subtle">
              <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                <th className="px-3.5 py-3">Truck</th>
                <th className="px-3.5 py-3">Pallet count</th>
                <th className="px-3.5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {booking.allocations.map((allocation) => {
                const status = bookingAllocationStatusMeta[allocation.status]
                return (
                  <tr key={allocation.id}>
                    <td className="px-3.5 py-3 font-semibold text-text-primary">{allocation.truckNumber}</td>
                    <td className="px-3.5 py-3 font-semibold text-slate-700 tabular-nums">{allocation.palletCount}</td>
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
    </section>
  )
}
