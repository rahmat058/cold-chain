'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/atoms'
import { MainLayout } from '@/components/templates'
import { DashboardCharts } from './Parts/DashboardCharts.Component'
import { DashboardFleetMap } from './Parts/DashboardFleetMap.Component'
import { DashboardHeader } from './Parts/DashboardHeader.Component'
import { DashboardKpiRow } from './Parts/DashboardKpiRow.Component'
import { DashboardShipments } from './Parts/DashboardShipments.Component'
import { filterByTimeRange, loadDashboardData } from './Dashboard.Services'
import type { DashboardRange } from './Dashboard.Types'

export function Dashboard() {
  const [range, setRange] = useState<DashboardRange>('24h')
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: loadDashboardData,
    retry: false,
  })

  const alertCount = data?.overview.activeEmergencies ?? 0

  if (isPending) {
    return (
      <MainLayout active="overview" alertCount={alertCount}>
        <div className="space-y-6" aria-busy="true" aria-live="polite">
          <DashboardHeader range={range} onRangeChange={setRange} />
          <p className="rounded-2xl border border-slate-200/70 bg-white p-6 text-sm text-slate-500 shadow-card">
            Loading operations dashboard…
          </p>
        </div>
      </MainLayout>
    )
  }

  if (isError) {
    return (
      <MainLayout active="overview" alertCount={alertCount}>
        <div className="space-y-6">
          <DashboardHeader range={range} onRangeChange={setRange} />
          <div
            className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 shadow-card"
            role="alert">
            <p className="m-0">{error instanceof Error ? error.message : 'Unable to load the dashboard.'}</p>
            <Button variant="secondary" disabled={isFetching} onClick={() => void refetch()} className="self-start">
              {isFetching ? 'Retrying…' : 'Retry'}
            </Button>
          </div>
        </div>
      </MainLayout>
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
      <MainLayout active="overview" alertCount={alertCount}>
        <div className="space-y-6">
          <DashboardHeader range={range} onRangeChange={setRange} />
          <p className="rounded-2xl border border-slate-200/70 bg-white p-6 text-sm text-slate-500 shadow-card">
            No fleet data yet. Seed or add trucks to see live capacity.
          </p>
        </div>
      </MainLayout>
    )
  }

  const rangeBookings = filterByTimeRange(
    data.bookings,
    range,
    (booking) => booking.status === 'CONFIRMED' || booking.status === 'DISRUPTED',
  )
  const rangeEmergencies = filterByTimeRange(
    data.emergencies,
    range,
    (emergency) => emergency.status !== 'COMPLETED' && emergency.status !== 'CANCELLED',
  )

  return (
    <MainLayout active="overview" alertCount={alertCount}>
      <div className="space-y-6">
        <DashboardHeader range={range} onRangeChange={setRange} />
        <DashboardKpiRow overview={data.overview} />
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12" aria-label="Operations overview">
          <DashboardCharts bookings={rangeBookings} />
          <DashboardShipments bookings={rangeBookings} />
          <DashboardFleetMap trucks={data.trucks} emergencies={rangeEmergencies} />
        </section>
      </div>
    </MainLayout>
  )
}
