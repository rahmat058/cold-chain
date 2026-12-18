import { Icon, Label, Select } from '@/components/atoms'
import { formatDashboardStamp } from '../Dashboard.Services'
import type { DashboardHeaderProps, DashboardRange } from '../Dashboard.Types'

const rangeOptions = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
]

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

        <div>
          <Label htmlFor="dashboard-range" className="sr-only">
            Time range
          </Label>
          <Select
            id="dashboard-range"
            value={range}
            onValueChange={(value) => onRangeChange(value as DashboardRange)}
            options={rangeOptions}
            className="w-auto min-w-[140px] bg-white py-2 pr-8 pl-3.5 text-xs font-medium shadow-soft"
          />
        </div>
      </div>
    </div>
  )
}
