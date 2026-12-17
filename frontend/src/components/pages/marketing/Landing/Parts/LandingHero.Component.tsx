import { Icon, LinkButton } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { LandingFleetItem, LandingQuickFeature } from '../Landing.Types'

const quickFeatures: LandingQuickFeature[] = [
  { id: 'temperature', lines: ['Temperature', 'Controlled'], icon: 'thermometer' },
  { id: 'slots', lines: ['Dynamic Slot', 'Allocation'], icon: 'zap' },
  { id: 'rescue', lines: ['Emergency', 'Re-allocation'], icon: 'shield' },
  { id: 'response', lines: ['Sub-minute', 'Response'], icon: 'clock' },
]

const fleetItems: LandingFleetItem[] = [
  { id: 'T-001', truck: 'Truck #T-001', percent: 78, temperature: '-20°C (Frozen)', tone: 'success' },
  { id: 'T-002', truck: 'Truck #T-002', percent: 62, temperature: '2-8°C (Chilled)', tone: 'brand' },
  { id: 'T-003', truck: 'Truck #T-003', percent: 45, temperature: '2-8°C (Chilled)', tone: 'warning' },
]

const fleetToneClasses: Record<LandingFleetItem['tone'], { icon: string; bar: string }> = {
  success: { icon: 'bg-emerald-50 text-emerald-600', bar: 'bg-emerald-500' },
  brand: { icon: 'bg-brand-50 text-brand-600', bar: 'bg-brand-600' },
  warning: { icon: 'bg-amber-50 text-amber-500', bar: 'bg-amber-400' },
}

export function LandingHero() {
  return (
    <section id="home" className="relative overflow-hidden border-b border-border/70 bg-hero">
      <div className="absolute inset-0">
        <img
          src="/images/landing-hero-truck.jpg"
          alt="White refrigerated ColdChain cargo truck on a bright mountain highway"
          className="h-full w-full object-cover object-center lg:object-right"
        />
        <div
          className="absolute inset-0 hidden bg-gradient-to-r from-hero via-surface/95 to-transparent lg:block"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-hero/95 via-surface/90 to-hero/40 lg:hidden"
          aria-hidden="true"
        />
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-6">
          <div className="max-w-xl lg:col-span-6">
            <span className="mb-5 inline-flex items-center rounded-full bg-brand-100/80 px-4 py-2 text-sm font-medium text-brand-600">
              B2B Cold-Chain Logistics Platform
            </span>
            <h1 className="mb-4 text-display leading-hero font-bold tracking-tight sm:text-hero">
              <span className="block text-text-heading">Smart Capacity. Safer Cargo.</span>
              <span className="mt-1 block text-brand-600">Real-Time Cold Chain.</span>
            </h1>
            <p className="mb-6 max-w-lg text-lg leading-normal text-text-secondary">
              Book temperature-controlled pallet slots, optimize truck capacity, and get instant rescue support when it
              matters most.
            </p>

            <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {quickFeatures.map((feature) => (
                <div key={feature.id} className="flex items-center gap-2">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-25 text-brand-600">
                    <Icon name={feature.icon} size={16} strokeWidth={2} />
                  </span>
                  <span className="text-xs leading-tight font-semibold text-text-heading">
                    <span className="block">{feature.lines[0]}</span>
                    <span className="block">{feature.lines[1]}</span>
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <LinkButton
                href="/dashboard"
                size="lg"
                className="rounded-xl px-6 shadow-lg shadow-brand-500/25 transition-all hover:-translate-y-0.5 motion-reduce:transform-none">
                Start Booking
                <Icon name="arrow-right" size={16} strokeWidth={2.2} />
              </LinkButton>
              <LinkButton
                href="#how-it-works"
                variant="secondary"
                size="lg"
                className="rounded-xl border-brand-500/40 bg-surface/90 px-6 transition-all hover:-translate-y-0.5 hover:bg-surface motion-reduce:transform-none">
                <Icon name="play" size={16} />
                Watch Demo
              </LinkButton>
            </div>
          </div>

          <div className="relative flex min-h-96 flex-col gap-4 lg:col-span-6 lg:block">
            <div className="flex w-full max-w-64 items-center gap-3 rounded-xl border border-surface bg-surface/95 px-4 py-3 shadow-xl shadow-slate-900/10 backdrop-blur-md lg:absolute lg:top-4 lg:left-2">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600">
                <Icon name="thermometer" size={20} strokeWidth={2} />
              </span>
              <div>
                <p className="text-xs font-medium text-text-secondary">Temperature Control</p>
                <p className="text-md leading-tight font-bold text-brand-600">-20°C / 2-8°C</p>
                <p className="mt-1 text-xs font-medium text-text-muted">Multiple Zones</p>
              </div>
            </div>

            <div className="w-full rounded-xl border border-surface bg-surface/95 p-4 shadow-xl shadow-slate-900/10 backdrop-blur-md sm:w-64 lg:absolute lg:top-0 lg:right-0">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-text-heading">Live Fleet</h3>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-text-secondary">
                  <span
                    className="inline-block size-2 animate-pulse rounded-full bg-accent-green motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  12 Active Trucks
                </span>
              </div>
              <div className="flex flex-col gap-3">
                {fleetItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <span
                      className={cn(
                        'flex size-8 shrink-0 items-center justify-center rounded-lg',
                        fleetToneClasses[item.tone].icon,
                      )}>
                      <Icon name="truck" size={16} strokeWidth={2} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-bold text-text-heading">{item.truck}</span>
                        <span className="font-semibold text-text-secondary">{item.percent}%</span>
                      </div>
                      <p className="text-xs text-text-muted">{item.temperature}</p>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={cn('h-full rounded-full', fleetToneClasses[item.tone].bar)}
                          style={{ width: `${item.percent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex w-full items-stretch overflow-hidden rounded-xl border border-surface bg-map-surface shadow-xl shadow-slate-900/10 sm:w-80 lg:absolute lg:right-0 lg:bottom-0">
              <div className="relative min-h-32 w-1/2 overflow-hidden bg-map-land">
                <svg viewBox="0 0 180 130" className="h-full w-full object-cover" fill="none" aria-hidden="true">
                  <path
                    d="M0 30 L180 15 M0 85 L180 70 M45 0 L65 130 M120 0 L105 130"
                    className="stroke-border"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M22 62 C52 58, 70 42, 92 72 S132 108, 148 122"
                    className="stroke-brand-600"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <g transform="translate(14, 42)">
                    <path
                      d="M8 0C3.6 0 0 3.6 0 8c0 5.5 8 13 8 13s8-7.5 8-13c0-4.4-3.6-8-8-8z"
                      className="fill-emerald-500"
                    />
                    <circle cx="8" cy="8" r="3" className="fill-surface" />
                  </g>
                  <g transform="translate(80, 40)">
                    <path d="M9 0C4 0 0 4 0 9c0 6.2 9 14.5 9 14.5s9-8.3 9-14.5c0-5-4-9-9-9z" className="fill-red-500" />
                    <circle cx="9" cy="9" r="3.2" className="fill-surface" />
                  </g>
                  <g transform="translate(128, 16)">
                    <path
                      d="M10 1L19 17H1L10 1z"
                      className="fill-red-500 stroke-surface"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="10"
                      y1="6.5"
                      x2="10"
                      y2="11"
                      className="stroke-surface"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                    <circle cx="10" cy="14" r="1" className="fill-surface" />
                  </g>
                </svg>
              </div>
              <div className="flex w-1/2 flex-col justify-center bg-surface p-4">
                <p className="text-xs leading-tight font-bold text-red-600">Disruption Detected</p>
                <p className="mt-1 mb-3 text-xs text-text-secondary">Cooling unit failure</p>
                <LinkButton href="/dashboard" size="sm" className="w-full rounded-lg px-2 text-xs shadow-sm">
                  Find Rescue Truck
                </LinkButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
