import { describe, expect, it } from 'vitest'
import { toTruckPayload } from './Trucks.Services'
import type { TruckFormValues } from './Trucks.Types'

const baseValues: TruckFormValues = {
  truckNumber: ' TRUCK-010 ',
  totalCapacity: ' 12 ',
  status: 'AVAILABLE',
  origin: ' Dhaka ',
  destination: ' Chattogram ',
  latitude: ' 23.8103 ',
  longitude: ' 90.4125 ',
  temperatureZones: [{ minTemp: ' -25 ', maxTemp: ' -15 ' }],
}

describe('toTruckPayload', () => {
  it('parses trimmed strings and numbers for populated fields', () => {
    expect(toTruckPayload(baseValues)).toEqual({
      truckNumber: 'TRUCK-010',
      totalCapacity: 12,
      status: 'AVAILABLE',
      origin: 'Dhaka',
      destination: 'Chattogram',
      latitude: 23.8103,
      longitude: 90.4125,
      temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
    })
  })

  it('sends explicit null for cleared optional fields', () => {
    expect(
      toTruckPayload({
        ...baseValues,
        origin: '   ',
        destination: '',
        latitude: '',
        longitude: '  ',
      }),
    ).toMatchObject({
      origin: null,
      destination: null,
      latitude: null,
      longitude: null,
    })
  })
})
