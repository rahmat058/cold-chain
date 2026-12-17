import { Icon, LinkButton } from '@/components/atoms'
import type { LandingQuickFeature } from '../Landing.Types'

const quickFeatures: LandingQuickFeature[] = [
  { id: 'temperature', label: 'Temperature Controlled', icon: 'thermometer' },
  { id: 'slots', label: 'Dynamic Slot Allocation', icon: 'layers' },
  { id: 'rescue', label: 'Emergency Re-allocation', icon: 'shield' },
  { id: 'response', label: 'Sub-minute Response', icon: 'zap' },
]

export function LandingHero() {
  return (
    <section id="top" className="relative overflow-hidden bg-surface">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-8">
          <div className="relative z-10 flex flex-col items-start gap-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700">
              <span className="size-1.5 rounded-full bg-brand-600" aria-hidden="true" />
              B2B Cold-Chain Logistics Platform
            </span>
            <h1 className="m-0 text-display leading-hero font-bold tracking-[-0.03em] text-text-primary sm:text-hero">
              Smarter Capacity.
              <span className="block text-brand-600">Safer Deliveries.</span>
            </h1>
            <p className="m-0 max-w-xl text-lg leading-normal text-text-secondary">
              Real-time pallet slot booking, dynamic truck allocation, and instant rescue re-allocation for
              temperature-sensitive cargo. Zero spoilage. Maximum reliability.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <LinkButton href="/dashboard" size="lg">
                Start Booking
                <Icon name="arrow-right" size={18} />
              </LinkButton>
              <LinkButton href="#features" variant="secondary" size="lg">
                Learn More
              </LinkButton>
            </div>
            <ul className="m-0 grid w-full list-none grid-cols-1 gap-3 p-0 pt-2 sm:grid-cols-2">
              {quickFeatures.map((feature) => (
                <li key={feature.id} className="flex items-center gap-3">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                    <Icon name={feature.icon} size={18} />
                  </span>
                  <span className="text-md font-medium text-text-primary">{feature.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <div className="relative overflow-hidden rounded-xl bg-brand-50 shadow-card">
              <img
                src="/images/hero-truck.jpg"
                alt="Refrigerated semi-truck driving on a highway with mountains under a cloudy blue sky"
                className="block h-80 w-full object-cover sm:h-[430px] lg:h-[540px]"
              />
              <div
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-surface via-surface/60 to-transparent"
                aria-hidden="true"
              />

              <div className="absolute top-4 right-4 flex items-center gap-3 rounded-lg border border-border bg-surface/95 p-3 shadow-popover backdrop-blur sm:p-4">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <Icon name="thermometer" size={20} />
                </span>
                <div>
                  <p className="m-0 text-sm font-medium text-text-secondary">Temperature Controlled</p>
                  <p className="m-0 text-lg leading-tight font-bold text-brand-600">-20°C · 2–8°C</p>
                </div>
              </div>

              <div className="absolute right-4 bottom-4 flex items-center gap-3 rounded-lg border border-border bg-surface/95 p-3 shadow-popover backdrop-blur sm:p-4">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                  <Icon name="check" size={18} />
                </span>
                <div>
                  <p className="m-0 text-md leading-tight font-semibold text-text-primary">Live Tracking</p>
                  <p className="m-0 text-sm font-medium text-success">On Time</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
