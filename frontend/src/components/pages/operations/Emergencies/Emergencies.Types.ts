import type { CreateEmergencyPayload, EmergencyType, Severity } from '@/services/emergencies'
import type { Truck } from '@/services/trucks'

export interface EmergencyFormValues {
  truckId: string
  type: EmergencyType
  severity: Severity
  description: string
  observedTemp: string
}

export interface EmergencyFormProps {
  trucks: Truck[]
  pending: boolean
  serverError: string | null
  onCancel: () => void
  onSubmit: (payload: CreateEmergencyPayload) => void
}
