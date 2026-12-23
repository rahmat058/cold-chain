'use client'

import Link from 'next/link'
import { Button, Icon, LinkButton, type IconName } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { ErrorViewProps, ErrorViewVariant } from './ErrorView.Types'

const QUICK_LINKS: Array<{ href: string; label: string; description: string; icon: IconName }> = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    description: 'Live fleet capacity and active incidents',
    icon: 'layout-dashboard',
  },
  { href: '/bookings', label: 'Bookings', description: 'Shipments, allocations and booking status', icon: 'box' },
  {
    href: '/emergencies',
    label: 'Emergencies',
    description: 'Reported cooling failures and breaches',
    icon: 'alert-triangle',
  },
  {
    href: '/rescue-plans',
    label: 'Rescue operations',
    description: 'Generated rescue plans awaiting review',
    icon: 'shield-plus',
  },
  { href: '/trucks', label: 'Trucks', description: 'Fleet status, routes and temperature zones', icon: 'truck' },
  { href: '/simulations', label: 'Load tests', description: 'Flash surge and retry storm verification', icon: 'zap' },
  { href: '/audit-logs', label: 'Audit log', description: 'Read-only operational activity history', icon: 'reports' },
]

const VARIANT_COPY: Record<
  ErrorViewVariant,
  { code: string; kicker: string; title: string; description: string; icon: IconName; helper: string }
> = {
  'not-found': {
    code: '404',
    kicker: 'Route not found',
    title: 'This page has slipped off route.',
    description: 'The link may be outdated, or the page has moved. Let’s get you back to the operations console.',
    icon: 'route',
    helper: 'Check the address for typos or jump straight to one of the console destinations below.',
  },
  error: {
    code: '500',
    kicker: 'Unexpected error',
    title: 'We couldn’t finish loading this screen.',
    description: 'Your data is safe. Try again, or return to the dashboard to continue working.',
    icon: 'octagon-x',
    helper: 'No completed actions were lost. Retry this view or continue from another console screen.',
  },
}

export function ErrorView({ variant = 'not-found', error, onRetry }: ErrorViewProps) {
  const copy = VARIANT_COPY[variant]
  const isError = variant === 'error'
  const pinFill = isError ? 'fill-rose-500' : 'fill-brand-600'
  const iconTile = isError
    ? 'bg-gradient-to-br from-amber-500 to-accent-red shadow-tile-red'
    : 'bg-gradient-to-br from-brand-600 to-brand-500 shadow-tile-brand'

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-canvas text-text-primary">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-36 -right-24 size-[420px] rounded-full bg-brand-200/30 blur-3xl" />
        <div className="absolute -bottom-40 -left-24 size-[380px] rounded-full bg-accent-purple/10 blur-3xl" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          aria-label="ColdChain Pro home">
          <Icon name="snowflake" size={30} strokeWidth={2.2} className="text-brand-600" />
          <span className="text-lg font-bold tracking-tight text-text-heading">ColdChain</span>
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-2xs font-semibold text-slate-500 shadow-soft backdrop-blur">
          <Icon name="shield" size={12} strokeWidth={2} className="text-brand-500" />
          Cold-chain operations console
        </span>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <section
          className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10"
          aria-labelledby="error-view-title">
          <div className="lg:col-span-7">
            <span
              className={cn(
                'inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1 text-2xs font-semibold tracking-wide uppercase shadow-soft',
                isError ? 'border-rose-100 text-rose-700' : 'border-brand-100 text-brand-700',
              )}>
              <span
                aria-hidden="true"
                className={cn('size-1.5 rounded-full', isError ? 'bg-rose-500' : 'bg-brand-500')}
              />
              {copy.kicker}
            </span>

            <p
              aria-hidden="true"
              className={cn(
                'mt-5 mb-0 bg-gradient-to-br bg-clip-text text-7xl leading-none font-extrabold tracking-tighter text-transparent sm:text-8xl',
                isError ? 'from-navy-900 via-rose-600 to-accent-red' : 'from-navy-900 via-brand-600 to-brand-400',
              )}>
              {copy.code}
            </p>
            <h1
              id="error-view-title"
              className="mt-3 mb-0 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl lg:text-4xl">
              {copy.title}
            </h1>
            <p className="mt-3 mb-0 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">{copy.description}</p>

            {isError && error?.digest ? (
              <p className="mt-3 mb-0 text-xs text-slate-500">
                Reference:{' '}
                <code className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-2xs font-semibold text-slate-700">
                  {error.digest}
                </code>
              </p>
            ) : null}

            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              {isError ? (
                <>
                  {onRetry ? (
                    <Button type="button" size="lg" onClick={onRetry} className="w-full sm:w-auto">
                      <Icon name="rotate-ccw" size={16} strokeWidth={2} />
                      Try again
                    </Button>
                  ) : null}
                  <LinkButton
                    href="/dashboard"
                    variant={onRetry ? 'outline' : 'default'}
                    size="lg"
                    className="w-full sm:w-auto">
                    <Icon name="layout-dashboard" size={16} strokeWidth={2} />
                    Back to dashboard
                  </LinkButton>
                </>
              ) : (
                <>
                  <LinkButton href="/dashboard" size="lg" className="w-full sm:w-auto">
                    Back to dashboard
                    <Icon name="arrow-right" size={16} strokeWidth={2} />
                  </LinkButton>
                  <LinkButton href="/" variant="outline" size="lg" className="w-full sm:w-auto">
                    <Icon name="home" size={16} strokeWidth={2} />
                    Go to home
                  </LinkButton>
                </>
              )}
            </div>

            <p className="mt-4 mb-0 max-w-xl text-xs leading-relaxed text-slate-500">{copy.helper}</p>
          </div>

          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <span
                  className={cn('flex size-12 shrink-0 items-center justify-center rounded-2xl text-white', iconTile)}>
                  <Icon name={copy.icon} size={23} strokeWidth={2} />
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-2xs font-semibold text-slate-500">
                  {isError ? 'Interrupted' : 'Off route'}
                </span>
              </div>

              <div className="mt-5 rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-brand-50/60 p-3">
                <svg
                  viewBox="0 0 320 150"
                  role="img"
                  aria-label={
                    isError
                      ? 'Illustration of an interrupted route marker'
                      : 'Illustration of a route ending at a missing stop'
                  }
                  className="h-auto w-full"
                  fill="none">
                  <rect width="320" height="150" rx="18" className="fill-map-canvas" />
                  <path d="M0 34 L92 20 L126 78 L36 110 Z" className="fill-slate-200" opacity="0.45" />
                  <path d="M214 0 L320 0 L320 92 L246 104 Z" className="fill-slate-200" opacity="0.4" />
                  <path
                    d="M0 48 Q84 38, 160 74 T320 64"
                    className="stroke-white"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M0 126 Q110 106, 206 128 T320 112"
                    className="stroke-white"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <path d="M92 0 L114 150" className="stroke-white" strokeWidth="3.5" />
                  <path d="M232 0 L214 150" className="stroke-white" strokeWidth="3.5" />
                  <path
                    d="M28 108 C68 100, 78 60, 122 58"
                    className="stroke-brand-500"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M142 66 C176 78, 196 76, 216 72"
                    className={isError ? 'stroke-rose-300' : 'stroke-brand-200'}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray="4 7"
                  />
                  <circle cx="28" cy="108" r="6" className="fill-brand-600 stroke-white" strokeWidth="3" />
                  <circle cx="238" cy="74" r="20" className={cn(pinFill, 'stroke-white')} strokeWidth="4" />
                  <path d="M238 65l10 18h-20z" className="fill-white" />
                  <line
                    x1="238"
                    y1="71"
                    x2="238"
                    y2="76"
                    className={isError ? 'stroke-rose-500' : 'stroke-brand-600'}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <circle cx="238" cy="80" r="1.1" className={isError ? 'fill-rose-500' : 'fill-brand-600'} />
                  <circle cx="286" cy="134" r="4" className="fill-slate-300" />
                  <circle cx="52" cy="32" r="3" className="fill-slate-300" />
                </svg>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <dt className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">Status</dt>
                  <dd className="mt-1 mb-0 text-xs font-semibold text-text-primary">
                    {isError ? 'Request interrupted' : 'Page not found'}
                  </dd>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <dt className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">Recovery</dt>
                  <dd className="mt-1 mb-0 text-xs font-semibold text-text-primary">
                    {isError ? 'Retry this screen' : 'Use a quick link'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="mt-10 sm:mt-12" aria-labelledby="error-quick-links-title">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="error-quick-links-title" className="m-0 text-sm font-bold text-text-primary">
              Jump back into operations
            </h2>
            <span className="text-2xs text-slate-400">Console destinations</span>
          </div>
          <ul className="grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="group flex h-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                    <Icon name={link.icon} size={18} strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-text-primary">{link.label}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{link.description}</span>
                  </span>
                  <Icon
                    name="arrow-right"
                    size={15}
                    strokeWidth={2}
                    className="shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-2 px-4 py-6 text-2xs text-slate-400 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <span>ColdChain Pro · Safe Cargo. Healthy Tomorrow.</span>
        <span className="inline-flex items-center gap-1.5">
          <Icon name="shield" size={12} strokeWidth={2} className="text-brand-500" />
          Temperature-controlled logistics operations
        </span>
      </footer>
    </main>
  )
}
