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

  const cards: KpiCard[] = [
    {
      id: 'shipments',
      label: 'Total Shipments',
      value: overview.activeBookings.toLocaleString(),
      meta: 'Confirmed bookings',
      icon: 'box',
      tileClass: 'bg-brand-500 text-text-on-brand shadow-md shadow-brand-500/30',
      iconStrokeWidth: 1.9,
    },
    {
      id: 'trucks',
      label: 'Active Trucks',
      value: overview.totalTrucks.toLocaleString(),
      meta: `${overview.availableTrucks} available now`,
      icon: 'truck',
      tileClass: 'bg-accent-green text-text-on-brand shadow-md shadow-accent-green/30',
      iconStrokeWidth: 1.9,
    },
    {
      id: 'pallets',
      label: 'Allocated Pallets',
      value: (
        <>
          {overview.allocatedPallets.toLocaleString()}{' '}
          <span className="text-lg font-medium text-text-muted">/ {overview.totalPalletCapacity.toLocaleString()}</span>
        </>
      ),
      helper: `${utilization}% utilization`,
      icon: 'grid',
      tileClass: 'bg-accent-purple text-text-on-brand shadow-md shadow-accent-purple/30',
      iconStrokeWidth: 1.9,
    },
    {
      id: 'alerts',
      label: 'Active Alerts',
      value: overview.activeEmergencies.toLocaleString(),
      meta:
        overview.pendingRescuePlans > 0
          ? `${overview.pendingRescuePlans} pending rescue plan${overview.pendingRescuePlans === 1 ? '' : 's'}`
          : 'No pending rescue plans',
      icon: 'alert-triangle',
      tileClass: 'bg-accent-red text-text-on-brand shadow-md shadow-accent-red/30',
      iconStrokeWidth: 2,
    },
  ]

  return (
    <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key Performance Indicators">
      {cards.map((card) => (
        <article
          key={card.id}
          className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-surface p-5 shadow-card transition-shadow hover:shadow-md">
          <div className="flex items-start gap-3">
            <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-xl', card.tileClass)}>
              <Icon name={card.icon} size={20} strokeWidth={card.iconStrokeWidth} />
            </span>
            <div>
              <p className="text-xs font-medium text-text-secondary">{card.label}</p>
              <p className="mt-1 text-kpi leading-tight font-bold text-text-heading">{card.value}</p>
              {card.helper ? <p className="mt-1 text-xs font-medium text-brand-500">{card.helper}</p> : null}
            </div>
          </div>
          {card.meta ? <p className="shrink-0 self-end text-right text-xs text-text-muted">{card.meta}</p> : null}
        </article>
      ))}
    </section>
  )
}
