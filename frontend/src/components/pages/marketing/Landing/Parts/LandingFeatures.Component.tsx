import type { LandingFeature } from '../Landing.Types'

const features: LandingFeature[] = [
  {
    id: 'allocation',
    title: 'Real-time Slot Allocation',
    description: 'Book individual pallet slots across active trucks, not full truck rentals.',
    icon: '/icons/snowflake.svg',
  },
  {
    id: 'reallocation',
    title: 'Emergency Re-allocation',
    description: 'Auto rescue transfers when trucks fail, lose cooling, or face route disruptions.',
    icon: '/icons/rescue-planner.svg',
  },
  {
    id: 'spoilage',
    title: 'Zero Spoilage',
    description: 'Temperature monitoring and strict guarantees protect every shipment.',
    icon: '/icons/temperature-warning.svg',
  },
  {
    id: 'b2b',
    title: 'B2B Focused',
    description: 'Built for pharma, seafood, and perishable suppliers with full visibility.',
    icon: '/icons/shipments.svg',
  },
]

export function LandingFeatures() {
  return (
    <section id="features" className="bg-surface py-16 lg:py-20">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 flex max-w-2xl flex-col items-center gap-2 text-center">
          <h2 className="m-0 text-xxl leading-tight font-bold text-text-primary">Key Features</h2>
          <p className="m-0 text-md text-text-secondary">Everything you need for a reliable cold chain.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <article
              key={feature.id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-6 shadow-card">
              <img src={feature.icon} alt="" aria-hidden="true" className="size-14" />
              <h3 className="m-0 text-lg leading-tight font-semibold text-text-primary">{feature.title}</h3>
              <p className="m-0 text-md leading-normal text-text-secondary">{feature.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
