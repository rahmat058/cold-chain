import Link from 'next/link'
import { Icon } from '@/components/atoms'
import { RouteMap, type RouteMapMarker, type RouteMapMarkerTone } from '@/components/molecules'
import type { Emergency, EmergencyType } from '@/services/emergencies'
import type { TruckStatus } from '@/services/trucks'
import type { DashboardFleetMapProps } from '../Dashboard.Types'
import { DashboardSectionLink } from './DashboardSectionLink.Component'

const statusMeta: Record<TruckStatus, { label: string; mapTone: RouteMapMarkerTone }> = {
  AVAILABLE: { label: 'Available', mapTone: 'healthy' },
  IN_TRANSIT: { label: 'In transit', mapTone: 'warning' },
  MAINTENANCE: { label: 'Maintenance', mapTone: 'warning' },
  OUT_OF_SERVICE: { label: 'Out of service', mapTone: 'danger' },
}

const emergencyTypeLabels: Record<EmergencyType, string> = {
  COOLING_FAILURE: 'Cooling unit failure',
  TEMPERATURE_BREACH: 'Temperature breach',
  BREAKDOWN: 'Breakdown',
  DELAY: 'Delay',
}

export function DashboardFleetMap({ trucks, emergencies = [] }: DashboardFleetMapProps) {
  const markers: RouteMapMarker[] = trucks.map((truck) => {
    const meta = statusMeta[truck.status]
    return {
      id: truck.id,
      label: truck.truckNumber,
      detail: `${meta.label} · ${truck.availablePallets}/${truck.totalCapacity} pallets`,
      tone: meta.mapTone,
      origin: truck.origin,
      destination: truck.destination,
      latitude: truck.latitude,
      longitude: truck.longitude,
    }
  })

  const activeEmergency: Emergency | undefined =
    emergencies.find((emergency) => emergency.status !== 'COMPLETED' && emergency.status !== 'CANCELLED') ??
    emergencies[0]
  const highlightedTruck =
    (activeEmergency ? trucks.find((truck) => truck.id === activeEmergency.truckId) : undefined) ??
    trucks.find((truck) => truck.status === 'OUT_OF_SERVICE') ??
    trucks.find((truck) => truck.status === 'MAINTENANCE') ??
    trucks[0]

  const overlayTruckNumber = activeEmergency?.truckNumber ?? highlightedTruck?.truckNumber
  const overlayDetail =
    activeEmergency?.type !== undefined
      ? emergencyTypeLabels[activeEmergency.type]
      : highlightedTruck
        ? `${statusMeta[highlightedTruck.status].label} · ${highlightedTruck.availablePallets}/${highlightedTruck.totalCapacity} pallets`
        : null
  const isAlert =
    Boolean(activeEmergency) ||
    highlightedTruck?.status === 'OUT_OF_SERVICE' ||
    highlightedTruck?.status === 'MAINTENANCE'
  const detailsHref = activeEmergency ? `/emergencies/${activeEmergency.id}` : '/trucks'

  return (
    <section
      className="flex flex-col rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card lg:col-span-4"
      aria-labelledby="live-fleet-map-title">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="live-fleet-map-title" className="text-base font-bold text-text-primary">
          Live Fleet Map
        </h2>
        <DashboardSectionLink label="View All" href="/trucks" />
      </div>

      {trucks.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
          No trucks are in the fleet yet.
        </p>
      ) : (
        <div className="relative min-h-[210px] flex-1 overflow-hidden rounded-xl border border-slate-200/60 bg-map-canvas">
          <RouteMap markers={markers} mapLabel="Live fleet route map" className="min-h-[210px] rounded-xl border-0" />

          {overlayTruckNumber && overlayDetail ? (
            <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white/95 p-3.5 shadow-popover backdrop-blur">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={
                    isAlert
                      ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-accent-red'
                      : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-brand-500'
                  }>
                  <Icon name={isAlert ? 'alert-triangle' : 'truck'} size={20} strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-text-primary">Truck #{overlayTruckNumber}</p>
                  <p className="truncate text-2xs text-slate-500">{overlayDetail}</p>
                </div>
              </div>
              <Link
                href={detailsHref}
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
                View Details
              </Link>
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}
