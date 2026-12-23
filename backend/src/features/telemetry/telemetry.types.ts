import type { Severity } from '../emergencies/emergencies.types.js'
import type { EmergencyDto, AffectedShipmentDto } from '../emergencies/emergencies.types.js'
import type { TruckStatus } from '../trucks/trucks.types.js'

export type TelemetrySeverity = Severity

/**
 * Deterministic severity thresholds for a temperature breach, based on the
 * absolute deviation (degrees Celsius) outside the allowed range:
 * deviation >= 5 -> CRITICAL, >= 3 -> HIGH, >= 1 -> MEDIUM, > 0 -> LOW.
 */
export const TELEMETRY_SEVERITY_THRESHOLDS = {
  critical: 5,
  high: 3,
  medium: 1,
} as const

export interface TelemetryInput {
  observedTemp: number
  recordedAt?: string
  source?: string
}

export interface TelemetryShipmentRange {
  shipmentId: string
  requiredMinTemp: number
  requiredMaxTemp: number
}

export interface TelemetryBreachEvaluation {
  breach: boolean
  severity: TelemetrySeverity | null
  deviation: number
}

export interface TelemetryIngestDto {
  telemetryId: string
  truckId: string
  observedTemp: number
  recordedAt: string
  breach: boolean
  severity: TelemetrySeverity | null
  truckStatus: TruckStatus
  disruption: EmergencyDto | null
  affectedShipments: AffectedShipmentDto[]
}
