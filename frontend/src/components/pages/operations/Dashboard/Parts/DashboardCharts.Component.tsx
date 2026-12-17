import { cn } from '@/utils/ClassNames.Utils'
import { buildTemperatureBuckets } from '../Dashboard.Services'
import type { DashboardChartsProps, TemperatureBucketKey } from '../Dashboard.Types'

const chartToneClasses: Record<TemperatureBucketKey, { stroke: string; dot: string }> = {
  frozen: { stroke: 'stroke-temp-frozen', dot: 'bg-temp-frozen' },
  chilled: { stroke: 'stroke-temp-chilled', dot: 'bg-temp-chilled' },
  ambient: { stroke: 'stroke-temp-ambient', dot: 'bg-temp-ambient' },
}

const DONUT_RADIUS = 54
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS

export function DashboardCharts({ bookings }: DashboardChartsProps) {
  const buckets = buildTemperatureBuckets(bookings)
  const totalPallets = buckets.reduce((sum, bucket) => sum + bucket.pallets, 0)

  const segments = buckets.map((bucket, index) => {
    const length = (bucket.percent / 100) * DONUT_CIRCUMFERENCE
    const offset = buckets
      .slice(0, index)
      .reduce((sum, previous) => sum + (previous.percent / 100) * DONUT_CIRCUMFERENCE, 0)
    return { ...bucket, length, offset }
  })

  return (
    <article
      className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-card lg:col-span-3"
      aria-labelledby="temperature-distribution-title">
      <h2 id="temperature-distribution-title" className="mb-4 text-lg font-bold text-text-heading">
        Temperature Distribution
      </h2>

      {totalPallets > 0 ? (
        <>
          <div className="flex flex-col items-center justify-center">
            <div className="relative size-40">
              <svg
                viewBox="0 0 140 140"
                className="size-full -rotate-90"
                role="img"
                aria-label="Temperature distribution donut chart">
                <circle cx="70" cy="70" r={DONUT_RADIUS} fill="none" strokeWidth="18" className="stroke-slate-100" />
                {segments.map((segment) =>
                  segment.percent > 0 ? (
                    <circle
                      key={segment.key}
                      cx="70"
                      cy="70"
                      r={DONUT_RADIUS}
                      fill="none"
                      strokeWidth="18"
                      strokeDasharray={`${segment.length} ${DONUT_CIRCUMFERENCE}`}
                      strokeDashoffset={-segment.offset}
                      className={chartToneClasses[segment.key].stroke}
                    />
                  ) : null,
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xxl leading-none font-bold text-text-heading">
                  {totalPallets.toLocaleString()}
                </span>
                <span className="mt-1 text-xs font-medium text-text-muted">Pallets</span>
              </div>
            </div>
          </div>

          <ul className="mt-5 flex list-none flex-col gap-2 text-xs" aria-label="Temperature distribution summary">
            {buckets.map((bucket) => (
              <li key={bucket.key} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-text-secondary">
                  <span
                    className={cn('size-2 shrink-0 rounded-full', chartToneClasses[bucket.key].dot)}
                    aria-hidden="true"
                  />
                  {bucket.label}
                </span>
                <span className="font-semibold text-text-heading">
                  {bucket.pallets.toLocaleString()}{' '}
                  <span className="font-normal text-text-muted">({bucket.percent}%)</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="rounded-md border border-border bg-surface-subtle p-4 text-md text-text-secondary">
          No allocated cargo yet. Book a shipment to see the temperature split.
        </p>
      )}
    </article>
  )
}
