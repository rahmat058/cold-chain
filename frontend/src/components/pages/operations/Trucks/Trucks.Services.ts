import { z } from 'zod'
import type { CreateTruckPayload, Truck } from '@/services/trucks'
import type { TruckFormValues } from './Trucks.Types'

const finiteNumber = z.number().refine((value) => Number.isFinite(value), 'Enter a valid number.')

const truckFormSchema = z.object({
  truckNumber: z.string().trim().min(1, 'Truck number is required.').max(50, 'Truck number is too long.'),
  totalCapacity: z
    .number()
    .int('Use a whole number.')
    .positive('Capacity must be greater than zero.')
    .refine((value) => Number.isFinite(value), 'Enter a valid number.'),
  status: z.enum(['AVAILABLE', 'IN_TRANSIT', 'OUT_OF_SERVICE', 'MAINTENANCE']),
  origin: z.string().trim().min(1, 'Origin cannot be empty.').max(100).optional(),
  destination: z.string().trim().min(1, 'Destination cannot be empty.').max(100).optional(),
  latitude: z
    .number()
    .min(-90, 'Latitude must be between -90 and 90.')
    .max(90, 'Latitude must be between -90 and 90.')
    .refine((value) => Number.isFinite(value), 'Enter a valid number.')
    .optional(),
  longitude: z
    .number()
    .min(-180, 'Longitude must be between -180 and 180.')
    .max(180, 'Longitude must be between -180 and 180.')
    .refine((value) => Number.isFinite(value), 'Enter a valid number.')
    .optional(),
  temperatureZones: z
    .array(
      z
        .object({
          minTemp: finiteNumber,
          maxTemp: finiteNumber,
        })
        .refine((zone) => zone.minTemp <= zone.maxTemp, 'Minimum temperature must be lower than maximum.'),
    )
    .min(1, 'At least one temperature zone is required.'),
})

const parseNumber = (value: string): number => {
  const trimmed = value.trim()
  return trimmed === '' ? Number.NaN : Number(trimmed)
}

export type TruckFormParseResult =
  { success: true; data: CreateTruckPayload } | { success: false; errors: Record<string, string> }

export function parseTruckForm(values: TruckFormValues): TruckFormParseResult {
  const payload = {
    truckNumber: values.truckNumber.trim(),
    totalCapacity: parseNumber(values.totalCapacity),
    status: values.status,
    origin: values.origin.trim() === '' ? undefined : values.origin.trim(),
    destination: values.destination.trim() === '' ? undefined : values.destination.trim(),
    latitude: values.latitude.trim() === '' ? undefined : parseNumber(values.latitude),
    longitude: values.longitude.trim() === '' ? undefined : parseNumber(values.longitude),
    temperatureZones: values.temperatureZones.map((zone) => ({
      minTemp: parseNumber(zone.minTemp),
      maxTemp: parseNumber(zone.maxTemp),
    })),
  }

  const result = truckFormSchema.safeParse(payload)
  if (result.success) {
    return { success: true, data: result.data }
  }

  const errors: Record<string, string> = {}
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? 'form')
    if (!errors[key]) errors[key] = issue.message
  }
  return { success: false, errors }
}

export function emptyTruckForm(): TruckFormValues {
  return {
    truckNumber: '',
    totalCapacity: '',
    status: 'AVAILABLE',
    origin: 'Dhaka',
    destination: '',
    latitude: '',
    longitude: '',
    temperatureZones: [{ minTemp: '', maxTemp: '' }],
  }
}

export function truckToFormValues(truck: Truck): TruckFormValues {
  return {
    truckNumber: truck.truckNumber,
    totalCapacity: String(truck.totalCapacity),
    status: truck.status,
    origin: truck.origin ?? '',
    destination: truck.destination ?? '',
    latitude: truck.latitude === null ? '' : String(truck.latitude),
    longitude: truck.longitude === null ? '' : String(truck.longitude),
    temperatureZones:
      truck.temperatureZones.length > 0
        ? truck.temperatureZones.map((zone) => ({
            minTemp: String(zone.minTemp),
            maxTemp: String(zone.maxTemp),
          }))
        : [{ minTemp: '', maxTemp: '' }],
  }
}

export function formatTemperatureZones(zones: Truck['temperatureZones']): string {
  if (zones.length === 0) return '—'
  return zones.map((zone) => `${zone.minTemp}°C to ${zone.maxTemp}°C`).join(', ')
}
