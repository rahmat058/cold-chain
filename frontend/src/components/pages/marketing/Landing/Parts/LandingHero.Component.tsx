import { LinkButton } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { LandingFleetItem } from '../Landing.Types'

const quickFeatures = [
  { id: 'temperature', lines: ['Temperature', 'Controlled'] as const },
  { id: 'slots', lines: ['Dynamic Slot', 'Allocation'] as const },
  { id: 'rescue', lines: ['Emergency', 'Re-allocation'] as const },
  { id: 'response', lines: ['Sub-minute', 'Response'] as const },
]

const fleetItems: LandingFleetItem[] = [
  { id: 'T-001', truck: 'Truck #T-001', percent: 78, temperature: '-20°C (Frozen)', tone: 'success' },
  { id: 'T-002', truck: 'Truck #T-002', percent: 62, temperature: '2-8°C (Chilled)', tone: 'brand' },
  { id: 'T-003', truck: 'Truck #T-003', percent: 45, temperature: '2-8°C (Chilled)', tone: 'warning' },
]

const fleetToneClasses: Record<LandingFleetItem['tone'], { icon: string; bar: string }> = {
  success: { icon: 'bg-emerald-50 text-emerald-600', bar: 'bg-emerald-500' },
  brand: { icon: 'bg-blue-50 text-brand-600', bar: 'bg-brand-600' },
  warning: { icon: 'bg-amber-50 text-amber-500', bar: 'bg-amber-400' },
}

function QuickFeatureIcon({ id }: { id: string }) {
  if (id === 'temperature') {
    return (
      <svg
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        viewBox="0 0 24 24"
        aria-hidden="true">
        <line x1="12" y1="2" x2="12" y2="22" />
        <path d="m20 16-4-4 4-4" />
        <path d="m4 8 4 4-4 4" />
        <path d="m16 4-4 4-4-4" />
        <path d="m8 20 4-4 4 4" />
      </svg>
    )
  }
  if (id === 'slots') {
    return (
      <svg
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        viewBox="0 0 24 24"
        aria-hidden="true">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    )
  }
  if (id === 'rescue') {
    return (
      <svg
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        viewBox="0 0 24 24"
        aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    )
  }
  return (
    <svg
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </svg>
  )
}

function FleetTruckIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
      <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17" cy="18" r="2" />
    </svg>
  )
}

export function LandingHero() {
  return (
    <section id="home" className="relative overflow-hidden border-b border-slate-200/70 bg-hero">
      <div className="absolute inset-0">
        <img
          src="/images/landing-hero-truck.jpg"
          alt="White refrigerated ColdChain cargo truck on a bright mountain highway"
          className="h-full w-full object-cover object-[right_center] lg:object-right"
        />
        <div className="hero-fade absolute inset-0" aria-hidden="true" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-6">
          <div className="max-w-xl lg:col-span-6">
            <span className="mb-5 inline-flex items-center rounded-full bg-blue-100/80 px-4 py-1.5 text-xs font-medium text-brand-600 sm:text-sm">
              B2B Cold-Chain Logistics Platform
            </span>
            <h1 className="mb-4 text-4xl leading-[1.12] font-extrabold tracking-tight sm:text-5xl lg:text-[46px]">
              <span className="block text-text-heading">Smart Capacity. Safer Cargo.</span>
              <span className="mt-1 block text-brand-600">Real-Time Cold Chain.</span>
            </h1>
            <p className="mb-7 max-w-lg text-base leading-relaxed text-slate-600 sm:text-[17px]">
              Book temperature-controlled pallet slots, optimize truck capacity, and get instant rescue support when it
              matters most.
            </p>

            <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {quickFeatures.map((feature) => (
                <div key={feature.id} className="flex items-center gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-25 text-brand-600">
                    <QuickFeatureIcon id={feature.id} />
                  </div>
                  <span className="text-2xs leading-tight font-semibold text-text-heading">
                    <span className="block">{feature.lines[0]}</span>
                    <span className="block">{feature.lines[1]}</span>
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <LinkButton
                href="/bookings"
                size="lg"
                className="shadow-lg shadow-blue-600/25 hover:-translate-y-0.5 motion-reduce:transform-none">
                Start Booking
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  viewBox="0 0 24 24"
                  aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </LinkButton>
              <LinkButton
                href="#how-it-works"
                variant="secondary"
                size="lg"
                className="shadow-sm hover:-translate-y-0.5 motion-reduce:transform-none">
                <svg className="h-4 w-4 fill-brand-600" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z" />
                </svg>
                Watch Demo
              </LinkButton>
            </div>
          </div>

          <div className="relative flex min-h-[340px] flex-col gap-4 lg:col-span-6 lg:block lg:min-h-[420px]">
            <div className="flex w-full max-w-[235px] items-center gap-3 rounded-2xl border border-white/80 bg-white/95 px-4 py-3.5 shadow-xl shadow-slate-900/10 backdrop-blur-md lg:absolute lg:top-4 lg:left-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  className="h-5 w-5 text-brand-600"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true">
                  <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
                  <circle cx="11.5" cy="17.5" r="1.5" fill="currentColor" stroke="none" />
                </svg>
              </div>
              <div>
                <p className="text-2xs font-medium text-slate-500">Temperature Control</p>
                <p className="text-sm leading-tight font-extrabold text-brand-600">-20°C / 2-8°C</p>
                <p className="mt-0.5 text-[10px] font-medium text-slate-400">Multiple Zones</p>
              </div>
            </div>

            <div className="w-full rounded-2xl border border-white/80 bg-white/95 p-4 shadow-xl shadow-slate-900/10 backdrop-blur-md sm:w-64 lg:absolute lg:top-0 lg:right-0">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold text-text-heading">Live Fleet</h3>
                <span className="inline-flex items-center gap-1.5 text-2xs font-medium text-slate-500">
                  <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-emerald-500" />
                  12 Active Trucks
                </span>
              </div>
              <div className="space-y-3">
                {fleetItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        fleetToneClasses[item.tone].icon,
                      )}>
                      <FleetTruckIcon />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-2xs">
                        <span className="truncate font-bold text-text-heading">{item.truck}</span>
                        <span className="font-semibold text-slate-600">{item.percent}%</span>
                      </div>
                      <p className="text-[10px] text-slate-400">{item.temperature}</p>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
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

            <div className="flex w-full items-stretch overflow-hidden rounded-2xl border border-white/90 bg-map-surface shadow-xl shadow-slate-900/10 sm:w-[340px] lg:absolute lg:right-0 lg:bottom-0">
              <div className="relative min-h-[126px] w-[52%] overflow-hidden bg-map-land">
                <svg viewBox="0 0 180 130" className="h-full w-full object-cover" fill="none" aria-hidden="true">
                  <path
                    d="M0 30 L180 15 M0 85 L180 70 M45 0 L65 130 M120 0 L105 130"
                    className="stroke-map-road"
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
                    <circle cx="8" cy="8" r="3" className="fill-white" />
                  </g>
                  <g transform="translate(80, 40)">
                    <path
                      d="M9 0C4 0 0 4 0 9c0 6.2 9 14.5 9 14.5s9-8.3 9-14.5c0-5-4-9-9-9z"
                      className="fill-accent-red"
                    />
                    <circle cx="9" cy="9" r="3.2" className="fill-white" />
                  </g>
                  <g transform="translate(128, 16)">
                    <path
                      d="M10 1L19 17H1L10 1z"
                      className="fill-accent-red stroke-white"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="10"
                      y1="6.5"
                      x2="10"
                      y2="11"
                      className="stroke-white"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                    <circle cx="10" cy="14" r="1" className="fill-white" />
                  </g>
                </svg>
              </div>
              <div className="flex w-[48%] flex-col justify-center bg-white p-3.5">
                <p className="text-xs leading-tight font-bold text-red-600">Disruption Detected</p>
                <p className="mt-1 mb-3 text-2xs text-slate-500">Cooling unit failure</p>
                <LinkButton href="/emergencies" size="sm" className="w-full rounded-lg px-2 py-1.5 text-2xs shadow-sm">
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
