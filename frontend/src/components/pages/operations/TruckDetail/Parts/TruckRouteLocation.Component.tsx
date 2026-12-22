import { Badge, Icon } from '@/components/atoms'
import { RouteMap, type RouteMapMarker, type RouteMapMarkerTone } from '@/components/molecules'
import type { TruckStatus } from '@/services/trucks'
import { truckStatusMeta } from '@/utils/Status.Utils'
import type { TruckRouteLocationProps } from '../TruckDetail.Types'
import { TruckSectionHeading } from './TruckSectionHeading.Component'

const MARKER_TONES: Record<TruckStatus, RouteMapMarkerTone> = {
  AVAILABLE: 'healthy',
  IN_TRANSIT: 'neutral',
  MAINTENANCE: 'warning',
  OUT_OF_SERVICE: 'danger',
}

const formatCoordinate = (value: number | null): string =>
  typeof value === 'number' && Number.isFinite(value) ? value.toFixed(4) : 'Not set'

export function TruckRouteLocation({ truck }: TruckRouteLocationProps) {
  const status = truckStatusMeta[truck.status]
  const routeLabel = truck.origin && truck.destination ? `${truck.origin} → ${truck.destination}` : null
  const hasCoordinates = typeof truck.latitude === 'number' && typeof truck.longitude === 'number'
  const marker: RouteMapMarker = {
    id: truck.id,
    label: truck.truckNumber,
    detail: routeLabel ? `${routeLabel} · ${status.label}` : status.label,
    tone: MARKER_TONES[truck.status],
    origin: truck.origin,
    destination: truck.destination,
    latitude: truck.latitude,
    longitude: truck.longitude,
  }

  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="route-location-title">
      <TruckSectionHeading
        icon={<Icon name="route" size={18} strokeWidth={1.9} />}
        title="Route & location"
        titleId="route-location-title"
        description="Lane and coordinates used for capacity planning and rescue candidate matching."
        action={<Badge label={routeLabel ? 'Route configured' : 'No route'} tone={routeLabel ? 'info' : 'neutral'} />}
      />

      {routeLabel ? (
        <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-brand-50/50 p-4">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="m-0 text-2xs font-semibold tracking-wide text-brand-700/70 uppercase">Origin</p>
              <p className="mt-1 mb-0 flex items-center gap-1.5 text-sm font-bold text-text-primary">
                <Icon name="map-pin" size={14} strokeWidth={2} className="shrink-0 text-brand-500" />
                <span className="truncate">{truck.origin}</span>
              </p>
            </div>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-brand-600 shadow-soft ring-1 ring-brand-100">
              <Icon name="route" size={15} strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1 text-right">
              <p className="m-0 text-2xs font-semibold tracking-wide text-sky-700/70 uppercase">Destination</p>
              <p className="mt-1 mb-0 flex items-center justify-end gap-1.5 text-sm font-bold text-text-primary">
                <span className="truncate">{truck.destination}</span>
                <Icon name="map-pin" size={14} strokeWidth={2} className="shrink-0 text-sky-500" />
              </p>
            </div>
          </div>
        </div>
      ) : (
        <p className="m-0 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-500">
          No origin and destination route is configured for this truck.
        </p>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <p className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">Latitude</p>
          <p className="mt-1 mb-0 font-mono text-sm font-semibold text-text-primary">
            {formatCoordinate(truck.latitude)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <p className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">Longitude</p>
          <p className="mt-1 mb-0 font-mono text-sm font-semibold text-text-primary">
            {formatCoordinate(truck.longitude)}
          </p>
        </div>
      </div>

      {hasCoordinates ? (
        <div className="mt-3 h-56 overflow-hidden rounded-xl">
          <RouteMap markers={[marker]} mapLabel={`Location map for ${truck.truckNumber}`} className="h-full w-full" />
        </div>
      ) : (
        <div className="mt-3 flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
          <span className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <Icon name="map-pin" size={18} strokeWidth={2} />
          </span>
          <p className="m-0 text-sm font-semibold text-text-primary">No coordinates configured</p>
          <p className="m-0 text-xs leading-relaxed text-slate-500">
            Add latitude and longitude from the trucks list to plot this truck for route matching and rescue planning.
          </p>
        </div>
      )}
    </section>
  )
}
