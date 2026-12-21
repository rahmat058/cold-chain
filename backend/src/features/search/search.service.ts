import { compareStableStrings } from '../../shared/routing.js'
import * as model from './search.model.js'
import type { GlobalSearchResponseDto, GlobalSearchResultDto } from './search.types.js'

const present = (value: string | null | undefined): value is string => typeof value === 'string' && value.length > 0

const matchesTerm = (value: string | null | undefined, term: string): boolean =>
  present(value) && value.toLowerCase().includes(term.toLowerCase())

const firstMatchingField = (entries: Array<[string, string | null | undefined]>, term: string): string | null =>
  entries.find(([, value]) => matchesTerm(value, term))?.[0] ?? null

export const searchGlobal = async (term: string): Promise<GlobalSearchResponseDto> => {
  const trimmedTerm = term.trim()
  const [trucks, bookings, emergencies, rescuePlans, locationRows] = await Promise.all([
    model.searchTruckRecords(trimmedTerm),
    model.searchBookingRecords(trimmedTerm),
    model.searchEmergencyRecords(trimmedTerm),
    model.searchRescuePlanRecords(trimmedTerm),
    model.searchLocationRecords(trimmedTerm),
  ])

  const results: GlobalSearchResultDto[] = []

  for (const truck of trucks) {
    const route = `${truck.origin ?? '—'} → ${truck.destination ?? '—'}`
    results.push({
      id: truck.id,
      entityType: 'TRUCK',
      title: truck.truckNumber,
      subtitle: `${route} · ${truck.status}`,
      reference: truck.truckNumber,
      matchedField: firstMatchingField(
        [
          ['truckNumber', truck.truckNumber],
          ['origin', truck.origin],
          ['destination', truck.destination],
          ['region', truck.region],
        ],
        trimmedTerm,
      ),
    })
  }

  for (const booking of bookings) {
    const { shipment } = booking
    results.push({
      id: booking.id,
      entityType: 'BOOKING',
      title: shipment.reference,
      subtitle: `${shipment.origin} → ${shipment.destination} · ${booking.status}`,
      reference: shipment.reference,
      matchedField: firstMatchingField(
        [
          ['reference', shipment.reference],
          ['origin', shipment.origin],
          ['destination', shipment.destination],
        ],
        trimmedTerm,
      ),
    })
  }

  for (const emergency of emergencies) {
    results.push({
      id: emergency.id,
      entityType: 'EMERGENCY',
      title: `Emergency ${emergency.truck.truckNumber}`,
      subtitle: `${emergency.type} · ${emergency.severity} · ${emergency.status}`,
      reference: emergency.truck.truckNumber,
      matchedField: firstMatchingField(
        [
          ['truckNumber', emergency.truck.truckNumber],
          ['description', emergency.description],
        ],
        trimmedTerm,
      ),
    })
  }

  for (const plan of rescuePlans) {
    results.push({
      id: plan.id,
      entityType: 'RESCUE_PLAN',
      title: `Rescue plan ${plan.id.slice(0, 8)}`,
      subtitle: `${plan.emergency.truck.truckNumber} · ${plan.status}`,
      reference: plan.emergency.truck.truckNumber,
      matchedField: 'truckNumber',
    })
  }

  const locationNames = new Map<string, string>()
  for (const row of locationRows) {
    for (const name of [row.origin, row.destination]) {
      if (!present(name) || !matchesTerm(name, trimmedTerm)) continue
      const key = name.toLowerCase()
      if (!locationNames.has(key)) locationNames.set(key, name.trim())
    }
  }
  const locations = [...locationNames.values()].sort(compareStableStrings).slice(0, 5)
  for (const location of locations) {
    results.push({
      id: `location:${location.toLowerCase()}`,
      entityType: 'LOCATION',
      title: location,
      subtitle: 'Location',
      reference: location,
      matchedField: 'location',
    })
  }

  return { query: trimmedTerm, results }
}
