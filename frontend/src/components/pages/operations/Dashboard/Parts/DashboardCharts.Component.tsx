'use client'

import { Cell, Pie, PieChart } from 'recharts'
import { cn } from '@/utils/ClassNames.Utils'
import { colors } from '@/styles/tokens'
import { buildTemperatureBuckets } from '../Dashboard.Services'
import type { DashboardChartsProps, TemperatureBucketKey } from '../Dashboard.Types'

const chartColors: Record<TemperatureBucketKey, string> = {
  frozen: colors.temperature.frozen,
  chilled: colors.temperature.chilled,
  ambient: colors.temperature.ambient,
}

const dotClasses: Record<TemperatureBucketKey, string> = {
  frozen: 'bg-temp-frozen',
  chilled: 'bg-temp-chilled',
  ambient: 'bg-temp-ambient',
}

export function DashboardCharts({ bookings }: DashboardChartsProps) {
  const buckets = buildTemperatureBuckets(bookings)
  const totalPallets = buckets.reduce((sum, bucket) => sum + bucket.pallets, 0)
  const chartData = buckets.map((bucket) => ({ ...bucket }))

  return (
    <div
      className="flex flex-col justify-between rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card lg:col-span-3"
      role="region"
      aria-labelledby="temperature-distribution-title">
      <h2 id="temperature-distribution-title" className="mb-4 text-base font-bold text-text-primary">
        Temperature Distribution
      </h2>

      {totalPallets > 0 ? (
        <>
          <div className="my-2 flex flex-col items-center justify-center">
            <div className="relative h-40 w-40" role="img" aria-label="Temperature distribution donut chart">
              <PieChart width={160} height={160} accessibilityLayer={false}>
                <Pie
                  data={chartData}
                  dataKey="pallets"
                  nameKey="label"
                  cx={80}
                  cy={80}
                  innerRadius={54}
                  outerRadius={72}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                  isAnimationActive={false}>
                  {chartData.map((entry) => (
                    <Cell key={entry.key} fill={chartColors[entry.key]} />
                  ))}
                </Pie>
              </PieChart>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl leading-none font-bold text-text-primary">
                  {totalPallets.toLocaleString()}
                </span>
                <span className="mt-1 block max-w-[90px] text-xs leading-tight font-medium text-slate-400">
                  Capacity (pallets)
                </span>
              </div>
            </div>
          </div>

          <ul className="mt-5 space-y-2.5 text-xs" aria-label="Temperature distribution summary">
            {buckets.map((bucket) => (
              <li key={bucket.key} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-slate-600">
                  <span
                    className={cn('h-2.5 w-2.5 shrink-0 rounded-full', dotClasses[bucket.key])}
                    aria-hidden="true"
                  />
                  {bucket.label}
                </span>
                <span className="font-semibold text-text-primary">
                  {bucket.pallets.toLocaleString()}{' '}
                  <span className="font-normal text-slate-400">({bucket.percent}%)</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
          No allocated cargo yet. Book a shipment to see the temperature split.
        </p>
      )}
    </div>
  )
}
