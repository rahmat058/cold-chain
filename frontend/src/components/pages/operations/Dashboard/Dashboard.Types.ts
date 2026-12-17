import type { Booking } from '@/services/bookings'
import type { DashboardOverview } from '@/services/dashboard'
import type { Emergency } from '@/services/emergencies'
import type { Truck } from '@/services/trucks'

export type DashboardRange = '24h' | '7d' | '30d'

export interface DashboardData {
  overview: DashboardOverview
  trucks: Truck[]
  bookings: Booking[]
  emergencies: Emergency[]
}

export type TemperatureBucketKey = 'frozen' | 'chilled' | 'ambient'

export interface TemperatureBucket {
  key: TemperatureBucketKey
  label: string
  pallets: number
  percent: number
}

export interface DashboardHeaderProps {
  range: DashboardRange
  onRangeChange: (range: DashboardRange) => void
}

export interface DashboardKpiRowProps {
  overview: DashboardOverview
}

export interface DashboardChartsProps {
  bookings: Booking[]
}

export interface DashboardShipmentsProps {
  bookings: Booking[]
}

export interface DashboardFleetMapProps {
  trucks: Truck[]
  emergencies?: Emergency[]
}

export interface DashboardSectionLinkProps {
  label: string
  href: string
}
