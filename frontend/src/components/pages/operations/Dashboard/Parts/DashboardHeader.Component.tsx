import { Icon } from '@/components/atoms'
import { formatDashboardStamp } from '../Dashboard.Services'

export function DashboardHeader() {
  const stamp = formatDashboardStamp(new Date().toISOString())

  return (
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 className="text-xxl leading-tight font-bold tracking-tight text-text-heading">Dashboard</h1>
        <p className="mt-1 text-md text-text-secondary">Real-time overview of your cold-chain operations</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-slate-700 shadow-card">
          <Icon name="calendar" size={16} className="shrink-0 text-text-muted" />
          <span suppressHydrationWarning>{stamp.date}</span>
          <span className="text-slate-300">|</span>
          <span suppressHydrationWarning className="text-text-secondary">
            {stamp.time}
          </span>
        </div>

        <div className="relative">
          <label htmlFor="dashboard-range" className="sr-only">
            Time range
          </label>
          <select
            id="dashboard-range"
            defaultValue="24h"
            className="cursor-pointer appearance-none rounded-lg border border-border bg-surface py-2 pr-8 pl-3 text-xs font-medium text-slate-700 shadow-card transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
          <Icon
            name="chevron-down"
            size={14}
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-text-muted"
          />
        </div>
      </div>
    </header>
  )
}
