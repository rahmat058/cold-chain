import { Button, Icon } from '@/components/atoms'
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
}

export function DashboardFleetMap({ trucks, emergencies = [], onViewAll, onViewDetails }: DashboardFleetMapProps) {
  const markers: RouteMapMarker[] = trucks.map((truck) => {
    const meta = statusMeta[truck.status]
    return {
      id: truck.id,
      label: truck.truckNumber,
      detail: `${meta.label} · ${truck.availablePallets}/${truck.totalCapacity} pallets`,
      tone: meta.mapTone,
      origin: truck.origin,
      destination: truck.destination,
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

  return (
    <article
      className="flex flex-col rounded-xl border border-border bg-surface p-5 shadow-card lg:col-span-4"
      aria-labelledby="live-fleet-map-title">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="live-fleet-map-title" className="text-lg font-bold text-text-heading">
          Live Fleet Map
        </h2>
        <DashboardSectionLink label="View All" onClick={onViewAll} disabled={!onViewAll} />
      </div>

      {trucks.length === 0 ? (
        <p className="rounded-md border border-border bg-surface-subtle p-4 text-md text-text-secondary">
          No trucks are in the fleet yet.
        </p>
      ) : (
        <div className="relative min-h-64 flex-1 overflow-hidden">
          <RouteMap
            markers={markers}
            mapLabel="Live fleet route map"
            className="h-full min-h-64 rounded-xl border-border/60"
          />

          {overlayTruckNumber && overlayDetail ? (
            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-xl border border-border bg-surface/95 p-3 shadow-popover backdrop-blur">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={
                    isAlert
                      ? 'flex size-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-accent-red'
                      : 'flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600'
                  }>
                  <Icon name={isAlert ? 'alert-triangle' : 'truck'} size={20} strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-text-heading">Truck #{overlayTruckNumber}</p>
                  <p className="truncate text-xs text-text-secondary">{overlayDetail}</p>
                </div>
              </div>
              <Button
                size="sm"
                onClick={onViewDetails}
                disabled={!onViewDetails}
                className="shrink-0 rounded-lg bg-brand-500 px-3 text-xs shadow-sm hover:bg-brand-600">
                View Details
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </article>
  )
}
