import type { ReactNode } from 'react'

export type LandingRevealTag = 'div' | 'section' | 'ul' | 'figure'

export interface LandingRevealProps {
  children: ReactNode
  as?: LandingRevealTag
  className?: string
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  stagger?: number
  delay?: number
  amount?: number
}

export interface LandingRevealItemProps {
  children: ReactNode
  as?: 'div' | 'li' | 'nav'
  className?: string
  'aria-label'?: string
}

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
