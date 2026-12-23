import type { ReactNode } from 'react'
import { Icon, type IconName } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { DashboardKpiRowProps } from '../Dashboard.Types'

interface KpiCard {
  id: string
  label: string
  value: ReactNode
  helper?: string
  meta?: string
  icon: IconName
  tileClass: string
  iconStrokeWidth?: number
}

export function DashboardKpiRow({ overview }: DashboardKpiRowProps) {
  const utilization =
    overview.totalPalletCapacity > 0 ? Math.round((overview.allocatedPallets / overview.totalPalletCapacity) * 100) : 0
  const pendingLabel = `${overview.pendingRescuePlans} pending rescue plan${overview.pendingRescuePlans === 1 ? '' : 's'}`

  const cards: KpiCard[] = [
    {
      id: 'shipments',
      label: 'Total Shipments',
      value: overview.activeBookings.toLocaleString(),
      meta: 'Confirmed bookings',
      icon: 'box',
      tileClass: 'bg-brand-500 shadow-tile-brand',
      iconStrokeWidth: 1.9,
    },
    {
      id: 'trucks',
      label: 'Active Trucks',
      value: overview.totalTrucks.toLocaleString(),
      meta: `${overview.availableTrucks} available now`,
      icon: 'truck',
      tileClass: 'bg-accent-green shadow-tile-green',
      iconStrokeWidth: 1.9,
    },
    {
      id: 'pallets',
      label: 'Allocated capacity (pallets)',
      value: (
        <>
          {overview.allocatedPallets.toLocaleString()}{' '}
          <span className="text-base font-medium text-slate-400">
            / {overview.totalPalletCapacity.toLocaleString()}
          </span>
        </>
      ),
      helper: `${utilization}% utilization`,
      icon: 'grid',
      tileClass: 'bg-accent-purple shadow-tile-purple',
      iconStrokeWidth: 1.9,
    },
    {
      id: 'alerts',
      label: 'Active Alerts',
      value: overview.activeEmergencies.toLocaleString(),
      meta: pendingLabel,
      icon: 'alert-triangle',
      tileClass: 'bg-accent-red shadow-tile-red',
      iconStrokeWidth: 2,
    },
  ]

  return (
    <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key Performance Indicators">
      {cards.map((card) => (
        <article
          key={card.id}
          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card transition-shadow hover:shadow-card-hover">
          <div className="flex items-start gap-3.5">
            <span
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white',
                card.tileClass,
              )}>
              <Icon name={card.icon} size={20} strokeWidth={card.iconStrokeWidth} />
            </span>
            <div>
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className="mt-0.5 text-[28px] leading-tight font-bold text-text-primary">{card.value}</p>
              {card.helper ? <p className="mt-0.5 text-xs font-medium text-brand-500">{card.helper}</p> : null}
            </div>
          </div>
          {card.meta ? (
            <div className="shrink-0 self-end text-right">
              <p className="text-2xs text-text-muted">{card.meta}</p>
            </div>
          ) : null}
        </article>
      ))}
    </section>
  )
}
