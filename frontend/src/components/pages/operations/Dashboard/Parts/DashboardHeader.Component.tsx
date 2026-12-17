import { Icon } from '@/components/atoms'
import { formatDashboardStamp } from '../Dashboard.Services'
import type { DashboardHeaderProps, DashboardRange } from '../Dashboard.Types'

export function DashboardHeader({ range, onRangeChange }: DashboardHeaderProps) {
  const stamp = formatDashboardStamp(new Date().toISOString())

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">Dashboard</h1>
        <p className="mt-0.5 text-sm text-slate-500">Real-time overview of your cold-chain operations</p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-soft">
          <Icon name="calendar" size={16} strokeWidth={1.8} className="shrink-0 text-slate-400" />
          <span suppressHydrationWarning>{stamp.date}</span>
          <span className="text-slate-300">|</span>
          <span suppressHydrationWarning className="text-slate-500">
            {stamp.time}
          </span>
        </div>

        <div className="relative">
          <label htmlFor="dashboard-range" className="sr-only">
            Time range
          </label>
          <select
            id="dashboard-range"
            value={range}
            onChange={(event) => onRangeChange(event.target.value as DashboardRange)}
            className="cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white py-2 pr-8 pl-3.5 text-xs font-medium text-slate-700 shadow-soft transition-colors hover:bg-slate-50 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none">
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
          <Icon
            name="chevron-down"
            size={14}
            strokeWidth={2}
            className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400"
          />
        </div>
      </div>
    </div>
  )
}
