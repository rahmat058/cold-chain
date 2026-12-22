import type { ReactNode } from 'react'
import type { Truck } from '@/services/trucks'

export interface TruckDetailProps {
  truckId: string
}

export interface TruckDetailHeaderProps {
  truck: Truck
  highlighted?: boolean
}

export interface TruckCapacityBreakdownProps {
  truck: Truck
}

export interface TruckTemperatureZonesProps {
  truck: Truck
}

export interface TruckRouteLocationProps {
  truck: Truck
}

export interface TruckSectionHeadingProps {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
  titleId?: string
}
