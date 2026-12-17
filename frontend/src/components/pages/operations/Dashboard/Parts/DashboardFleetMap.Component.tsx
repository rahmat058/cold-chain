import { Badge, type BadgeTone } from '@/components/atoms'
import { RouteMap, type RouteMapMarker, type RouteMapMarkerTone } from '@/components/molecules'
import type { TruckStatus } from '@/services/trucks'
import type { DashboardFleetMapProps } from '../Dashboard.Types'

const statusMeta: Record<TruckStatus, { label: string; tone: BadgeTone; mapTone: RouteMapMarkerTone }> = {
  AVAILABLE: { label: 'Available', tone: 'info', mapTone: 'healthy' },
  IN_TRANSIT: { label: 'In transit', tone: 'warning', mapTone: 'warning' },
  MAINTENANCE: { label: 'Maintenance', tone: 'warning', mapTone: 'warning' },
  OUT_OF_SERVICE: { label: 'Out of service', tone: 'danger', mapTone: 'danger' },
}

export function DashboardFleetMap({ trucks }: DashboardFleetMapProps) {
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

  const highlighted = trucks[0]

  return (
    <article
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 shadow-card"
      aria-labelledby="fleet-location-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="fleet-location-title" className="m-0 text-lg leading-tight font-semibold text-text-primary">
          Fleet Location
        </h2>
        <ul className="m-0 flex list-none flex-wrap items-center gap-3 p-0 text-sm text-text-secondary">
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-brand-600" aria-hidden="true" />
            Available
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-warning" aria-hidden="true" />
            Warning
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-danger" aria-hidden="true" />
            Out of service
          </li>
        </ul>
      </div>

      {trucks.length === 0 ? (
        <p className="m-0 rounded-md border border-border bg-canvas p-4 text-md text-text-secondary">
          No trucks are in the fleet yet.
        </p>
      ) : (
        <div className="relative">
          <RouteMap markers={markers} mapLabel="Fleet location map" />
          {highlighted ? (
            <div className="absolute top-3 right-3 hidden w-52 rounded-md border border-border bg-surface/95 p-3 shadow-popover backdrop-blur sm:block">
              <div className="flex items-center justify-between gap-2">
                <p className="m-0 text-md font-semibold text-text-primary">{highlighted.truckNumber}</p>
                <Badge label={statusMeta[highlighted.status].label} tone={statusMeta[highlighted.status].tone} />
              </div>
              <p className="m-0 mt-1 text-sm text-text-secondary">
                {highlighted.availablePallets}/{highlighted.totalCapacity} pallets available
              </p>
              {highlighted.origin && highlighted.destination ? (
                <p className="m-0 text-sm text-text-muted">
                  {highlighted.origin} → {highlighted.destination}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </article>
  )
}
