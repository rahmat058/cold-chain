import type { ReactNode } from 'react'
import type { TelemetryPayload, TelemetryResult, Truck, TruckSlots } from '@/services/trucks'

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

export interface TruckSlotsProps {
  data: TruckSlots | undefined
  isPending: boolean
  isError: boolean
  error: unknown
  isFetching: boolean
  onRetry: () => void
}

export interface TruckTelemetryFormValues {
  observedTemp: string
  source: string
  idempotencyKey: string
}

export interface TruckTelemetryFormProps {
  result: TelemetryResult | null
  apiError: string | null
  isSubmitting: boolean
  onSubmit: (payload: TelemetryPayload, idempotencyKey: string) => void
}

export interface TruckSectionHeadingProps {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
  titleId?: string
}
