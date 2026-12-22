import type { CreateEmergencyPayload, EmergencyType, Severity, UpdateEmergencyPayload } from '@/services/emergencies'
import type { Truck } from '@/services/trucks'

export interface EmergencyFormValues {
  truckId: string
  type: EmergencyType
  severity: Severity
  description: string
  observedTemp: string
  idempotencyKey: string
}

export type EmergencyFormMode = 'create' | 'edit'
export type EmergencyFormPayload = CreateEmergencyPayload | UpdateEmergencyPayload

export interface EmergencyFormProps {
  mode: EmergencyFormMode
  trucks: Truck[]
  truckNumber?: string
  initialValues: EmergencyFormValues
  pending: boolean
  serverError: string | null
  onCancel: () => void
  onSubmit: (payload: EmergencyFormPayload, idempotencyKey: string) => void
}
