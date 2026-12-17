'use client'

import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/atoms'
import { DashboardAlerts } from './Parts/DashboardAlerts.Component'
import { DashboardCharts } from './Parts/DashboardCharts.Component'
import { DashboardFleetMap } from './Parts/DashboardFleetMap.Component'
import { DashboardHeader } from './Parts/DashboardHeader.Component'
import { DashboardKpiRow } from './Parts/DashboardKpiRow.Component'
import { DashboardShipments } from './Parts/DashboardShipments.Component'
import { loadDashboardData } from './Dashboard.Services'
import type { DashboardProps } from './Dashboard.Types'

export function Dashboard({ onNavigate }: DashboardProps) {
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: loadDashboardData,
    retry: false,
  })

  if (isPending) {
    return (
      <section className="flex flex-col gap-6" aria-busy="true" aria-live="polite">
        <DashboardHeader />
        <p className="m-0 rounded-lg border border-border bg-surface p-6 text-text-secondary">
          Loading operations dashboard…
        </p>
      </section>
    )
  }

  if (isError) {
    return (
      <section className="flex flex-col gap-6">
        <DashboardHeader />
        <div
          className="flex flex-col gap-3 rounded-lg border border-danger/35 bg-danger/10 p-6 text-danger"
          role="alert">
          <p className="m-0">{error instanceof Error ? error.message : 'Unable to load the dashboard.'}</p>
          <Button variant="secondary" disabled={isFetching} onClick={() => void refetch()} className="self-start">
            {isFetching ? 'Retrying…' : 'Retry'}
          </Button>
        </div>
      </section>
    )
  }

  if (
    !data ||
    (data.overview.totalTrucks === 0 &&
      data.overview.totalPalletCapacity === 0 &&
      data.bookings.length === 0 &&
      data.emergencies.length === 0)
  ) {
    return (
      <section className="flex flex-col gap-6">
        <DashboardHeader />
        <p className="m-0 rounded-lg border border-border bg-surface p-6 text-text-secondary">
          No fleet data yet. Seed or add trucks to see live capacity.
        </p>
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <DashboardHeader />
      <DashboardKpiRow overview={data.overview} />
      <div className="grid gap-4 xl:grid-cols-3">
        <DashboardCharts overview={data.overview} bookings={data.bookings} />
        <DashboardFleetMap trucks={data.trucks} />
      </div>
      <DashboardShipments bookings={data.bookings} onViewAll={onNavigate ? () => onNavigate('bookings') : undefined} />
      <DashboardAlerts
        emergencies={data.emergencies}
        onViewAll={onNavigate ? () => onNavigate('emergencies') : undefined}
        onViewRescue={onNavigate ? () => onNavigate('rescue') : undefined}
      />
    </section>
  )
}
