import { z } from 'zod'
import type { CreateTruckPayload, Truck } from '@/services/trucks'
import { formatTemperatureRange } from '@/utils/Format.Utils'
import type { TruckFormValues } from './Trucks.Types'

const requiredNumber = (requiredMessage: string) =>
  z
    .string()
    .trim()
    .min(1, requiredMessage)
    .refine((value) => Number.isFinite(Number(value)), 'Enter a valid number.')

const latitudeSchema = z
  .string()
  .trim()
  .refine((value) => value === '' || Number.isFinite(Number(value)), 'Enter a valid number.')
  .refine(
    (value) => value === '' || (Number(value) >= -90 && Number(value) <= 90),
    'Latitude must be between -90 and 90.',
  )

const longitudeSchema = z
  .string()
  .trim()
  .refine((value) => value === '' || Number.isFinite(Number(value)), 'Enter a valid number.')
  .refine(
    (value) => value === '' || (Number(value) >= -180 && Number(value) <= 180),
    'Longitude must be between -180 and 180.',
  )

export const truckFormSchema: z.ZodType<TruckFormValues> = z.object({
  truckNumber: z.string().trim().min(1, 'Truck number is required.').max(50, 'Truck number is too long.'),
  totalCapacity: requiredNumber('Total capacity is required.').refine(
    (value) => Number.isInteger(Number(value)) && Number(value) > 0,
    'Capacity must be a positive whole number.',
  ),
  status: z.enum(['AVAILABLE', 'IN_TRANSIT', 'OUT_OF_SERVICE', 'MAINTENANCE']),
  origin: z.string().trim().max(100, 'Origin is too long.'),
  destination: z.string().trim().max(100, 'Destination is too long.'),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  temperatureZones: z
    .array(
      z
        .object({
          minTemp: requiredNumber('Minimum temperature is required.'),
          maxTemp: requiredNumber('Maximum temperature is required.'),
        })
        .refine((zone) => Number(zone.minTemp) <= Number(zone.maxTemp), {
          message: 'Minimum temperature must be lower than maximum.',
          path: ['maxTemp'],
        }),
    )
    .min(1, 'At least one temperature zone is required.'),
})

export type TruckFormParseResult =
  { success: true; data: CreateTruckPayload } | { success: false; errors: Record<string, string> }

export function toTruckPayload(values: TruckFormValues): CreateTruckPayload {
  return {
    truckNumber: values.truckNumber.trim(),
    totalCapacity: Number(values.totalCapacity.trim()),
    status: values.status,
    origin: values.origin.trim() === '' ? null : values.origin.trim(),
    destination: values.destination.trim() === '' ? null : values.destination.trim(),
    latitude: values.latitude.trim() === '' ? null : Number(values.latitude),
    longitude: values.longitude.trim() === '' ? null : Number(values.longitude),
    temperatureZones: values.temperatureZones.map((zone) => ({
      minTemp: Number(zone.minTemp.trim()),
      maxTemp: Number(zone.maxTemp.trim()),
    })),
  }
}

export function parseTruckForm(values: TruckFormValues): TruckFormParseResult {
  const result = truckFormSchema.safeParse(values)
  if (result.success) {
    return { success: true, data: toTruckPayload(result.data) }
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
  return zones.map((zone) => formatTemperatureRange(zone.minTemp, zone.maxTemp)).join(', ')
}
