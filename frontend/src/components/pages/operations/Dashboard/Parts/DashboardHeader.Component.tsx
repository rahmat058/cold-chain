import { Icon } from '@/components/atoms'
import { formatDateTime } from '../Dashboard.Services'

export function DashboardHeader() {
  const timestamp = formatDateTime(new Date().toISOString())

  return (
    <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-display leading-tight font-bold tracking-[-0.02em] text-text-primary">
          Operations Dashboard
        </h1>
        <p className="m-0 text-md text-text-secondary">Real-time overview of your cold chain operations</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span
          suppressHydrationWarning
          className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-secondary">
          <Icon name="calendar" size={16} />
          {timestamp}
        </span>
        <div className="relative">
          <label htmlFor="dashboard-range" className="sr-only">
            Time range
          </label>
          <select
            id="dashboard-range"
            defaultValue="24h"
            className="h-10 cursor-pointer appearance-none rounded-md border border-border bg-surface pr-9 pl-3 text-md text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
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
