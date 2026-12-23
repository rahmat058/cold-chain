import type { EmergencyStatus, EmergencyType, Severity } from '@/services/emergencies'
import type { RescuePlanStatus } from '@/services/rescue'

export interface RescuePlanListItem {
  rescuePlanId: string
  emergencyId: string
  truckId: string
  truckNumber: string
  emergencyType: EmergencyType
  emergencySeverity: Severity
  emergencyStatus: EmergencyStatus
  status: RescuePlanStatus
  revision: number
  plannerVersion: string
  complete: boolean
  createdAt: string
}
