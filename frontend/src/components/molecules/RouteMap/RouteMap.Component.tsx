import { cn } from '@/utils/ClassNames.Utils'
import type { RouteMapMarker, RouteMapMarkerTone, RouteMapProps } from './RouteMap.Types'

const VIEWBOX_WIDTH = 380
const VIEWBOX_HEIGHT = 230
const MAP_PADDING = 36
const MAP_MIN_X = MAP_PADDING
const MAP_MAX_X = VIEWBOX_WIDTH - MAP_PADDING
const MAP_MIN_Y = MAP_PADDING
const MAP_MAX_Y = VIEWBOX_HEIGHT - MAP_PADDING
const MAP_CENTER_X = VIEWBOX_WIDTH / 2
const MAP_CENTER_Y = VIEWBOX_HEIGHT / 2
const MARKER_HALF_SIZE = 12

const markerPositions: Array<{ x: number; y: number }> = [
  { x: 58, y: 122 },
  { x: 148, y: 56 },
  { x: 304, y: 82 },
  { x: 232, y: 108 },
  { x: 110, y: 176 },
  { x: 330, y: 170 },
]

function markerPosition(index: number) {
  return markerPositions[index % markerPositions.length] ?? { x: 0, y: 0 }
}

type LocatedMarker = RouteMapMarker & { latitude: number; longitude: number }

interface MapBounds {
  minLat: number
  maxLat: number
  minLongitude: number
  maxLongitude: number
}

function isLocatedMarker(marker: RouteMapMarker): marker is LocatedMarker {
  return (
    typeof marker.latitude === 'number' &&
    Number.isFinite(marker.latitude) &&
    typeof marker.longitude === 'number' &&
    Number.isFinite(marker.longitude)
  )
}

function computeBounds(markers: LocatedMarker[]): MapBounds | null {
  if (markers.length === 0) return null
  const latitudes = markers.map((marker) => marker.latitude)
  const longitudes = markers.map((marker) => marker.longitude)
  return {
    minLat: Math.min(...latitudes),
    maxLat: Math.max(...latitudes),
    minLongitude: Math.min(...longitudes),
    maxLongitude: Math.max(...longitudes),
  }
}

function projectMarker(marker: RouteMapMarker, bounds: MapBounds | null): { x: number; y: number } | null {
  if (!isLocatedMarker(marker) || bounds === null) return null

  const longitudeRange = bounds.maxLongitude - bounds.minLongitude
  const latitudeRange = bounds.maxLat - bounds.minLat

  const x =
    longitudeRange === 0
      ? MAP_CENTER_X
      : MAP_MIN_X + ((marker.longitude - bounds.minLongitude) / longitudeRange) * (MAP_MAX_X - MAP_MIN_X)
  const y =
    latitudeRange === 0
      ? MAP_CENTER_Y
      : MAP_MIN_Y + ((bounds.maxLat - marker.latitude) / latitudeRange) * (MAP_MAX_Y - MAP_MIN_Y)

  return { x, y }
}

function roundCoordinate(value: number) {
  return Math.round(value * 100) / 100
}

function MarkerGlyph({ tone }: { tone: RouteMapMarkerTone }) {
  if (tone === 'danger') {
    return (
      <>
        <circle cx="12" cy="12" r="13" className="fill-accent-red opacity-20" />
        <path
          d="M12 2L22 19H2L12 2z"
          className="fill-accent-red stroke-surface"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <line x1="12" y1="8.5" x2="12" y2="12.5" className="stroke-surface" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="15.5" r="1.1" className="fill-surface" />
      </>
    )
  }

  if (tone === 'warning') {
    return (
      <>
        <circle cx="12" cy="12" r="11" className="fill-amber-500 stroke-surface" strokeWidth="2.5" />
        <path d="M7 13V9.5h6V13H7zm6 0h2l1.2 1.8V15H13v-2z" className="fill-surface" />
        <circle cx="9.2" cy="15.2" r="1.2" className="fill-surface" />
        <circle cx="14.5" cy="15.2" r="1.2" className="fill-surface" />
      </>
    )
  }

  if (tone === 'healthy') {
    return (
      <>
        <circle cx="12" cy="12" r="11" className="fill-brand-500 stroke-surface" strokeWidth="2.5" />
        <path d="M7 13V9.5h6V13H7zm6 0h2l1.2 1.8V15H13v-2z" className="fill-surface" />
        <circle cx="9.2" cy="15.2" r="1.2" className="fill-surface" />
        <circle cx="14.5" cy="15.2" r="1.2" className="fill-surface" />
      </>
    )
  }

  return <circle cx="12" cy="12" r="9" className="fill-slate-400 stroke-surface" strokeWidth="2" />
}

export function RouteMap({ markers, mapLabel = 'Fleet route map', className }: RouteMapProps) {
  const bounds = computeBounds(markers.filter(isLocatedMarker))

  return (
    <div
      className={cn('relative h-full overflow-hidden rounded-xl border border-slate-200/60 bg-map-canvas', className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 380 230"
        role="img"
        aria-label={mapLabel}
        className="block h-full w-full"
        fill="none">
        <rect width="380" height="230" className="fill-map-canvas" />
        <path d="M0 40 L90 25 L140 85 L40 120 Z" className="fill-slate-200" opacity="0.55" />
        <path d="M230 10 L380 0 L380 95 L265 110 Z" className="fill-slate-200" opacity="0.5" />
        <path d="M100 165 L240 140 L270 230 L80 230 Z" className="fill-slate-200" opacity="0.45" />

        <path d="M0 60 Q100 50, 190 95 T380 80" className="stroke-surface" strokeWidth="5" />
        <path d="M0 155 Q120 130, 220 160 T380 135" className="stroke-surface" strokeWidth="4" />
        <path d="M75 0 L110 230" className="stroke-surface" strokeWidth="3.5" />
        <path d="M245 0 L215 230" className="stroke-surface" strokeWidth="4" />
        <path d="M320 0 L345 230" className="stroke-surface" strokeWidth="3" />

        <path
          d="M58 122 C95 112, 118 82, 148 56 C176 92, 200 112, 232 108 C258 104, 278 88, 304 82"
          className="stroke-brand-500"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M232 108 L295 152" className="stroke-blue-600" strokeWidth="2.5" strokeDasharray="5 5" opacity="0.7" />

        {markers.map((marker, index) => {
          const position = projectMarker(marker, bounds) ?? markerPosition(index)
          const translateX = roundCoordinate(position.x - MARKER_HALF_SIZE)
          const translateY = roundCoordinate(position.y - MARKER_HALF_SIZE)
          return (
            <g key={marker.id} data-marker-id={marker.id} transform={`translate(${translateX} ${translateY})`}>
              <title>{marker.detail ? `${marker.label}: ${marker.detail}` : marker.label}</title>
              <MarkerGlyph tone={marker.tone} />
            </g>
          )
        })}
      </svg>
      <ul className="sr-only">
        {markers.map((marker) => (
          <li key={marker.id}>
            {marker.label}
            {marker.detail ? ` — ${marker.detail}` : ''}
            {marker.origin && marker.destination ? ` (${marker.origin} to ${marker.destination})` : ''}
          </li>
        ))}
      </ul>
    </div>
  )
}
