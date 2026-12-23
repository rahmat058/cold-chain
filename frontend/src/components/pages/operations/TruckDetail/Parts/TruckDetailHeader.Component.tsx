import { useEffect, useRef } from 'react'
import { Badge, Icon, LinkButton, type IconName } from '@/components/atoms'
import type { TruckStatus } from '@/services/trucks'
import type { StatusTone } from '@/utils/Status.Utils'
import { truckStatusMeta } from '@/utils/Status.Utils'
import { formatShortId, formatTemperatureRange } from '@/utils/Format.Utils'
import { cn } from '@/utils/ClassNames.Utils'
import type { TruckDetailHeaderProps } from '../TruckDetail.Types'

const STATUS_ICONS: Record<TruckStatus, IconName> = {
  AVAILABLE: 'circle-check',
  IN_TRANSIT: 'truck',
  MAINTENANCE: 'alert-triangle',
  OUT_OF_SERVICE: 'octagon-x',
}

const TONE_TILE_STYLES: Record<StatusTone, { card: string; tile: string; label: string }> = {
  neutral: {
    card: 'border-slate-200 bg-gradient-to-br from-slate-100 to-white',
    tile: 'bg-slate-500 shadow-soft',
    label: 'text-slate-600',
  },
  info: {
    card: 'border-sky-200/70 bg-gradient-to-br from-sky-50 to-white',
    tile: 'bg-sky-500 shadow-soft',
    label: 'text-sky-700/80',
  },
  warning: {
    card: 'border-amber-200/70 bg-gradient-to-br from-amber-50 to-white',
    tile: 'bg-amber-500 shadow-soft',
    label: 'text-amber-700/80',
  },
  success: {
    card: 'border-emerald-200/70 bg-gradient-to-br from-emerald-50 to-white',
    tile: 'bg-accent-green shadow-tile-green',
    label: 'text-emerald-700/80',
  },
  danger: {
    card: 'border-rose-200/70 bg-gradient-to-br from-rose-50 to-white',
    tile: 'bg-rose-500 shadow-tile-red',
    label: 'text-rose-700/80',
  },
}

export function TruckDetailHeader({ truck, highlighted = false }: TruckDetailHeaderProps) {
  const headerRef = useRef<HTMLElement>(null)
  const status = truckStatusMeta[truck.status]
  const utilization = truck.totalCapacity > 0 ? Math.round((truck.allocatedPallets / truck.totalCapacity) * 100) : 0
  const utilizationTone: StatusTone = utilization >= 100 ? 'danger' : utilization >= 75 ? 'warning' : 'info'
  const availableTone: StatusTone = truck.availablePallets > 0 ? 'success' : 'danger'
  const availableStyles = TONE_TILE_STYLES[availableTone]
  const routeLabel = truck.origin && truck.destination ? `${truck.origin} → ${truck.destination}` : null
  const coordinatesLabel =
    typeof truck.latitude === 'number' && typeof truck.longitude === 'number'
      ? `${truck.latitude.toFixed(4)}, ${truck.longitude.toFixed(4)}`
      : null
  const firstZone = truck.temperatureZones[0]
  const zoneSummary =
    truck.temperatureZones.length === 0
      ? 'No zones configured'
      : truck.temperatureZones.length === 1 && firstZone
        ? formatTemperatureRange(firstZone.minTemp, firstZone.maxTemp)
        : `${truck.temperatureZones.length} ranges configured`

  useEffect(() => {
    if (!highlighted || !headerRef.current) return
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    headerRef.current.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' })
  }, [highlighted])

  return (
    <header
      ref={headerRef}
      data-highlighted={highlighted ? 'true' : undefined}
      className={cn(
        'overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card',
        highlighted && 'ring-2 ring-brand-400 ring-offset-2 ring-offset-canvas',
      )}>
      <div className="relative overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-brand-600 px-5 py-5 text-white sm:px-6 sm:py-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-brand-400/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/4 size-56 rounded-full bg-accent-purple/25 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-lg ring-4 ring-white/15">
              <Icon name="truck" size={23} strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <LinkButton
                href="/trucks"
                variant="outline"
                size="sm"
                className="border-white/25 bg-white/10 text-white shadow-soft backdrop-blur hover:border-white/40 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                <Icon name="chevron-left" size={15} strokeWidth={2.2} />
                Back to trucks
              </LinkButton>

              <p className="mt-3 mb-0 text-2xs font-semibold tracking-[0.16em] text-brand-100 uppercase">
                Fleet record
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <h1 className="m-0 text-2xl font-bold tracking-tight text-white sm:text-[28px]">
                  Truck {truck.truckNumber}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 font-mono text-sm font-semibold text-white ring-1 ring-white/20">
                  <Icon name="clipboard" size={14} strokeWidth={2} className="text-brand-200" />
                  {formatShortId(truck.id)}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-2xs text-slate-300">
                <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 font-medium text-slate-100 ring-1 ring-white/10">
                  <Icon name="route" size={12} strokeWidth={2} className="text-brand-200" />
                  {routeLabel ?? 'Route not configured'}
                </span>
                {coordinatesLabel ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 font-medium text-slate-100 ring-1 ring-white/10">
                    <Icon name="map-pin" size={12} strokeWidth={2} className="text-brand-200" />
                    {coordinatesLabel}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:justify-end">
            <Badge
              tone={utilizationTone}
              className="shadow-soft ring-1 ring-white/25"
              label={
                <span className="inline-flex items-center gap-1">
                  <Icon name="layers" size={12} strokeWidth={2.2} />
                  {utilization}% utilized
                </span>
              }
            />
            <Badge
              tone={status.tone}
              className="shadow-soft ring-1 ring-white/25"
              label={
                <span className="inline-flex items-center gap-1">
                  <Icon name={STATUS_ICONS[truck.status]} size={12} strokeWidth={2.2} />
                  {status.label}
                </span>
              }
            />
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-4 bg-gradient-to-b from-slate-50/80 to-white p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-4">
        <div className="rounded-xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-2xs font-semibold tracking-wide text-brand-700/75 uppercase">
              Total capacity (pallets)
            </dt>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white shadow-tile-brand">
              <Icon name="layers" size={16} strokeWidth={2} />
            </span>
          </div>
          <dd className="mt-1.5 mb-0 text-2xl leading-none font-bold text-text-primary">{truck.totalCapacity}</dd>
          <p className="mt-2.5 mb-0 text-2xs font-medium text-slate-500">Configured pallet slots</p>
        </div>

        <div className="rounded-xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-2xs font-semibold tracking-wide text-violet-700/75 uppercase">
              Allocated capacity (pallets)
            </dt>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-purple text-white shadow-tile-purple">
              <Icon name="box" size={16} strokeWidth={2} />
            </span>
          </div>
          <dd className="mt-1.5 mb-0 text-2xl leading-none font-bold text-text-primary">{truck.allocatedPallets}</dd>
          <p className="mt-2.5 mb-0 text-2xs font-medium text-slate-500">Active bookings + rescue holds</p>
        </div>

        <div className={cn('rounded-xl border p-4 shadow-soft', availableStyles.card)}>
          <div className="flex items-center justify-between gap-2">
            <dt className={cn('text-2xs font-semibold tracking-wide uppercase', availableStyles.label)}>
              Available capacity (pallets)
            </dt>
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-lg text-white',
                availableStyles.tile,
              )}>
              <Icon name="circle-check" size={16} strokeWidth={2} />
            </span>
          </div>
          <dd className="mt-1.5 mb-0 text-2xl leading-none font-bold text-text-primary">{truck.availablePallets}</dd>
          <p className="mt-2.5 mb-0 text-2xs font-medium text-slate-500">
            {truck.availablePallets > 0 ? 'Ready for new allocations' : 'Fully allocated'}
          </p>
        </div>

        <div className="rounded-xl border border-sky-100 bg-gradient-to-br from-sky-50 to-white p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-2xs font-semibold tracking-wide text-sky-700/75 uppercase">Temperature zones</dt>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500 text-white shadow-soft">
              <Icon name="thermometer" size={16} strokeWidth={2} />
            </span>
          </div>
          <dd className="mt-1.5 mb-0 text-2xl leading-none font-bold text-text-primary">
            {truck.temperatureZones.length}
          </dd>
          <p className="mt-2.5 mb-0 truncate text-2xs font-medium text-slate-500">{zoneSummary}</p>
        </div>
      </dl>
    </header>
  )
}
