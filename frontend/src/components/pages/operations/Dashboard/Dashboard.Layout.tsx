import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/atoms'
import { loadDashboard } from './Dashboard.Services'
import type { DashboardMetric } from './Dashboard.Types'

const metrics: DashboardMetric[] = [
  { key: 'totalTrucks', label: 'Total trucks', unit: '' },
  { key: 'availableTrucks', label: 'Available trucks', unit: '' },
  { key: 'activeBookings', label: 'Active bookings', unit: '' },
  { key: 'activeEmergencies', label: 'Active emergencies', unit: '' },
  { key: 'pendingRescuePlans', label: 'Pending rescue plans', unit: '' },
  { key: 'totalPalletCapacity', label: 'Total pallet capacity', unit: 'pallets' },
  { key: 'allocatedPallets', label: 'Allocated pallets', unit: 'pallets' },
  { key: 'availablePallets', label: 'Available pallets', unit: 'pallets' },
]

export function Dashboard() {
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: loadDashboard,
    retry: false,
  })

  if (isPending) {
    return (
      <section className="flex flex-col gap-6" aria-busy="true" aria-live="polite">
        <p className="m-0 rounded-lg border border-border bg-surface p-6 text-text-secondary">
          Loading operations overview…
        </p>
      </section>
    )
  }

  if (isError) {
    return (
      <section className="flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="m-0 text-display leading-tight font-bold">Operations overview</h1>
        </header>
        <div
          className="flex flex-col gap-3 rounded-lg border border-danger/35 bg-danger/10 p-6 text-danger"
          role="alert">
          <p className="m-0">{error instanceof Error ? error.message : 'Unable to load the dashboard.'}</p>
          <Button variant="secondary" disabled={isFetching} onClick={() => void refetch()}>
            {isFetching ? 'Retrying…' : 'Retry'}
          </Button>
        </div>
      </section>
    )
  }

  if (!data || (data.totalTrucks === 0 && data.totalPalletCapacity === 0)) {
    return (
      <section className="flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="m-0 text-display leading-tight font-bold">Operations overview</h1>
        </header>
        <p className="m-0 rounded-lg border border-border bg-surface p-6 text-text-secondary">
          No fleet data yet. Seed or add trucks to see live capacity.
        </p>
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="m-0 text-display leading-tight font-bold">Operations overview</h1>
        <p className="m-0 text-text-secondary">Live capacity, bookings and incident summary from the API.</p>
      </header>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        {metrics.map((metric) => (
          <article
            key={metric.key}
            className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-5 shadow-card">
            <p className="m-0 text-sm font-medium text-text-secondary">{metric.label}</p>
            <p className="m-0 flex items-baseline gap-2 text-display leading-tight font-bold">
              {data[metric.key]}
              {metric.unit ? <span className="text-sm font-normal text-text-muted">{metric.unit}</span> : null}
            </p>
          </article>
        ))}
      </div>
    </section>
  )
}
