import type { OperationsSection } from '@/components/templates'
import type { Booking } from '@/services/bookings'
import type { DashboardOverview } from '@/services/dashboard'
import type { Emergency } from '@/services/emergencies'
import type { Truck } from '@/services/trucks'

export interface DashboardData {
  overview: DashboardOverview
  trucks: Truck[]
  bookings: Booking[]
  emergencies: Emergency[]
}

export interface DashboardProps {
  onNavigate?: (section: OperationsSection) => void
}

export type TemperatureBucketKey = 'frozen' | 'chilled' | 'ambient'

export interface TemperatureBucket {
  key: TemperatureBucketKey
  label: string
  pallets: number
  percent: number
}

export interface DashboardKpiRowProps {
  overview: DashboardOverview
}

export interface DashboardChartsProps {
  overview: DashboardOverview
  bookings: Booking[]
}

export interface DashboardShipmentsProps {
  bookings: Booking[]
  onViewAll?: () => void
}

export interface DashboardAlertsProps {
  emergencies: Emergency[]
  onViewAll?: () => void
  onViewRescue?: () => void
}

export interface DashboardFleetMapProps {
  trucks: Truck[]
}

export interface DashboardSectionLinkProps {
  label: string
  onClick?: () => void
  disabled?: boolean
}
