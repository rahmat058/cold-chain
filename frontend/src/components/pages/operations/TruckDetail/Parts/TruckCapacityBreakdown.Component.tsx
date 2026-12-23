import { Badge, Icon, type IconName } from '@/components/atoms'
import { truckStatusMeta } from '@/utils/Status.Utils'
import { cn } from '@/utils/ClassNames.Utils'
import type { TruckCapacityBreakdownProps } from '../TruckDetail.Types'
import { TruckSectionHeading } from './TruckSectionHeading.Component'

export function TruckCapacityBreakdown({ truck }: TruckCapacityBreakdownProps) {
  const status = truckStatusMeta[truck.status]
  const utilization = truck.totalCapacity > 0 ? Math.round((truck.allocatedPallets / truck.totalCapacity) * 100) : 0
  const clampedUtilization = Math.max(0, Math.min(100, utilization))
  const tone = utilization >= 100 ? 'danger' : utilization >= 75 ? 'warning' : 'info'
  const barClassName = utilization >= 100 ? 'bg-rose-500' : utilization >= 75 ? 'bg-amber-500' : 'bg-brand-500'

  const note: { className: string; iconClassName: string; icon: IconName; text: string } =
    truck.availablePallets === 0
      ? {
          className: 'border-amber-200 bg-amber-50 text-amber-800',
          iconClassName: 'text-amber-600',
          icon: 'alert-triangle',
          text: 'This truck is fully allocated. Release or transfer capacity before new bookings or rescue plans can use it.',
        }
      : truck.status !== 'AVAILABLE'
        ? {
            className: 'border-slate-200 bg-slate-50 text-slate-700',
            iconClassName: 'text-slate-500',
            icon: 'info',
            text: `Status is ${status.label}. Set the truck to Available before assigning new bookings or rescue candidates.`,
          }
        : {
            className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
            iconClassName: 'text-emerald-600',
            icon: 'circle-check',
            text: `This truck can accept up to ${truck.availablePallets} more pallet${truck.availablePallets === 1 ? '' : 's'} across bookings or rescue proposals.`,
          }

  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="capacity-breakdown-title">
      <TruckSectionHeading
        icon={<Icon name="layers" size={18} strokeWidth={1.9} />}
        title="Capacity breakdown"
        titleId="capacity-breakdown-title"
        description="Derived from active booking allocations and rescue reservations, never a stored field."
        action={<Badge label={`${utilization}% utilized`} tone={tone} />}
      />

      <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50/90 to-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">
              Allocated capacity (pallets)
            </p>
            <p className="mt-1 mb-0 flex items-baseline gap-1.5 text-3xl leading-none font-bold text-text-primary tabular-nums">
              {truck.allocatedPallets}
              <span className="text-base font-semibold text-slate-400">/ {truck.totalCapacity} pallets</span>
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">
              Remaining capacity (pallets)
            </p>
            <p className="mt-1 mb-0 text-xl leading-none font-bold text-text-primary tabular-nums">
              {truck.availablePallets}{' '}
              <span className="text-xs font-semibold text-slate-400">
                pallet{truck.availablePallets === 1 ? '' : 's'}
              </span>
            </p>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label={`Capacity utilization for ${truck.truckNumber}`}
          aria-valuemin={0}
          aria-valuemax={Math.max(truck.totalCapacity, truck.allocatedPallets, 1)}
          aria-valuenow={truck.allocatedPallets}
          className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-200/90">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-500 motion-reduce:transition-none',
              barClassName,
            )}
            style={{ width: `${clampedUtilization}%` }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className={cn('size-2.5 rounded-full', barClassName)} aria-hidden="true" />
            Allocated capacity (pallets){' '}
            <span className="font-semibold text-text-primary tabular-nums">{truck.allocatedPallets}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-slate-300" aria-hidden="true" />
            Available capacity (pallets){' '}
            <span className="font-semibold text-text-primary tabular-nums">{truck.availablePallets}</span>
          </span>
        </div>
      </div>

      <p
        className={cn(
          'mt-4 mb-0 flex items-start gap-2 rounded-xl border px-3.5 py-3 text-xs leading-relaxed font-medium',
          note.className,
        )}
        role="note">
        <Icon name={note.icon} size={15} strokeWidth={2} className={cn('mt-0.5 shrink-0', note.iconClassName)} />
        <span>{note.text}</span>
      </p>
    </section>
  )
}
