import { Badge, Icon, Skeleton, type IconName } from '@/components/atoms'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, StateBlock } from '@/components/molecules'
import type { TruckSlotStatus } from '@/services/trucks'
import { truckSlotAllocationTypeLabels, truckSlotStatusMeta } from '@/utils/Status.Utils'
import { cn } from '@/utils/ClassNames.Utils'
import type { TruckSlotsProps } from '../TruckDetail.Types'
import { TruckSectionHeading } from './TruckSectionHeading.Component'

const SLOT_STATUS_STYLES: Record<TruckSlotStatus, string> = {
  AVAILABLE: 'border-emerald-200/80 bg-emerald-50/60',
  OCCUPIED: 'border-sky-200/80 bg-sky-50/60',
  RESERVED: 'border-amber-200/80 bg-amber-50/60',
}

const SLOT_STATUS_ICONS: Record<TruckSlotStatus, IconName> = {
  AVAILABLE: 'circle-check',
  OCCUPIED: 'box',
  RESERVED: 'clock',
}

const SLOT_LOADING_PLACEHOLDERS = ['slot-1', 'slot-2', 'slot-3', 'slot-4', 'slot-5', 'slot-6']

export function TruckSlots({ data, isPending, isError, error, isFetching, onRetry }: TruckSlotsProps) {
  const heading = (
    <TruckSectionHeading
      icon={<Icon name="grid" size={18} strokeWidth={1.9} />}
      title="Truck slots"
      titleId="truck-slots-title"
      description="Derived slot map from active booking allocations and rescue holds — never a stored field."
      action={
        data ? (
          <Badge
            label={`${data.availablePallets} of ${data.totalCapacity} available`}
            tone={data.availablePallets > 0 ? 'success' : 'warning'}
          />
        ) : null
      }
    />
  )

  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="truck-slots-title">
      {heading}

      {isPending ? (
        <div aria-busy="true" aria-live="polite" className="space-y-3">
          <span role="status" className="sr-only">
            Loading truck slots…
          </span>
          <div className="grid grid-cols-3 gap-3">
            {['total', 'allocated', 'available'].map((stat) => (
              <div key={stat} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="mt-2 h-6 w-12" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {SLOT_LOADING_PLACEHOLDERS.map((slot) => (
              <div key={slot} className="rounded-xl border border-slate-100 p-3.5">
                <Skeleton className="h-3 w-14" />
                <Skeleton className="mt-2 h-5 w-20 rounded-full" />
                <Skeleton className="mt-2 h-3 w-24" />
              </div>
            ))}
          </div>
        </div>
      ) : isError ? (
        <StateBlock
          kind="error"
          title={error instanceof Error ? error.message : 'Unable to load truck slots.'}
          onRetry={onRetry}
          retrying={isFetching}
        />
      ) : !data || data.slots.length === 0 ? (
        <Empty className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-9">
          <EmptyHeader>
            <EmptyMedia className="mb-1 flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-purple text-white shadow-soft">
              <Icon name="grid" size={22} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>No slots to display</EmptyTitle>
            <EmptyDescription>
              This truck has no configured pallet slots. Update its total capacity to generate the derived slot map.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
              <dt className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">
                Total capacity (pallets)
              </dt>
              <dd className="mt-1 mb-0 text-xl leading-none font-bold text-text-primary tabular-nums">
                {data.totalCapacity}
              </dd>
            </div>
            <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3.5">
              <dt className="m-0 text-2xs font-semibold tracking-wide text-sky-700/75 uppercase">
                Allocated capacity (pallets)
              </dt>
              <dd className="mt-1 mb-0 text-xl leading-none font-bold text-text-primary tabular-nums">
                {data.allocatedPallets}
              </dd>
            </div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3.5">
              <dt className="m-0 text-2xs font-semibold tracking-wide text-emerald-700/75 uppercase">
                Available capacity (pallets)
              </dt>
              <dd className="mt-1 mb-0 text-xl leading-none font-bold text-text-primary tabular-nums">
                {data.availablePallets}
              </dd>
            </div>
          </dl>

          <ol
            className="mt-4 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 lg:grid-cols-4"
            aria-label="Truck slots">
            {data.slots.map((slot) => {
              const status = truckSlotStatusMeta[slot.status]
              return (
                <li
                  key={slot.id}
                  className={cn(
                    'flex flex-col gap-2 rounded-xl border p-3.5 transition-colors',
                    SLOT_STATUS_STYLES[slot.status],
                  )}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-2xs font-semibold tracking-wide text-slate-500 uppercase">
                      Slot {slot.slotNumber}
                    </span>
                    <span
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-lg text-white shadow-soft',
                        slot.status === 'AVAILABLE'
                          ? 'bg-accent-green'
                          : slot.status === 'OCCUPIED'
                            ? 'bg-brand-500'
                            : 'bg-amber-500',
                      )}>
                      <Icon name={SLOT_STATUS_ICONS[slot.status]} size={14} strokeWidth={2} />
                    </span>
                  </div>
                  <Badge label={status.label} tone={status.tone} className="self-start" />
                  {slot.shipmentReference && slot.allocationType ? (
                    <p className="m-0 truncate text-xs font-medium text-slate-600" title={slot.shipmentReference}>
                      {slot.shipmentReference} · {truckSlotAllocationTypeLabels[slot.allocationType]}
                    </p>
                  ) : (
                    <p className="m-0 text-xs text-slate-500">Open slot</p>
                  )}
                </li>
              )
            })}
          </ol>
        </>
      )}
    </section>
  )
}
