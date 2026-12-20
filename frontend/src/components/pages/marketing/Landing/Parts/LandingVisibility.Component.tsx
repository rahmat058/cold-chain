import Link from 'next/link'
import { Icon } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import { LandingBar } from './LandingBar.Component'
import { landingFleet } from './LandingFleet.Utils'
import { LandingMapMarker } from './LandingMapMarker.Component'
import { LandingReveal } from './LandingReveal.Component'
import { LandingRevealItem } from './LandingRevealItem.Component'
import { LandingRoutePath } from './LandingRoutePath.Component'

export function LandingVisibility() {
  return (
    <section id="visibility" aria-label="Track. Allocate. Rescue." className="bg-hero py-20 sm:py-28">
      <div className="landing-container">
        <div className="grid gap-x-8 gap-y-6 lg:grid-cols-12 lg:items-end">
          <LandingReveal className="min-w-0 lg:col-span-7" stagger={0.06}>
            <LandingRevealItem>
              <h2
                id="visibility-title"
                className="min-w-0 text-3xl font-extrabold tracking-tight text-balance break-words text-text-heading sm:text-4xl lg:text-5xl">
                Track capacity and incidents live
              </h2>
            </LandingRevealItem>
            <LandingRevealItem>
              <p className="mt-3 max-w-[56ch] text-base leading-relaxed text-pretty text-text-primary sm:text-lg">
                Live locations, temperatures and capacity, with cooling failure alerts.
              </p>
            </LandingRevealItem>
          </LandingReveal>

          <LandingReveal className="lg:col-span-5 lg:flex lg:justify-end">
            <Link
              href="/dashboard"
              className="group inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
              <span>Explore Dashboard</span>
              <Icon
                name="arrow-right"
                size={16}
                strokeWidth={2}
                className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none"
              />
            </Link>
          </LandingReveal>
        </div>

        <LandingReveal as="figure" className="mt-10">
          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
              <h3 className="min-w-0 text-base font-extrabold text-text-heading">Live Fleet</h3>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600">
                <Icon name="snowflake" size={14} strokeWidth={2} />
                from active allocations
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="border-b border-border p-5 md:col-span-6 md:border-r md:border-b-0">
                <LandingReveal as="ul" className="divide-y divide-border" stagger={0.06}>
                  {landingFleet.map((row, index) => (
                    <LandingRevealItem
                      key={row.id}
                      as="li"
                      className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                      <div className="flex min-w-0 items-center gap-3">
                        <Icon name="truck" size={18} strokeWidth={2} className="shrink-0 text-brand-600" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-text-heading">{row.name}</p>
                          <p className="text-xs text-text-secondary tabular-nums">
                            {row.temperature}, {row.capacity}
                          </p>
                          <div className="mt-1.5 h-1.5 w-full max-w-40 overflow-hidden rounded-full bg-border">
                            <LandingBar
                              value={row.percent}
                              className={row.status === 'Online' ? 'bg-brand-600' : 'bg-warning'}
                              delay={index * 0.08}
                            />
                          </div>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-text-heading',
                          row.status === 'Online' ? 'bg-success/10' : 'bg-warning/10',
                        )}>
                        {row.status}
                      </span>
                    </LandingRevealItem>
                  ))}
                </LandingReveal>
              </div>

              <div className="relative min-h-[260px] overflow-hidden bg-map-surface md:col-span-6">
                <svg
                  viewBox="0 0 260 240"
                  className="h-full w-full"
                  fill="none"
                  preserveAspectRatio="xMidYMid slice"
                  role="img"
                  aria-label="Live fleet route map">
                  <rect width="260" height="240" className="fill-map-land" />
                  <path
                    d="M0 55 L260 35 M0 145 L260 120 M70 0 L95 240 M180 0 L155 240"
                    className="stroke-map-road"
                    strokeWidth="3"
                  />
                  <LandingRoutePath
                    d="M48 148 C82 142, 98 182, 134 156 C168 130, 174 88, 204 68"
                    className="stroke-brand-600"
                    strokeWidth={3.2}
                    delay={0.15}
                  />
                  <LandingMapMarker transform="translate(36, 126)" truckId="T-001" delay={0.15}>
                    <path
                      d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 19 12 19s12-10.5 12-19c0-6.63-5.37-12-12-12z"
                      className="fill-brand-600 stroke-surface"
                      strokeWidth="2"
                    />
                    <circle cx="12" cy="12" r="4" className="fill-surface" />
                  </LandingMapMarker>
                  <LandingMapMarker transform="translate(122, 134)" truckId="T-002" delay={0.25}>
                    <path
                      d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 19 12 19s12-10.5 12-19c0-6.63-5.37-12-12-12z"
                      className="fill-brand-600 stroke-surface"
                      strokeWidth="2"
                    />
                    <circle cx="12" cy="12" r="4" className="fill-surface" />
                  </LandingMapMarker>
                  <LandingMapMarker transform="translate(150, 84)" truckId="T-003" delay={0.35}>
                    <path
                      d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 19 12 19s12-10.5 12-19c0-6.63-5.37-12-12-12z"
                      className="fill-brand-600 stroke-surface"
                      strokeWidth="2"
                    />
                    <circle cx="12" cy="12" r="4" className="fill-surface" />
                  </LandingMapMarker>
                  <LandingMapMarker transform="translate(192, 46)" truckId="T-004" delay={0.45}>
                    <path
                      d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 19 12 19s12-10.5 12-19c0-6.63-5.37-12-12-12z"
                      className="fill-warning stroke-surface"
                      strokeWidth="2"
                    />
                    <circle cx="12" cy="12" r="4" className="fill-surface" />
                  </LandingMapMarker>
                </svg>
              </div>
            </div>
          </div>

          <figcaption className="mt-3 flex flex-wrap items-center gap-x-1.5 text-xs text-text-primary">
            <span className="font-semibold text-brand-600">Real-Time Visibility</span>
            <span>from active allocations and truck status.</span>
          </figcaption>
        </LandingReveal>
      </div>
    </section>
  )
}
