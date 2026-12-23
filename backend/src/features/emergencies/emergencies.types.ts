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
export type RescuePlanStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'DISPATCHED' | 'FAILED' | 'CANCELLED'

export interface CreateEmergencyInput {
  truckId: string
  type: EmergencyType
  severity: Severity
  description: string
  observedTemp?: number
}

export interface UpdateEmergencyInput {
  severity?: Severity
  description?: string
  observedTemp?: number | null
}

export interface EmergencyListFilters {
  status?: EmergencyStatus
  severity?: Severity
  type?: EmergencyType
  page: number
  limit: number
}

export interface AffectedShipmentDto {
  shipmentId: string
  shipmentReference: string
  affectedPallets: number
  requiredMinTemp: number
  requiredMaxTemp: number
}

export interface EmergencyDto {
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
  affectedShipments: AffectedShipmentDto[]
}

export interface RescuePlanSummaryDto {
  rescuePlanId: string
  disruptionId: string
  status: RescuePlanStatus
  revision: number
  plannerVersion: string
  complete: boolean
  createdAt: string
}

export interface LegacyRescuePlanSummaryDto {
  rescuePlanId: string
  status: RescuePlanStatus
  version: number
  plannerVersion: string
  complete: boolean
  createdAt: string
}

export interface EmergencyDetailDto extends EmergencyDto {
  rescuePlans: RescuePlanSummaryDto[]
}

export interface LegacyEmergencyDetailDto extends EmergencyDto {
  rescuePlans: LegacyRescuePlanSummaryDto[]
}

export interface EmergencyListResult {
  data: EmergencyDto[]
  meta: {
    page: number
    limit: number
    total: number
  }
}
