import { cn } from '@/utils/ClassNames.Utils'
import { buildTemperatureBuckets } from '../Dashboard.Services'
import type { DashboardChartsProps, TemperatureBucketKey } from '../Dashboard.Types'

const barClasses: Record<TemperatureBucketKey, string> = {
  frozen: 'bg-brand-600',
  chilled: 'bg-info',
  ambient: 'bg-warning',
}

const dotClasses: Record<TemperatureBucketKey, string> = {
  frozen: 'bg-brand-600',
  chilled: 'bg-info',
  ambient: 'bg-warning',
}

export function DashboardCharts({ overview, bookings }: DashboardChartsProps) {
  const total = overview.totalPalletCapacity
  const allocated = Math.min(overview.allocatedPallets, total)
  const available = Math.max(overview.availablePallets, 0)
  const usedPercent = total > 0 ? Math.round((allocated / total) * 100) : 0
  const freePercent = Math.max(0, 100 - usedPercent)

  const buckets = buildTemperatureBuckets(bookings)
  const totalPallets = buckets.reduce((sum, bucket) => sum + bucket.pallets, 0)
  const maxPallets = Math.max(1, ...buckets.map((bucket) => bucket.pallets))

  return (
    <>
      <article
        className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 shadow-card"
        aria-labelledby="utilization-title">
        <div className="flex flex-col gap-1">
          <h2 id="utilization-title" className="m-0 text-lg leading-tight font-semibold text-text-primary">
            Pallet Slot Utilization
          </h2>
          <p className="m-0 text-sm text-text-secondary">Allocated capacity across active trucks</p>
        </div>
        {total > 0 ? (
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
            <div className="relative size-40 shrink-0">
              <svg viewBox="0 0 160 160" className="size-full -rotate-90" aria-hidden="true">
                <circle cx="80" cy="80" r="62" fill="none" strokeWidth="18" className="stroke-brand-100" />
                <circle
                  cx="80"
                  cy="80"
                  r="62"
                  fill="none"
                  strokeWidth="18"
                  strokeLinecap={usedPercent > 0 ? 'round' : 'butt'}
                  pathLength={100}
                  strokeDasharray={`${usedPercent} ${Math.max(0, 100 - usedPercent)}`}
                  className="stroke-brand-600"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-display leading-tight font-bold text-text-primary">{usedPercent}%</span>
                <span className="text-sm text-text-secondary">Utilized</span>
              </div>
            </div>
            <ul className="m-0 flex w-full list-none flex-col gap-3 p-0">
              <li className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-2 text-md text-text-secondary">
                  <span className="size-2.5 rounded-full bg-brand-600" aria-hidden="true" />
                  Allocated pallets
                </span>
                <span className="text-md font-semibold text-text-primary">
                  {allocated.toLocaleString()} · {usedPercent}%
                </span>
              </li>
              <li className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-2 text-md text-text-secondary">
                  <span className="size-2.5 rounded-full bg-brand-100" aria-hidden="true" />
                  Available slots
                </span>
                <span className="text-md font-semibold text-text-primary">
                  {available.toLocaleString()} · {freePercent}%
                </span>
              </li>
              <li className="flex items-start justify-between gap-3 border-t border-border pt-3">
                <span className="flex items-center gap-2 text-md text-text-secondary">
                  <span className="size-2.5 rounded-full border border-border bg-surface" aria-hidden="true" />
                  Total capacity
                </span>
                <span className="text-md font-semibold text-text-primary">{total.toLocaleString()} pallets</span>
              </li>
            </ul>
          </div>
        ) : (
          <p className="m-0 rounded-md border border-border bg-canvas p-4 text-md text-text-secondary">
            No pallet capacity has been added yet.
          </p>
        )}
      </article>

      <article
        className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 shadow-card"
        aria-labelledby="temperature-title">
        <div className="flex flex-col gap-1">
          <h2 id="temperature-title" className="m-0 text-lg leading-tight font-semibold text-text-primary">
            Temperature Distribution
          </h2>
          <p className="m-0 text-sm text-text-secondary">Allocated pallets by required temperature range</p>
        </div>
        {totalPallets > 0 ? (
          <div className="flex flex-col gap-3">
            <div className="flex h-52 items-end gap-4 border-b border-l border-border px-3 pt-2">
              {buckets.map((bucket) => {
                const barHeight =
                  bucket.pallets === 0 ? 0 : Math.max(10, Math.round((bucket.pallets / maxPallets) * 100))
                return (
                  <div key={bucket.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        className="flex w-full max-w-14 flex-col items-center justify-end gap-1"
                        style={{ height: `${barHeight}%` }}>
                        <span className="text-sm leading-none font-semibold text-text-primary">{bucket.pallets}</span>
                        <div className={cn('w-full flex-1 rounded-t-md', barClasses[bucket.key])} />
                      </div>
                    </div>
                    <span className="text-center text-sm leading-tight text-text-secondary">{bucket.label}</span>
                  </div>
                )
              })}
            </div>
            <ul
              className="m-0 flex list-none flex-wrap gap-x-4 gap-y-2 p-0"
              aria-label="Temperature distribution counts">
              {buckets.map((bucket) => (
                <li key={bucket.key} className="flex items-center gap-2 text-sm text-text-secondary">
                  <span className={cn('size-2.5 rounded-full', dotClasses[bucket.key])} aria-hidden="true" />
                  {bucket.label}: {bucket.pallets} pallets ({bucket.percent}%)
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="m-0 rounded-md border border-border bg-canvas p-4 text-md text-text-secondary">
            No allocated cargo yet. Book a shipment to see the temperature split.
          </p>
        )}
      </article>
    </>
  )
}
