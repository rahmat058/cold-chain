import { Icon, type IconName } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { DashboardKpiRowProps } from '../Dashboard.Types'

interface KpiCard {
  id: string
  label: string
  value: number
  helper: string
  icon: IconName
  tone: 'brand' | 'success' | 'danger'
}

const toneClasses: Record<KpiCard['tone'], { badge: string; value: string }> = {
  brand: { badge: 'bg-brand-50 text-brand-600', value: 'text-text-primary' },
  success: { badge: 'bg-success/10 text-success', value: 'text-text-primary' },
  danger: { badge: 'bg-danger/10 text-danger', value: 'text-danger' },
}

export function DashboardKpiRow({ overview }: DashboardKpiRowProps) {
  const utilization =
    overview.totalPalletCapacity > 0 ? Math.round((overview.allocatedPallets / overview.totalPalletCapacity) * 100) : 0

  const cards: KpiCard[] = [
    {
      id: 'shipments',
      label: 'Active Shipments',
      value: overview.activeBookings,
      helper: 'Confirmed bookings in the system',
      icon: 'box',
      tone: 'brand',
    },
    {
      id: 'slots',
      label: 'Available Pallet Slots',
      value: overview.availablePallets,
      helper: `${utilization}% utilized of ${overview.totalPalletCapacity} pallets`,
      icon: 'layers',
      tone: 'brand',
    },
    {
      id: 'trucks',
      label: 'Active Trucks',
      value: overview.totalTrucks,
      helper: `${overview.availableTrucks} available now`,
      icon: 'truck',
      tone: 'brand',
    },
    {
      id: 'alerts',
      label: 'Temperature Alerts',
      value: overview.activeEmergencies,
      helper: `${overview.pendingRescuePlans} pending rescue plans`,
      icon: 'alert-triangle',
      tone: overview.activeEmergencies > 0 ? 'danger' : 'success',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <article
          key={card.id}
          className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <p className="m-0 text-md font-medium text-text-secondary">{card.label}</p>
            <span
              className={cn(
                'inline-flex size-10 shrink-0 items-center justify-center rounded-full',
                toneClasses[card.tone].badge,
              )}>
              <Icon name={card.icon} size={20} />
            </span>
          </div>
          <p className={cn('m-0 text-display leading-tight font-bold', toneClasses[card.tone].value)}>
            {card.value.toLocaleString()}
          </p>
          <p className="m-0 text-sm text-text-secondary">{card.helper}</p>
        </article>
      ))}
    </div>
  )
}
