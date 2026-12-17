import Link from 'next/link'
import { Icon } from '@/components/atoms'
import type { LandingIndustry } from '../Landing.Types'

const industries: LandingIndustry[] = [
  {
    id: 'pharma',
    title: 'Pharmaceuticals',
    description: 'Vaccines, biologics, critical medicines',
    image: '/images/industry-pharma.svg',
  },
  {
    id: 'seafood',
    title: 'Seafood Exporters',
    description: 'Fresh, frozen and live seafood',
    image: '/images/industry-seafood.svg',
  },
  {
    id: 'perishable',
    title: 'Perishable Foods',
    description: 'Fruits, vegetables, dairy and more',
    image: '/images/industry-perishable.svg',
  },
]

export function LandingIndustries() {
  return (
    <section id="industries" className="bg-surface py-16 lg:py-20">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 flex max-w-2xl flex-col items-center gap-2 text-center">
          <h2 className="m-0 text-xxl leading-tight font-bold text-text-primary">Supported Industries</h2>
          <p className="m-0 text-md text-text-secondary">
            Trusted by businesses that can&apos;t afford to lose time or product quality.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {industries.map((industry) => (
            <article
              key={industry.id}
              className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-card">
              <img
                src={industry.image}
                alt={`${industry.title} cold-chain cargo illustration`}
                className="h-48 w-full object-cover"
              />
              <div className="flex flex-1 flex-col gap-2 p-6">
                <h3 className="m-0 text-lg leading-tight font-semibold text-text-primary">{industry.title}</h3>
                <p className="m-0 text-md leading-normal text-text-secondary">{industry.description}</p>
                <div className="mt-4 flex justify-end">
                  <Link
                    href="/dashboard"
                    aria-label={`Explore ${industry.title}`}
                    className="inline-flex size-10 items-center justify-center rounded-full border border-brand-500/40 text-brand-600 transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
                    <Icon name="arrow-right" size={18} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
