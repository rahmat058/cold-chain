import { describe, expect, it } from 'vitest'
import { evaluateTelemetryBreach, severityFromDeviation } from '../../src/features/telemetry/telemetry.rules.js'

const zone = { minTemp: -25, maxTemp: -15 }
const shipment = { shipmentId: 'ship-1', requiredMinTemp: -22, requiredMaxTemp: -18 }

describe('telemetry breach evaluation', () => {
  it('is not a breach when inside shipment ranges and at least one truck zone', () => {
    expect(evaluateTelemetryBreach({ observedTemp: -20, zones: [zone], shipments: [shipment] })).toEqual({
      breach: false,
      severity: null,
      deviation: 0,
    })
  })

  it('treats inclusive boundaries as within range', () => {
    expect(evaluateTelemetryBreach({ observedTemp: -22, zones: [zone], shipments: [shipment] }).breach).toBe(false)
    expect(evaluateTelemetryBreach({ observedTemp: -18, zones: [zone], shipments: [shipment] }).breach).toBe(false)
  })

  it('breaches when outside any active shipment range even if inside the truck zone', () => {
    expect(evaluateTelemetryBreach({ observedTemp: -16, zones: [zone], shipments: [shipment] })).toMatchObject({
      breach: true,
      severity: 'MEDIUM',
      deviation: 2,
    })
  })

  it('breaches when outside all truck zones even without active cargo', () => {
    expect(evaluateTelemetryBreach({ observedTemp: -14.5, zones: [zone], shipments: [] })).toMatchObject({
      breach: true,
      severity: 'LOW',
      deviation: 0.5,
    })
  })

  it('uses the maximum deviation across shipments and zones', () => {
    const secondShipment = { shipmentId: 'ship-2', requiredMinTemp: -10, requiredMaxTemp: -5 }
    expect(
      evaluateTelemetryBreach({
        observedTemp: -3,
        zones: [zone],
        shipments: [shipment, secondShipment],
      }),
    ).toMatchObject({ breach: true, severity: 'CRITICAL', deviation: 15 })
  })

  it('maps deterministic severity thresholds', () => {
    expect(severityFromDeviation(0)).toBeNull()
    expect(severityFromDeviation(0.01)).toBe('LOW')
    expect(severityFromDeviation(0.99)).toBe('LOW')
    expect(severityFromDeviation(1)).toBe('MEDIUM')
    expect(severityFromDeviation(2.99)).toBe('MEDIUM')
    expect(severityFromDeviation(3)).toBe('HIGH')
    expect(severityFromDeviation(4.99)).toBe('HIGH')
    expect(severityFromDeviation(5)).toBe('CRITICAL')
    expect(severityFromDeviation(12)).toBe('CRITICAL')
  })
})
