import { useEffect, useRef } from 'react'
import { Badge, Icon, LinkButton, type IconName } from '@/components/atoms'
import type { RescuePlanStatus } from '@/services/rescue'
import { formatDateTime, formatShortId } from '@/utils/Format.Utils'
import { rescuePlanStatusMeta } from '@/utils/Status.Utils'
import { cn } from '@/utils/ClassNames.Utils'
import type { RescuePlanHeaderProps } from '../RescuePlanDetail.Types'

const STATUS_ICONS: Record<RescuePlanStatus, IconName> = {
  PENDING_APPROVAL: 'clock',
  APPROVED: 'check',
  REJECTED: 'x',
  DISPATCHED: 'circle-check',
  FAILED: 'octagon-x',
  CANCELLED: 'x',
}

const DECISION_CARD_STYLES: Record<RescuePlanStatus, { card: string; tile: string; label: string }> = {
  PENDING_APPROVAL: {
    card: 'border-amber-200/70 bg-gradient-to-br from-amber-50 to-white',
    tile: 'bg-amber-500 shadow-soft',
    label: 'text-amber-700/80',
  },
  APPROVED: {
    card: 'border-brand-200/70 bg-gradient-to-br from-brand-50 to-white',
    tile: 'bg-brand-500 shadow-tile-brand',
    label: 'text-brand-700/80',
  },
  DISPATCHED: {
    card: 'border-emerald-200/70 bg-gradient-to-br from-emerald-50 to-white',
    tile: 'bg-accent-green shadow-tile-green',
    label: 'text-emerald-700/80',
  },
  REJECTED: {
    card: 'border-rose-200/70 bg-gradient-to-br from-rose-50 to-white',
    tile: 'bg-rose-500 shadow-tile-red',
    label: 'text-rose-700/80',
  },
  FAILED: {
    card: 'border-rose-200/70 bg-gradient-to-br from-rose-50 to-white',
    tile: 'bg-rose-500 shadow-tile-red',
    label: 'text-rose-700/80',
  },
  CANCELLED: {
    card: 'border-slate-200 bg-gradient-to-br from-slate-100 to-white',
    tile: 'bg-slate-500 shadow-soft',
    label: 'text-slate-600',
  },
}

export function RescuePlanHeader({ plan, highlighted = false }: RescuePlanHeaderProps) {
  const headerRef = useRef<HTMLElement>(null)
  const status = rescuePlanStatusMeta[plan.status]
  const decisionCard = DECISION_CARD_STYLES[plan.status]
  const coveragePercent =
    plan.totalAffectedPallets > 0 ? Math.round((plan.coveredPallets / plan.totalAffectedPallets) * 100) : 100
  const assignedPallets = plan.allocations.reduce((sum, allocation) => sum + allocation.palletCount, 0)
  const decisionMeta = plan.status === 'PENDING_APPROVAL' ? 'Awaiting dispatcher action' : status.label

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
              <Icon name="route" size={23} strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <LinkButton
                href={`/emergencies/${plan.disruptionId}`}
                variant="outline"
                size="sm"
                className="border-white/25 bg-white/10 text-white shadow-soft backdrop-blur hover:border-white/40 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                <Icon name="chevron-left" size={15} strokeWidth={2.2} />
                Back to emergency
              </LinkButton>

              <p className="mt-3 mb-0 text-2xs font-semibold tracking-[0.16em] text-brand-100 uppercase">
                Rescue plan review
              </p>
              <h1 className="mt-1 flex flex-wrap items-center gap-2.5 text-2xl font-bold tracking-tight text-white sm:text-[28px]">
                Rescue Plan
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 font-mono text-sm font-semibold text-white ring-1 ring-white/20">
                  <Icon name="clipboard" size={14} strokeWidth={2} className="text-brand-200" />
                  {formatShortId(plan.rescuePlanId)}
                </span>
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-2xs text-slate-300">
                <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 font-medium text-slate-100 ring-1 ring-white/10">
                  <Icon name="layers" size={12} strokeWidth={2} className="text-brand-200" />
                  Revision {plan.revision}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 font-medium text-slate-100 ring-1 ring-white/10">
                  <Icon name="zap" size={12} strokeWidth={2} className="text-brand-200" />
                  {plan.plannerVersion}
                </span>
                <span className="inline-flex items-center gap-1.5 px-1">
                  <Icon name="clock" size={12} strokeWidth={2} className="text-brand-200" />
                  Created {formatDateTime(plan.createdAt)}
                </span>
                <span className="inline-flex items-center gap-1.5 px-1">
                  <Icon name="rotate-ccw" size={12} strokeWidth={2} className="text-brand-200" />
                  Updated {formatDateTime(plan.updatedAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:justify-end">
            <Badge
              tone={status.tone}
              className="shadow-soft ring-1 ring-white/25"
              label={
                <span className="inline-flex items-center gap-1">
                  <Icon name={STATUS_ICONS[plan.status]} size={12} strokeWidth={2.2} />
                  {status.label}
                </span>
              }
            />
            <Badge
              tone={plan.complete ? 'success' : 'warning'}
              className="shadow-soft ring-1 ring-white/25"
              label={
                <span className="inline-flex items-center gap-1">
                  <Icon name={plan.complete ? 'circle-check' : 'alert-triangle'} size={12} strokeWidth={2.2} />
                  {plan.complete ? 'Complete' : 'Incomplete'}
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
              Covered capacity (pallets)
            </dt>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white shadow-tile-brand">
              <Icon name="layers" size={16} strokeWidth={2} />
            </span>
          </div>
          <dd className="mt-1.5 mb-0 flex items-baseline gap-1 text-sm font-bold text-text-primary">
            <span className="text-2xl leading-none">{plan.coveredPallets}</span>
            <span className="text-slate-400">/ {plan.totalAffectedPallets}</span>
          </dd>
          <div
            role="progressbar"
            aria-label="Rescue coverage"
            aria-valuemin={0}
            aria-valuemax={Math.max(plan.totalAffectedPallets, 1)}
            aria-valuenow={plan.coveredPallets}
            className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-brand-100">
            <div
              className={cn('h-full rounded-full transition-all', plan.complete ? 'bg-emerald-500' : 'bg-amber-500')}
              style={{ width: `${coveragePercent}%` }}
            />
          </div>
          <p className="mt-2 mb-0 text-2xs font-medium text-slate-500">{coveragePercent}% covered</p>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-2xs font-semibold tracking-wide text-emerald-700/75 uppercase">Eligible trucks</dt>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-green text-white shadow-tile-green">
              <Icon name="truck" size={16} strokeWidth={2} />
            </span>
          </div>
          <dd className="mt-1.5 mb-0 text-2xl leading-none font-bold text-text-primary">{plan.candidates.length}</dd>
          <p className="mt-2.5 mb-0 text-2xs font-medium text-slate-500">
            {plan.rejectedCandidates.length} filtered out by planner
          </p>
        </div>

        <div className="rounded-xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-2xs font-semibold tracking-wide text-violet-700/75 uppercase">Proposed allocations</dt>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-purple text-white shadow-tile-purple">
              <Icon name="box" size={16} strokeWidth={2} />
            </span>
          </div>
          <dd className="mt-1.5 mb-0 text-2xl leading-none font-bold text-text-primary">{plan.allocations.length}</dd>
          <p className="mt-2.5 mb-0 text-2xs font-medium text-slate-500">
            {assignedPallets} pallets assigned to rescue trucks
          </p>
        </div>

        <div className={cn('rounded-xl border p-4 shadow-soft', decisionCard.card)}>
          <div className="flex items-center justify-between gap-2">
            <dt className={cn('text-2xs font-semibold tracking-wide uppercase', decisionCard.label)}>Decision</dt>
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-lg text-white',
                decisionCard.tile,
              )}>
              <Icon name={STATUS_ICONS[plan.status]} size={16} strokeWidth={2} />
            </span>
          </div>
          <dd
            className="mt-1.5 mb-0 truncate text-lg leading-tight font-bold text-text-primary"
            title={plan.approvedBy ?? undefined}>
            {plan.approvedBy ?? 'Awaiting review'}
          </dd>
          <p
            className="mt-2 mb-0 truncate text-2xs font-medium text-slate-500"
            title={plan.decisionReason ?? decisionMeta}>
            {plan.decisionReason ?? decisionMeta}
          </p>
        </div>
      </dl>
    </header>
  )
}
