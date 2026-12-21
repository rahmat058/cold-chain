import { z } from 'zod'
import type { Booking, CreateBookingPayload } from '@/services/bookings'
import type { BookingFormValues } from './Bookings.Types'

const temperatureValue = z
  .string()
  .trim()
  .min(1, 'Temperature is required.')
  .refine((value) => Number.isFinite(Number(value)), 'Enter a valid number.')

const bookingFields = {
  reference: z.string().trim().min(1, 'Shipment reference is required.').max(100, 'Reference is too long.'),
  palletCount: z
    .string()
    .trim()
    .min(1, 'Pallet count is required.')
    .refine((value) => Number.isFinite(Number(value)), 'Enter a valid number.')
    .refine(
      (value) => Number.isInteger(Number(value)) && Number(value) > 0,
      'Pallet count must be a positive whole number.',
    ),
  requiredMinTemp: temperatureValue,
  requiredMaxTemp: temperatureValue,
  origin: z.string().trim().min(1, 'Origin is required.').max(100, 'Origin is too long.'),
  destination: z.string().trim().min(1, 'Destination is required.').max(100, 'Destination is too long.'),
  urgency: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  deliveryBy: z
    .string()
    .refine(
      (value) => value.trim() === '' || !Number.isNaN(new Date(value).getTime()),
      'Enter a valid delivery deadline.',
    ),
}

const validTemperatureRange = (value: { requiredMinTemp: string; requiredMaxTemp: string }) =>
  Number(value.requiredMinTemp) <= Number(value.requiredMaxTemp)

export const bookingFormSchema: z.ZodType<BookingFormValues> = z
  .object({
    ...bookingFields,
    idempotencyKey: z
      .string()
      .trim()
      .min(1, 'Idempotency key is required.')
      .max(200, 'Idempotency key must be 200 characters or fewer.'),
  })
  .refine(validTemperatureRange, {
    message: 'Minimum temperature must be lower than maximum.',
    path: ['requiredMaxTemp'],
  })

export const bookingEditFormSchema: z.ZodType<BookingFormValues> = z
  .object({
    ...bookingFields,
    idempotencyKey: z.string().trim().max(200, 'Idempotency key must be 200 characters or fewer.'),
  })
  .refine(validTemperatureRange, {
    message: 'Minimum temperature must be lower than maximum.',
    path: ['requiredMaxTemp'],
  })

export type BookingFormParseResult =
  { success: true; data: CreateBookingPayload } | { success: false; errors: Record<string, string> }

export function toBookingPayload(values: BookingFormValues): CreateBookingPayload {
  const deliveryBy = values.deliveryBy.trim()
  return {
    shipment: {
      reference: values.reference.trim(),
      palletCount: Number(values.palletCount.trim()),
      requiredMinTemp: Number(values.requiredMinTemp.trim()),
      requiredMaxTemp: Number(values.requiredMaxTemp.trim()),
      origin: values.origin.trim(),
      destination: values.destination.trim(),
      urgency: values.urgency,
      ...(deliveryBy ? { deliveryBy: new Date(deliveryBy).toISOString() } : {}),
    },
  }
}

export function parseBookingForm(values: BookingFormValues): BookingFormParseResult {
  const result = bookingFormSchema.safeParse(values)
  if (result.success) {
    return { success: true, data: toBookingPayload(result.data) }
  }

  const errors: Record<string, string> = {}
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? 'form')
    if (!errors[key]) errors[key] = issue.message
  }
  return { success: false, errors }
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `booking-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function emptyBookingForm(): BookingFormValues {
  return {
    reference: '',
    palletCount: '',
    requiredMinTemp: '-22',
    requiredMaxTemp: '-18',
    origin: 'Dhaka',
    destination: 'Chattogram',
    urgency: 'HIGH',
    deliveryBy: '',
    idempotencyKey: generateIdempotencyKey(),
  }
}

function toDateTimeLocalValue(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function bookingToFormValues(booking: Booking): BookingFormValues {
  return {
    reference: booking.shipment.reference,
    palletCount: String(booking.shipment.palletCount),
    requiredMinTemp: String(booking.shipment.requiredMinTemp),
    requiredMaxTemp: String(booking.shipment.requiredMaxTemp),
    origin: booking.shipment.origin,
    destination: booking.shipment.destination,
    urgency: booking.shipment.urgency,
    deliveryBy: toDateTimeLocalValue(booking.shipment.deliveryBy),
    idempotencyKey: '',
  }
}

export function formatBookingDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}
