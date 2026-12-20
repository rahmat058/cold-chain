import { Icon } from '@/components/atoms'
import { LandingBar } from './LandingBar.Component'
import { LandingReveal } from './LandingReveal.Component'
import { LandingRevealItem } from './LandingRevealItem.Component'

const quickFeatures = [
  { id: 'temperature', label: 'Temperature controlled', icon: 'thermometer' as const },
  { id: 'slots', label: 'Dynamic slot allocation', icon: 'layers' as const },
  { id: 'rescue', label: 'Emergency re-allocation', icon: 'route' as const },
  { id: 'response', label: 'Sub-minute response', icon: 'clock' as const },
]

const splitRows = [
  { id: 'truck-a', label: 'Truck A', detail: '4 of 4 pallets', percent: 100 },
  { id: 'truck-b', label: 'Truck B', detail: '2 of 3 pallets', percent: 67 },
]

const secondaryFeatures = [
  {
    id: 'spoilage',
    title: 'Zero-Spillage Guarantee',
    description: 'Atomic booking rolls back instead of overselling.',
    icon: 'shield' as const,
  },
  {
    id: 'recovery',
    title: 'Instant Disruption Recovery',
    description: 'Deterministic rescue plans for cooling failures.',
    icon: 'zap' as const,
  },
  {
    id: 'visibility',
    title: 'Full Visibility',
    description: 'Temperature tracking and alerts at every step.',
    icon: 'layers' as const,
  },
]

export function LandingFeatures() {
  return (
    <section id="features" className="bg-surface py-24 sm:py-32">
      <div className="landing-container">
        <LandingReveal className="max-w-3xl" stagger={0.06}>
          <LandingRevealItem>
            <h2 className="min-w-0 text-3xl font-extrabold tracking-tight text-balance break-words text-text-heading sm:text-4xl lg:text-5xl">
              Key Features
            </h2>
          </LandingRevealItem>
          <LandingRevealItem>
            <p className="mt-3 text-base text-pretty text-text-secondary sm:text-lg">Built for reliable cold chains.</p>
          </LandingRevealItem>
        </LandingReveal>

        <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-10 lg:grid-cols-12">
          <div id="how-it-works" className="min-w-0 lg:col-span-7">
            <LandingReveal stagger={0.06}>
              <LandingRevealItem className="flex items-center gap-2.5">
                <Icon name="layers" size={20} strokeWidth={2} className="shrink-0 text-brand-600" />
                <h3 className="min-w-0 text-xl font-extrabold tracking-tight text-balance break-words text-text-heading sm:text-2xl">
                  Dynamic Slot Allocation
                </h3>
              </LandingRevealItem>
              <LandingRevealItem>
                <p className="mt-2 max-w-[52ch] text-base text-pretty text-text-secondary">
                  Book individual pallet slots across active trucks, not full truck rentals.
                </p>
              </LandingRevealItem>

              <LandingRevealItem>
                <div className="mt-6 rounded-2xl border border-border bg-surface-subtle p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-text-heading">6-pallet split example</p>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-text-heading">
                      <Icon name="circle-check" size={14} strokeWidth={2} className="text-success" />
                      Confirmed
                    </span>
                  </div>

                  <div className="mt-5 space-y-4">
                    {splitRows.map((row, index) => (
                      <div key={row.id}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="font-semibold text-text-heading">{row.label}</span>
                          <span className="text-text-secondary tabular-nums">{row.detail}</span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-border">
                          <LandingBar value={row.percent / 100} className="bg-brand-600" delay={index * 0.08} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <p className="mt-5 text-sm text-text-secondary">Allocated in full or rolled back atomically.</p>
                </div>
              </LandingRevealItem>
            </LandingReveal>
          </div>

          <LandingReveal
            as="ul"
            className="min-w-0 divide-y divide-border border-y border-border lg:col-span-5"
            stagger={0.06}>
            {secondaryFeatures.map((feature) => (
              <LandingRevealItem key={feature.id} as="li" className="flex items-start gap-4 py-5 sm:py-6">
                <Icon name={feature.icon} size={20} strokeWidth={2} className="mt-0.5 shrink-0 text-brand-600" />
                <div className="min-w-0">
                  <h3 className="min-w-0 text-base font-extrabold text-balance break-words text-text-heading sm:text-lg">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-base leading-relaxed text-pretty text-text-secondary">
                    {feature.description}
                  </p>
                </div>
              </LandingRevealItem>
            ))}
          </LandingReveal>
        </div>

        <LandingReveal
          as="ul"
          className="mt-12 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-border py-5 sm:grid-cols-4"
          stagger={0.06}>
          {quickFeatures.map((feature) => (
            <LandingRevealItem
              key={feature.id}
              as="li"
              className="flex items-center gap-2.5 text-sm font-semibold text-text-primary">
              <Icon name={feature.icon} size={16} strokeWidth={2} className="shrink-0 text-brand-600" />
              {feature.label}
            </LandingRevealItem>
          ))}
        </LandingReveal>
      </div>
    </section>
  )
}
