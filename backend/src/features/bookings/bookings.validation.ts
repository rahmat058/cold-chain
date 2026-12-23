import { z } from 'zod'

export const urgencySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])

const shipmentInputSchema = z
  .object({
    reference: z.string().trim().min(1).max(100),
    palletCount: z.number().int().positive(),
    requiredMinTemp: z.number().finite(),
    requiredMaxTemp: z.number().finite(),
    origin: z.string().trim().min(1).max(100),
    destination: z.string().trim().min(1).max(100),
    urgency: urgencySchema.optional(),
    deliveryBy: z.string().datetime().optional(),
    spoilageDeadline: z.string().datetime().optional(),
  })
  .strict()
  .refine((shipment) => shipment.requiredMinTemp <= shipment.requiredMaxTemp, {
    message: 'requiredMinTemp must be less than or equal to requiredMaxTemp',
  })
  .refine((shipment) => !(shipment.deliveryBy !== undefined && shipment.spoilageDeadline !== undefined), {
    message: 'Provide either deliveryBy or spoilageDeadline, not both',
  })
  .transform(({ spoilageDeadline, ...shipment }) => ({
    ...shipment,
    ...(shipment.deliveryBy === undefined && spoilageDeadline !== undefined ? { deliveryBy: spoilageDeadline } : {}),
  }))

export const createBookingSchema = z.object({ shipment: shipmentInputSchema }).strict()

export const updateBookingSchema = createBookingSchema

export const listBookingsQuerySchema = z
  .object({
    status: z.enum(['CONFIRMED', 'CANCELLED', 'DISRUPTED', 'COMPLETED']).optional(),
    shipmentReference: z.string().trim().min(1).max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()

export const bookingIdParamSchema = z.object({
  bookingId: z.string().uuid(),
})
