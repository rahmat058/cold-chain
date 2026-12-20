import type { ReactNode } from 'react'

export interface LandingBarProps {
  value: number
  className?: string
  delay?: number
}

export interface LandingRoutePathProps {
  d: string
  className?: string
  delay?: number
  duration?: number
  strokeWidth?: number
}

export interface LandingMapMarkerProps {
  transform: string
  truckId: string
  delay?: number
  children: ReactNode
}

export interface LandingParallaxProps {
  children: ReactNode
  className?: string
}
