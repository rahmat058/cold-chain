import { cn } from '@/utils/ClassNames.Utils'
import type { RouteMapMarker, RouteMapMarkerTone, RouteMapProps } from './RouteMap.Types'

const cityCoordinates: Record<string, { x: number; y: number }> = {
  dhaka: { x: 220, y: 135 },
  chattogram: { x: 430, y: 235 },
  chittagong: { x: 430, y: 235 },
  sylhet: { x: 405, y: 80 },
  khulna: { x: 185, y: 235 },
  rajshahi: { x: 115, y: 145 },
  bogura: { x: 175, y: 85 },
  narayanganj: { x: 255, y: 160 },
}

const markerClasses: Record<RouteMapMarkerTone, string> = {
  healthy: 'fill-brand-600',
  warning: 'fill-warning',
  danger: 'fill-danger',
  neutral: 'fill-text-secondary',
}

const haloClasses: Record<RouteMapMarkerTone, string> = {
  healthy: 'fill-brand-500/15',
  warning: 'fill-warning/15',
  danger: 'fill-danger/15',
  neutral: 'fill-text-secondary/15',
}

function coordinatesFor(city: string | null | undefined, fallbackIndex: number) {
  if (city) {
    const known = cityCoordinates[city.trim().toLowerCase()]
    if (known) return known
  }
  const col = fallbackIndex % 3
  const row = Math.floor(fallbackIndex / 3)
  return { x: 270 + col * 80, y: 130 + row * 55 }
}

function markerPosition(marker: RouteMapMarker, index: number) {
  return coordinatesFor(marker.destination ?? marker.origin, index)
}

export function RouteMap({ markers, mapLabel = 'Fleet route map', className }: RouteMapProps) {
  return (
    <div className={cn('relative overflow-hidden rounded-lg border border-border bg-canvas', className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 560 300"
        role="img"
        aria-label={mapLabel}
        className="h-auto w-full">
        <rect width="560" height="300" className="fill-canvas" />
        <g className="stroke-border" strokeWidth="1" opacity="0.7">
          {Array.from({ length: 9 }, (_, index) => (
            <line key={`v-${index}`} x1={index * 70} y1="0" x2={index * 70} y2="300" />
          ))}
          {Array.from({ length: 5 }, (_, index) => (
            <line key={`h-${index}`} x1="0" y1={index * 75} x2="560" y2={index * 75} />
          ))}
        </g>
        <path
          d="M60 250 C140 205 150 120 230 105 C310 90 325 205 400 215 C455 222 490 250 560 240"
          fill="none"
          className="stroke-info/25"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M35 105 C110 85 165 45 245 55 C320 64 380 35 470 55 C510 64 535 82 560 95"
          fill="none"
          className="stroke-brand-500/10"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {markers.map((marker, index) => {
          if (!marker.origin || !marker.destination) return null
          const start = coordinatesFor(marker.origin, index)
          const end = coordinatesFor(marker.destination, index + 1)
          const midX = (start.x + end.x) / 2
          const midY = (start.y + end.y) / 2 - 28
          return (
            <path
              key={`route-${marker.id}`}
              d={`M${start.x} ${start.y} Q${midX} ${midY} ${end.x} ${end.y}`}
              fill="none"
              className="stroke-brand-500/60"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="5 6"
            />
          )
        })}
        {markers.map((marker, index) => {
          const position = markerPosition(marker, index)
          return (
            <g key={marker.id} transform={`translate(${position.x} ${position.y})`}>
              <circle r="14" className={haloClasses[marker.tone]} />
              <circle r="7" className={cn(markerClasses[marker.tone], 'stroke-surface')} strokeWidth="2.5" />
              <title>{marker.detail ? `${marker.label}: ${marker.detail}` : marker.label}</title>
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
