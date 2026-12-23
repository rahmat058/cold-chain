import { useEffect, useRef } from 'react'
import { Badge, Icon, LinkButton, type IconName } from '@/components/atoms'
import type { EmergencyStatus } from '@/services/emergencies'
import type { StatusTone } from '@/utils/Status.Utils'
import {
  emergencySeverityMeta,
  emergencyStatusMeta,
  emergencyTypeLabels,
  rescuePlanStatusMeta,
} from '@/utils/Status.Utils'
import { formatDateTime, formatShortId } from '@/utils/Format.Utils'
import { cn } from '@/utils/ClassNames.Utils'
import type { EmergencyDetailHeaderProps } from '../EmergencyDetail.Types'

const STATUS_ICONS: Record<EmergencyStatus, IconName> = {
  DETECTED: 'alert-triangle',
  PLANNING: 'clock',
  PENDING_APPROVAL: 'clock',
  APPROVED: 'check',
  DISPATCHED: 'circle-check',
  COMPLETED: 'circle-check',
  REJECTED: 'x',
  CANCELLED: 'x',
  FAILED: 'octagon-x',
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

export function EmergencyDetailHeader({ emergency, highlighted = false }: EmergencyDetailHeaderProps) {
  const headerRef = useRef<HTMLElement>(null)
  const status = emergencyStatusMeta[emergency.status]
  const severity = emergencySeverityMeta[emergency.severity]
  const severityStyles = TONE_TILE_STYLES[severity.tone]
  const affectedPallets = emergency.affectedShipments.reduce((sum, shipment) => sum + shipment.affectedPallets, 0)
  const latestPlan = emergency.rescuePlans[0]
  const latestPlanStatus = latestPlan ? rescuePlanStatusMeta[latestPlan.status] : null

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
          className="pointer-events-none absolute -bottom-28 left-1/4 size-56 rounded-full bg-accent-red/20 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white text-rose-600 shadow-lg ring-4 ring-white/15">
              <Icon name="alert-triangle" size={23} strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <LinkButton
                href="/emergencies"
                variant="outline"
                size="sm"
                className="border-white/25 bg-white/10 text-white shadow-soft backdrop-blur hover:border-white/40 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                <Icon name="chevron-left" size={15} strokeWidth={2.2} />
                Back to emergencies
              </LinkButton>

              <p className="mt-3 mb-0 text-2xs font-semibold tracking-[0.16em] text-brand-100 uppercase">
                Emergency report
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <h1 className="m-0 text-2xl font-bold tracking-tight text-white sm:text-[28px]">
                  Emergency {emergency.truckNumber}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 font-mono text-sm font-semibold text-white ring-1 ring-white/20">
                  <Icon name="clipboard" size={14} strokeWidth={2} className="text-brand-200" />
                  {formatShortId(emergency.id)}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-2xs text-slate-300">
                <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 font-medium text-slate-100 ring-1 ring-white/10">
                  <Icon name="alert-triangle" size={12} strokeWidth={2} className="text-brand-200" />
                  {emergencyTypeLabels[emergency.type]}
                </span>
                <span className="inline-flex items-center gap-1.5 px-1">
                  <Icon name="clock" size={12} strokeWidth={2} className="text-brand-200" />
                  Reported {formatDateTime(emergency.createdAt)}
                </span>
                <span className="inline-flex items-center gap-1.5 px-1">
                  <Icon name="rotate-ccw" size={12} strokeWidth={2} className="text-brand-200" />
                  Updated {formatDateTime(emergency.updatedAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:justify-end">
            <Badge
              tone={severity.tone}
              className="shadow-soft ring-1 ring-white/25"
              label={
                <span className="inline-flex items-center gap-1">
                  <Icon name="alert-triangle" size={12} strokeWidth={2.2} />
                  {severity.label}
                </span>
              }
            />
            <Badge
              tone={status.tone}
              className="shadow-soft ring-1 ring-white/25"
              label={
                <span className="inline-flex items-center gap-1">
                  <Icon name={STATUS_ICONS[emergency.status]} size={12} strokeWidth={2.2} />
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
              Affected capacity (pallets)
            </dt>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white shadow-tile-brand">
              <Icon name="box" size={16} strokeWidth={2} />
            </span>
          </div>
          <dd className="mt-1.5 mb-0 text-2xl leading-none font-bold text-text-primary">{affectedPallets}</dd>
          <p className="mt-2.5 mb-0 text-2xs font-medium text-slate-500">
            {emergency.affectedShipments.length === 0
              ? 'No active cargo affected'
              : `${emergency.affectedShipments.length} shipment${emergency.affectedShipments.length === 1 ? '' : 's'} affected`}
          </p>
        </div>

        <div className="rounded-xl border border-sky-100 bg-gradient-to-br from-sky-50 to-white p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-2xs font-semibold tracking-wide text-sky-700/75 uppercase">Observed temp.</dt>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500 text-white shadow-soft">
              <Icon name="thermometer" size={16} strokeWidth={2} />
            </span>
          </div>
          <dd className="mt-1.5 mb-0 text-2xl leading-none font-bold text-text-primary">
            {emergency.observedTemp === null ? '—' : `${emergency.observedTemp}°C`}
          </dd>
          <p className="mt-2.5 mb-0 text-2xs font-medium text-slate-500">Recorded at report time</p>
        </div>

        <div className={cn('rounded-xl border p-4 shadow-soft', severityStyles.card)}>
          <div className="flex items-center justify-between gap-2">
            <dt className={cn('text-2xs font-semibold tracking-wide uppercase', severityStyles.label)}>Severity</dt>
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-lg text-white',
                severityStyles.tile,
              )}>
              <Icon name="alert-triangle" size={16} strokeWidth={2} />
            </span>
          </div>
          <dd className="mt-1.5 mb-0 text-lg leading-tight font-bold text-text-primary">{severity.label}</dd>
          <p className="mt-2.5 mb-0 text-2xs font-medium text-slate-500">Incident priority</p>
        </div>

        <div className="rounded-xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-2xs font-semibold tracking-wide text-violet-700/75 uppercase">Rescue plans</dt>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-purple text-white shadow-tile-purple">
              <Icon name="shield-plus" size={16} strokeWidth={2} />
            </span>
          </div>
          <dd className="mt-1.5 mb-0 text-2xl leading-none font-bold text-text-primary">
            {emergency.rescuePlans.length}
          </dd>
          <p className="mt-2.5 mb-0 text-2xs font-medium text-slate-500">
            {latestPlanStatus ? `Latest plan: ${latestPlanStatus.label.toLowerCase()}` : 'No plan generated yet'}
          </p>
        </div>
      </dl>
    </header>
  )
}
