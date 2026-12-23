import type { PaginationMeta } from '@/services/http'

export type EmergencyType = 'COOLING_FAILURE' | 'TEMPERATURE_BREACH' | 'BREAKDOWN' | 'DELAY'
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type EmergencyStatus =
  | 'DETECTED'
  | 'PLANNING'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'DISPATCHED'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'FAILED'
export type EmergencyRescuePlanStatus =
  'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'DISPATCHED' | 'FAILED' | 'CANCELLED'

export interface CreateEmergencyPayload {
  truckId: string
  type: EmergencyType
  severity: Severity
  description: string
  observedTemp?: number
}

export interface UpdateEmergencyPayload {
  severity?: Severity
  description?: string
  observedTemp?: number | null
}

export interface EmergencyQuery {
  status?: EmergencyStatus
  severity?: Severity
  type?: EmergencyType
  page?: number
  limit?: number
}

export interface AffectedShipment {
  shipmentId: string
  shipmentReference: string
  affectedPallets: number
  requiredMinTemp: number
  requiredMaxTemp: number
}

export interface Emergency {
  id: string
  truckId: string
  truckNumber: string
  type: EmergencyType
  severity: Severity
  status: EmergencyStatus
  description: string
  observedTemp: number | null
  createdAt: string
  updatedAt: string
  affectedShipments: AffectedShipment[]
}

export interface RescuePlanSummary {
  rescuePlanId: string
  disruptionId: string
  status: EmergencyRescuePlanStatus
  revision: number
  plannerVersion: string
  complete: boolean
  createdAt: string
}

export interface EmergencyDetail extends Emergency {
  rescuePlans: RescuePlanSummary[]
}

export interface EmergencyListResult {
  data: Emergency[]
  meta: PaginationMeta
}
