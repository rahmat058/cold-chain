import { Icon, type IconName } from '@/components/atoms'

const highlights: Array<{ id: string; title: string; description: string; icon: IconName }> = [
  {
    id: 'slots',
    title: 'Real-time Slot Allocation',
    description: 'Book individual pallet slots across active trucks.',
    icon: 'layers',
  },
  {
    id: 'reallocation',
    title: 'Emergency Re-allocation',
    description: 'Auto rescue transfers when trucks fail or lose cooling.',
    icon: 'shield',
  },
  {
    id: 'spoilage',
    title: 'Zero Spoilage',
    description: 'Temperature monitoring and strict guarantees.',
    icon: 'zap',
  },
  {
    id: 'b2b',
    title: 'B2B Focused',
    description: 'Built for pharma, seafood and perishable suppliers.',
    icon: 'truck',
  },
]

export function LandingHighlights() {
  return (
    <section aria-label="Platform highlights" data-landing-reveal className="bg-hero py-14 sm:py-16">
      <div className="landing-container">
        <ul className="grid grid-cols-1 divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {highlights.map((highlight) => (
            <li key={highlight.id} className="flex flex-col items-center px-6 py-6 text-center sm:py-4">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-brand-100 bg-brand-50 shadow-tile-brand">
                <Icon name={highlight.icon} size={24} strokeWidth={2} className="text-brand-600" />
              </div>
              <h2 className="mb-1.5 text-[15px] font-bold text-text-heading">{highlight.title}</h2>
              <p className="max-w-[210px] text-sm leading-relaxed text-text-secondary">{highlight.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
