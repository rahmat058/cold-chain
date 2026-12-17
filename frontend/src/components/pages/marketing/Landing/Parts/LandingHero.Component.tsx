import { Icon, LinkButton } from '@/components/atoms'
import type { LandingFleetItem, LandingQuickFeature } from '../Landing.Types'

const quickFeatures: LandingQuickFeature[] = [
  { id: 'temperature', label: 'Temperature Controlled', icon: 'thermometer' },
  { id: 'slots', label: 'Dynamic Slot Allocation', icon: 'layers' },
  { id: 'rescue', label: 'Emergency Re-allocation', icon: 'shield' },
  { id: 'response', label: 'Sub-minute Response', icon: 'zap' },
]

const fleetPreview: LandingFleetItem[] = [
  {
    id: 'T-001',
    truck: 'Truck T-001',
    meta: '-20°C Frozen',
    statusLabel: 'Online',
    statusTone: 'success',
    utilization: 78,
    temperature: 'frozen',
  },
  {
    id: 'T-002',
    truck: 'Truck T-002',
    meta: '2–8°C Chilled',
    statusLabel: 'Online',
    statusTone: 'success',
    utilization: 62,
    temperature: 'chilled',
  },
  {
    id: 'T-003',
    truck: 'Truck T-003',
    meta: '2–8°C Chilled',
    statusLabel: 'Online',
    statusTone: 'success',
    utilization: 45,
    temperature: 'chilled',
  },
]

export function LandingHero() {
  return (
    <section id="top" className="relative overflow-hidden bg-surface">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-10 lg:px-8 lg:py-20">
        <div className="flex flex-col items-start gap-6">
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
          <div className="overflow-hidden rounded-xl border border-border bg-brand-50 shadow-card">
            <img
              src="/images/hero-truck.svg"
              alt="ColdChain Pro refrigerated truck driving on a highway with mountains behind it"
              className="block h-auto w-full"
            />
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-lg border border-border bg-surface p-4 shadow-card sm:absolute sm:top-4 sm:right-4 sm:mt-0 sm:w-56 sm:flex-col sm:items-start sm:gap-2 sm:bg-surface/95 sm:shadow-popover sm:backdrop-blur">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <Icon name="thermometer" size={20} />
            </span>
            <div>
              <p className="m-0 text-sm font-medium text-text-secondary">Temperature Controlled</p>
              <p className="m-0 text-xl leading-tight font-bold text-text-primary">-20°C · 2–8°C</p>
              <p className="m-0 text-sm text-brand-700">Multiple zones</p>
            </div>
          </div>

          <div className="mt-4 hidden w-64 rounded-lg border border-border bg-surface/95 p-4 shadow-popover backdrop-blur md:absolute md:-bottom-6 md:left-4 md:mt-0 md:block">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="m-0 text-md font-semibold text-text-primary">Live Fleet</p>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-success">
                <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                On live
              </span>
            </div>
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {fleetPreview.map((item) => (
                <li key={item.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-text-primary">{item.truck}</span>
                    <span className="text-xs text-text-muted">{item.utilization}%</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-text-secondary">{item.meta}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                      <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                      {item.statusLabel}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand-100" aria-hidden="true">
                    <div className="h-full rounded-full bg-brand-600" style={{ width: `${item.utilization}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
