import Link from 'next/link'
import { Icon } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { LandingIndustry } from '../Landing.Types'
import { LandingReveal } from './LandingReveal.Component'
import { LandingRevealItem } from './LandingRevealItem.Component'

const industries: LandingIndustry[] = [
  {
    id: 'pharma',
    title: 'Pharmaceuticals',
    description: 'Vaccines, biologics, critical medicines',
    image: 'https://images.unsplash.com/photo-1763142843509-7a7312482073?auto=format&fit=crop&w=1200&h=800&q=80',
    alt: 'Medication vials and injection bottles prepared in a hospital pharmacy',
  },
  {
    id: 'seafood',
    title: 'Seafood Exporters',
    description: 'Fresh, frozen and live seafood',
    image: 'https://images.unsplash.com/photo-1764543603868-f61479375048?auto=format&fit=crop&w=1000&h=640&q=80',
    alt: 'Fresh seafood displayed on ice at a market',
  },
  {
    id: 'perishable',
    title: 'Perishable Foods',
    description: 'Fruits, vegetables, dairy and more',
    image: 'https://images.unsplash.com/photo-1788710320160-fd1661aa6c54?auto=format&fit=crop&w=1000&h=640&q=80',
    alt: 'Fresh peppers, zucchini, tomatoes and carrots on a market stall',
  },
]

export function LandingIndustries() {
  return (
    <section id="industries" className="bg-surface py-24 sm:py-32">
      <div className="landing-container">
        <LandingReveal className="max-w-2xl" stagger={0.06}>
          <LandingRevealItem>
            <h2 className="min-w-0 text-3xl font-extrabold tracking-tight text-balance break-words text-text-heading sm:text-4xl lg:text-5xl">
              Supported Industries
            </h2>
          </LandingRevealItem>
          <LandingRevealItem>
            <p className="mt-3 text-base text-pretty text-text-secondary sm:text-lg">
              Trusted by businesses that can’t afford to lose time or product quality.
            </p>
          </LandingRevealItem>
        </LandingReveal>

        <LandingReveal className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12" stagger={0.08}>
          {industries.map((industry, index) => (
            <LandingRevealItem
              key={industry.id}
              className={cn(
                'min-w-0',
                index === 0 && 'lg:col-span-7',
                index === 1 && 'lg:col-span-5',
                index === 2 && 'lg:col-span-12',
              )}>
              <Link
                href="/bookings"
                aria-label={`Explore ${industry.title}`}
                className={cn(
                  'group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-[translate,box-shadow] duration-300 ease-out will-change-[translate,box-shadow] hover:-translate-y-1 hover:shadow-xl hover:shadow-navy-950/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 active:translate-y-px motion-reduce:transform-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0',
                  index === 2 && 'lg:flex-row',
                )}>
                <div
                  className={cn(
                    'overflow-hidden bg-surface-subtle',
                    index < 2 && 'h-64 sm:h-80 lg:h-[400px]',
                    index === 2 && 'h-56 sm:h-64 lg:h-[300px] lg:w-1/2 lg:shrink-0',
                  )}>
                  <img
                    src={industry.image}
                    alt={industry.alt}
                    width={index === 0 ? 1200 : 1000}
                    height={index === 0 ? 800 : 640}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                </div>

                <div className="flex flex-1 items-center justify-between gap-4 p-5 sm:p-6">
                  <div className="min-w-0">
                    <h3 className="min-w-0 text-lg font-extrabold tracking-tight text-balance break-words text-text-heading sm:text-xl">
                      {industry.title}
                    </h3>
                    <p className="mt-1 text-sm text-pretty text-text-secondary sm:text-base">{industry.description}</p>
                  </div>
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-brand-600 transition-colors duration-300 group-hover:border-brand-600 group-hover:bg-brand-600 group-hover:text-text-on-brand motion-reduce:transition-none">
                    <Icon name="arrow-right" size={16} strokeWidth={2} />
                  </span>
                </div>
              </Link>
            </LandingRevealItem>
          ))}
        </LandingReveal>
      </div>
    </section>
  )
}
