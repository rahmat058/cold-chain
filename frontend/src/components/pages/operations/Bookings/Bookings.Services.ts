import { z } from 'zod'
import type { CreateBookingPayload } from '@/services/bookings'
import type { BookingFormValues } from './Bookings.Types'

const bookingFormSchema = z
  .object({
    reference: z.string().trim().min(1, 'Shipment reference is required.').max(100, 'Reference is too long.'),
    palletCount: z
      .number()
      .int('Use a whole number.')
      .positive('Pallet count must be greater than zero.')
      .refine((value) => Number.isFinite(value), 'Enter a valid number.'),
    requiredMinTemp: z.number().refine((value) => Number.isFinite(value), 'Enter a valid number.'),
    requiredMaxTemp: z.number().refine((value) => Number.isFinite(value), 'Enter a valid number.'),
    origin: z.string().trim().min(1, 'Origin is required.').max(100, 'Origin is too long.'),
    destination: z.string().trim().min(1, 'Destination is required.').max(100, 'Destination is too long.'),
    urgency: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    deliveryBy: z.string().optional(),
  })
  .refine((value) => value.requiredMinTemp <= value.requiredMaxTemp, {
    message: 'Minimum temperature must be lower than maximum.',
    path: ['requiredMaxTemp'],
  })

export type BookingFormParseResult =
  { success: true; data: CreateBookingPayload } | { success: false; errors: Record<string, string> }

const parseNumber = (value: string): number => {
  const trimmed = value.trim()
  return trimmed === '' ? Number.NaN : Number(trimmed)
}

export function parseBookingForm(values: BookingFormValues): BookingFormParseResult {
  const result = bookingFormSchema.safeParse({
    reference: values.reference.trim(),
    palletCount: parseNumber(values.palletCount),
    requiredMinTemp: parseNumber(values.requiredMinTemp),
    requiredMaxTemp: parseNumber(values.requiredMaxTemp),
    origin: values.origin.trim(),
    destination: values.destination.trim(),
    urgency: values.urgency,
    deliveryBy: values.deliveryBy.trim(),
  })

  if (!result.success) {
    const errors: Record<string, string> = {}
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? 'form')
      if (!errors[key]) errors[key] = issue.message
    }
    return { success: false, errors }
  }

  let deliveryBy: string | undefined
  if (result.data.deliveryBy) {
    const date = new Date(result.data.deliveryBy)
    if (Number.isNaN(date.getTime())) {
      return { success: false, errors: { deliveryBy: 'Enter a valid delivery deadline.' } }
    }
    deliveryBy = date.toISOString()
  }

  return {
    success: true,
    data: {
      shipment: {
        reference: result.data.reference,
        palletCount: result.data.palletCount,
        requiredMinTemp: result.data.requiredMinTemp,
        requiredMaxTemp: result.data.requiredMaxTemp,
        origin: result.data.origin,
        destination: result.data.destination,
        urgency: result.data.urgency,
        ...(deliveryBy ? { deliveryBy } : {}),
      },
    },
  }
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
