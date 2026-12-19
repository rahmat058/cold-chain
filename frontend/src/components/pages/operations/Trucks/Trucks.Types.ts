import type { CreateTruckPayload, TruckStatus } from '@/services/trucks'

export interface TruckZoneFormValue {
  minTemp: string
  maxTemp: string
}

export interface TruckFormValues {
  truckNumber: string
  totalCapacity: string
  status: TruckStatus
  origin: string
  destination: string
  latitude: string
  longitude: string
  temperatureZones: TruckZoneFormValue[]
}

export interface LocationPickerProps {
  id: string
  value: string
  placeholder: string
  disabled?: boolean
  invalid?: boolean
  onSelect: (districtName: string) => void
}

export interface TruckFormProps {
  mode: 'create' | 'edit'
  truckNumber?: string
  initialValues: TruckFormValues
  pending: boolean
  serverError: string | null
  onCancel: () => void
  onSubmit: (payload: CreateTruckPayload) => void
}
