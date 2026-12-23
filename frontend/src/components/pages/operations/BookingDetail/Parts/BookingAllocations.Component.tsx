import Link from 'next/link'
import { Badge, Icon } from '@/components/atoms'
import { bookingAllocationStatusMeta } from '@/utils/Status.Utils'
import { cn } from '@/utils/ClassNames.Utils'
import type { BookingAllocationsProps } from '../BookingDetail.Types'
import { BookingSectionHeading } from './BookingSectionHeading.Component'

const SEGMENT_COLORS = ['bg-brand-500', 'bg-accent-purple', 'bg-sky-500', 'bg-accent-green', 'bg-amber-500']

export function BookingAllocations({ booking }: BookingAllocationsProps) {
  const palletLabel = `${booking.totalAllocated} pallet${booking.totalAllocated === 1 ? '' : 's'}`
  const distributedPallets = booking.allocations.reduce((sum, allocation) => sum + allocation.palletCount, 0)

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
        <>
          {distributedPallets > 0 ? (
            <div className="mb-4 rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50/90 to-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Allocation distribution
                </span>
                <span className="text-xs font-semibold text-slate-700 tabular-nums">
                  {distributedPallets} pallet{distributedPallets === 1 ? '' : 's'} · {booking.allocations.length} truck
                  {booking.allocations.length === 1 ? '' : 's'}
                </span>
              </div>
              <div
                role="img"
                aria-label={`Pallet allocation distribution across ${booking.allocations.length} truck${booking.allocations.length === 1 ? '' : 's'}`}
                className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-200/90">
                {booking.allocations.map((allocation, index) => (
                  <div
                    key={allocation.id}
                    title={`${allocation.truckNumber}: ${allocation.palletCount} pallets`}
                    className={cn(
                      'h-full border-r border-white/70 last:border-r-0',
                      SEGMENT_COLORS[index % SEGMENT_COLORS.length],
                    )}
                    style={{ width: `${(allocation.palletCount / distributedPallets) * 100}%` }}
                  />
                ))}
              </div>
              <ul className="mt-3 flex list-none flex-wrap gap-x-4 gap-y-1.5 p-0">
                {booking.allocations.map((allocation, index) => (
                  <li key={allocation.id} className="inline-flex items-center gap-1.5 text-xs">
                    <span
                      aria-hidden="true"
                      className={cn('size-2.5 shrink-0 rounded-full', SEGMENT_COLORS[index % SEGMENT_COLORS.length])}
                    />
                    <Link
                      href={`/trucks/${allocation.truckId}`}
                      className="font-semibold text-brand-700 hover:text-brand-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
                      {allocation.truckNumber}
                    </Link>
                    <span className="text-slate-400 tabular-nums">
                      {allocation.palletCount} pallet{allocation.palletCount === 1 ? '' : 's'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="custom-scroll overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full min-w-[420px] border-collapse text-left">
              <thead className="bg-surface-subtle">
                <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                  <th className="px-3.5 py-3">Truck</th>
                  <th className="px-3.5 py-3">Capacity (pallets)</th>
                  <th className="px-3.5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {booking.allocations.map((allocation) => {
                  const status = bookingAllocationStatusMeta[allocation.status]
                  return (
                    <tr key={allocation.id}>
                      <td className="px-3.5 py-3">
                        <Link
                          href={`/trucks/${allocation.truckId}`}
                          className="font-semibold text-brand-700 hover:text-brand-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
                          {allocation.truckNumber}
                        </Link>
                      </td>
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
        </>
      )}
    </section>
  )
}
