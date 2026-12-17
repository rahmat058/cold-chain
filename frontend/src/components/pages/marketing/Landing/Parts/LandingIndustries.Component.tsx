import Link from 'next/link'
import { Icon } from '@/components/atoms'
import type { LandingIndustry } from '../Landing.Types'

const industries: LandingIndustry[] = [
  {
    id: 'pharma',
    title: 'Pharmaceuticals',
    description: 'Vaccines, biologics, critical medicines',
    image: '/images/landing-industry-pharmaceuticals.jpg',
    alt: 'Pharmaceutical vials and medicines',
  },
  {
    id: 'seafood',
    title: 'Seafood Exporters',
    description: 'Fresh, frozen and live seafood',
    image: '/images/landing-industry-seafood.jpg',
    alt: 'Fresh seafood on ice',
  },
  {
    id: 'perishable',
    title: 'Perishable Foods',
    description: 'Fruits, vegetables, dairy and more',
    image: '/images/landing-industry-perishables.jpg',
    alt: 'Fresh perishable fruits and vegetables',
  },
]

export function LandingIndustries() {
  return (
    <section id="industries" className="bg-surface pt-4 pb-20">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <h2 className="text-xxl font-bold tracking-tight text-text-heading sm:text-display">Supported Industries</h2>
          <p className="mt-2 text-md text-text-secondary">
            Trusted by businesses that can&apos;t afford to lose time or product quality.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {industries.map((industry) => (
            <article
              key={industry.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:transform-none">
              <div className="h-44 overflow-hidden bg-slate-100">
                <img
                  src={industry.image}
                  alt={industry.alt}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:group-hover:scale-100"
                />
              </div>
              <div className="flex flex-1 items-center justify-between gap-4 p-5">
                <div>
                  <h3 className="text-lg leading-tight font-bold text-text-heading">{industry.title}</h3>
                  <p className="mt-1 text-sm text-text-secondary sm:text-md">{industry.description}</p>
                </div>
                <Link
                  href="/dashboard"
                  aria-label={`Explore ${industry.title}`}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-brand-600 transition-colors hover:border-brand-600 hover:bg-brand-600 hover:text-text-on-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
                  <Icon name="arrow-right" size={16} strokeWidth={2} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
