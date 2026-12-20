import Image from 'next/image'
import { Icon, LinkButton } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { LandingFleetRow } from '../Landing.Types'
import { LandingBar } from './LandingBar.Component'
import { LandingMapMarker } from './LandingMapMarker.Component'
import { LandingParallax } from './LandingParallax.Component'
import { LandingRoutePath } from './LandingRoutePath.Component'
import { landingFleet } from './LandingFleet.Utils'

const quickFeatures = [
  { id: 'temperature', lines: ['Temperature', 'Controlled'] as const },
  { id: 'slots', lines: ['Dynamic Slot', 'Allocation'] as const },
  { id: 'rescue', lines: ['Emergency', 'Re-allocation'] as const },
  { id: 'response', lines: ['Sub-minute', 'Response'] as const },
]

const fleetZoneClasses: Record<LandingFleetRow['zone'], { icon: string; bar: string }> = {
  Chilled: { icon: 'bg-success/10 text-success', bar: 'bg-temp-chilled' },
  Frozen: { icon: 'bg-brand-50 text-brand-600', bar: 'bg-temp-frozen' },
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
    <section id="home" aria-labelledby="hero-title" className="relative overflow-clip bg-hero">
      <LandingParallax className="absolute inset-0">
        <Image
          src="/images/hero-truck.jpg"
          alt="White refrigerated ColdChain cargo truck on a bright mountain highway"
          fill
          sizes="100vw"
          priority
          className="translate-x-[25%] scale-[1.07] object-cover object-[68%_center] lg:object-right"
        />
        <div className="hero-fade absolute inset-0" aria-hidden="true" />
      </LandingParallax>

      <div className="landing-container landing-hero-frame relative flex flex-col justify-center pt-24 pb-14 sm:pt-28 sm:pb-16 lg:pt-24 lg:pb-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-6">
          <div className="max-w-xl min-w-0 lg:col-span-6">
            <span className="landing-rise mb-5 inline-flex items-center rounded-full bg-brand-50 px-4 py-1.5 text-xs font-semibold text-brand-700 sm:text-sm">
              B2B Cold-Chain Logistics Platform
            </span>
            <h1
              id="hero-title"
              className="landing-rise landing-headline mb-4 min-w-0 text-4xl font-extrabold tracking-tight text-balance wrap-break-word sm:text-5xl lg:text-[46px]"
              data-step="1">
              <span className="block text-text-heading">Smart Capacity. Safer Cargo.</span>
              <span className="mt-1 block text-brand-600">Real-Time Cold Chain.</span>
            </h1>
            <p
              className="landing-rise mb-7 max-w-lg text-base leading-relaxed text-pretty text-text-secondary sm:text-[17px]"
              data-step="2">
              Book temperature-controlled pallet slots and rescue at-risk cargo before spoilage.
            </p>

            <div className="landing-rise mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4" data-step="3">
              {quickFeatures.map((feature) => (
                <div key={feature.id} className="flex items-center gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-25 text-brand-600">
                    <QuickFeatureIcon id={feature.id} />
                  </div>
                  <span className="text-xs leading-tight font-semibold text-text-heading">
                    <span className="block">{feature.lines[0]}</span>
                    <span className="block">{feature.lines[1]}</span>
                  </span>
                </div>
              ))}
            </div>

            <div className="landing-rise flex flex-wrap items-center gap-3.5" data-step="3">
              <LinkButton href="/bookings" size="lg" className="landing-cta rounded-full">
                Start Booking
                <Icon name="arrow-right" size={16} strokeWidth={2} />
              </LinkButton>
              <LinkButton href="#how-it-works" variant="secondary" size="lg" className="landing-secondary rounded-full">
                <Icon name="play" size={16} strokeWidth={2} />
                Watch Demo
              </LinkButton>
            </div>
          </div>

          <div className="relative flex min-h-85 min-w-0 flex-col gap-4 lg:col-span-6 lg:block lg:min-h-105">
            <div
              className="landing-rise flex w-full max-w-58.75 items-center gap-3 rounded-2xl border border-border bg-surface/95 px-4 py-3.5 shadow-card backdrop-blur-md lg:absolute lg:top-4 lg:left-2"
              data-step="2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-100 bg-brand-50">
                <Icon name="thermometer" size={20} strokeWidth={2} className="text-brand-600" />
              </div>
              <div>
                <p className="text-xs font-semibold text-text-secondary">Temperature Control</p>
                <p className="text-sm leading-tight font-extrabold text-brand-600">-20°C / 2-8°C</p>
                <p className="mt-0.5 text-xs font-normal text-text-secondary">Multiple Zones</p>
              </div>
            </div>

            <div
              className="landing-rise w-full rounded-2xl border border-border bg-surface/95 p-4 shadow-card backdrop-blur-md sm:w-64 lg:absolute lg:top-0 lg:right-0"
              data-step="1">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-text-heading">Live Fleet</h3>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                  <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-success" />
                  12 Active Trucks
                </span>
              </div>
              <div className="space-y-3">
                {landingFleet.slice(0, 3).map((item, index) => (
                  <div key={item.id} className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        fleetZoneClasses[item.zone].icon,
                      )}>
                      <FleetTruckIcon />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-semibold text-text-heading">{item.name}</span>
                        <span className="font-semibold text-text-secondary tabular-nums">
                          {Math.round(item.percent * 100)}%
                        </span>
                      </div>
                      <p className="text-xs text-text-secondary">
                        {item.temperature} ({item.zone})
                      </p>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-border">
                        <LandingBar
                          value={item.percent}
                          className={fleetZoneClasses[item.zone].bar}
                          delay={index * 0.08}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="landing-rise flex w-full items-stretch overflow-clip rounded-2xl border border-border bg-map-surface shadow-card sm:w-85 lg:absolute lg:right-0 lg:bottom-0"
              data-step="3">
              <div className="relative min-h-31.5 w-[52%] overflow-clip bg-map-land">
                <svg viewBox="0 0 180 130" className="h-full w-full" fill="none" aria-hidden="true">
                  <path
                    d="M0 30 L180 15 M0 85 L180 70 M45 0 L65 130 M120 0 L105 130"
                    className="stroke-map-road"
                    strokeWidth="2.5"
                  />
                  <LandingRoutePath
                    d="M22 62 C52 58, 70 42, 92 72 S132 108, 148 122"
                    className="stroke-brand-600"
                    delay={0.26}
                    duration={1.4}
                  />
                  <LandingMapMarker transform="translate(14, 42)" truckId="T-001" delay={0.1}>
                    <path
                      d="M8 0C3.6 0 0 3.6 0 8c0 5.5 8 13 8 13s8-7.5 8-13c0-4.4-3.6-8-8-8z"
                      className="fill-success"
                    />
                    <circle cx="8" cy="8" r="3" className="fill-surface" />
                  </LandingMapMarker>
                  <LandingMapMarker transform="translate(80, 40)" truckId="T-002" delay={0.2}>
                    <path d="M9 0C4 0 0 4 0 9c0 6.2 9 14.5 9 14.5s9-8.3 9-14.5c0-5-4-9-9-9z" className="fill-danger" />
                    <circle cx="9" cy="9" r="3.2" className="fill-surface" />
                  </LandingMapMarker>
                  <LandingMapMarker transform="translate(128, 16)" truckId="T-004" delay={0.3}>
                    <path
                      d="M10 1L19 17H1L10 1z"
                      className="fill-danger stroke-surface"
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
                  </LandingMapMarker>
                </svg>
              </div>
              <div className="flex w-[48%] flex-col justify-center bg-surface p-3.5">
                <p className="text-xs leading-tight font-extrabold text-danger">Disruption Detected</p>
                <p className="mt-1 mb-3 text-xs text-text-secondary">Cooling unit failure</p>
                <LinkButton
                  href="/emergencies"
                  size="sm"
                  className="landing-cta min-h-11 w-full rounded-full px-3 text-xs">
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
