import { cn } from '@/utils/ClassNames.Utils'
import type { RouteMapMarkerTone, RouteMapProps } from './RouteMap.Types'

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
          const position = markerPosition(index)
          return (
            <g key={marker.id} transform={`translate(${position.x - 12} ${position.y - 12})`}>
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
