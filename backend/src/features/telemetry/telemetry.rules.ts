import type { TemperatureRange } from '../../shared/temperature.js'
import {
  TELEMETRY_SEVERITY_THRESHOLDS,
  type TelemetryBreachEvaluation,
  type TelemetrySeverity,
  type TelemetryShipmentRange,
} from './telemetry.types.js'

const deviationOutsideRange = (observedTemp: number, minTemp: number, maxTemp: number): number => {
  if (observedTemp < minTemp) return minTemp - observedTemp
  if (observedTemp > maxTemp) return observedTemp - maxTemp
  return 0
}

const shipmentDeviation = (observedTemp: number, shipments: TelemetryShipmentRange[]): number => {
  let maxDeviation = 0
  for (const shipment of shipments) {
    const deviation = deviationOutsideRange(observedTemp, shipment.requiredMinTemp, shipment.requiredMaxTemp)
    if (deviation > maxDeviation) maxDeviation = deviation
  }
  return maxDeviation
}

const zoneDeviation = (observedTemp: number, zones: TemperatureRange[]): number => {
  if (zones.length === 0) return 0
  const insideSomeZone = zones.some((zone) => observedTemp >= zone.minTemp && observedTemp <= zone.maxTemp)
  if (insideSomeZone) return 0
  return Math.min(...zones.map((zone) => deviationOutsideRange(observedTemp, zone.minTemp, zone.maxTemp)))
}

export const normalizeTelemetryTemperature = (observedTemp: number): number => {
  const rounded = Math.round(Math.abs(observedTemp) * 100 + 1e-9) / 100
  return observedTemp < 0 ? -rounded : rounded
}

export const severityFromDeviation = (deviation: number): TelemetrySeverity | null => {
  if (deviation <= 0) return null
  if (deviation >= TELEMETRY_SEVERITY_THRESHOLDS.critical) return 'CRITICAL'
  if (deviation >= TELEMETRY_SEVERITY_THRESHOLDS.high) return 'HIGH'
  if (deviation >= TELEMETRY_SEVERITY_THRESHOLDS.medium) return 'MEDIUM'
  return 'LOW'
}

const SEVERITY_RANK: Record<TelemetrySeverity, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4,
}

export const higherSeverity = (a: TelemetrySeverity, b: TelemetrySeverity): TelemetrySeverity =>
  SEVERITY_RANK[a] >= SEVERITY_RANK[b] ? a : b

/**
 * A reading breaches when it falls outside any active affected shipment's
 * required range, or outside all of the truck's supported temperature zones.
 */
export const evaluateTelemetryBreach = (input: {
  observedTemp: number
  zones: TemperatureRange[]
  shipments: TelemetryShipmentRange[]
}): TelemetryBreachEvaluation => {
  const shipment = shipmentDeviation(input.observedTemp, input.shipments)
  const zone = zoneDeviation(input.observedTemp, input.zones)
  const rawDeviation = Math.max(shipment, zone)
  const deviation = Math.round((rawDeviation + Number.EPSILON) * 100) / 100
  return {
    breach: deviation > 0,
    severity: severityFromDeviation(deviation),
    deviation,
  }
}
