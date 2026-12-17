export type RouteMapMarkerTone = 'healthy' | 'warning' | 'danger' | 'neutral'

export interface RouteMapMarker {
  id: string
  label: string
  detail?: string
  tone: RouteMapMarkerTone
  origin?: string | null
  destination?: string | null
}

export interface RouteMapProps {
  markers: RouteMapMarker[]
  mapLabel?: string
  className?: string
}
