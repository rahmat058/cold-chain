import { env } from '../../bootstrap/env.js'
import { sendMail, type MailMessage } from '../../shared/mail.js'
import type { BookingCreationDto, CreateBookingInput } from './bookings.types.js'

interface MailAddresses {
  from: string
  to: string
}

const defaultAddresses = (): MailAddresses => ({
  from: env.mailFrom,
  to: env.bookingConfirmationTo,
})

const formatDeliveryBy = (value: string | undefined): string => {
  if (!value) return 'Not specified'
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? value : parsed.toISOString()
}

export const buildBookingConfirmationMessage = (
  input: CreateBookingInput,
  response: BookingCreationDto,
  addresses: MailAddresses = defaultAddresses(),
): MailMessage => {
  const { shipment } = input
  const allocationLines = response.allocations.map(
    (allocation) => `- ${allocation.truckNumber}: ${allocation.palletCount} pallets`,
  )
  const lines = [
    'Your ColdChain Pro booking has been confirmed.',
    '',
    `Booking ID: ${response.bookingId}`,
    `Status: ${response.status}`,
    `Shipment reference: ${shipment.reference}`,
    `Route: ${shipment.origin} → ${shipment.destination}`,
    `Pallets: ${shipment.palletCount} (allocated: ${response.totalAllocated})`,
    `Temperature range: ${shipment.requiredMinTemp}°C to ${shipment.requiredMaxTemp}°C`,
    `Urgency: ${shipment.urgency ?? 'MEDIUM'}`,
    `Delivery by: ${formatDeliveryBy(shipment.deliveryBy)}`,
    '',
    'Allocations:',
    ...allocationLines,
  ]
  return {
    from: addresses.from,
    to: addresses.to,
    subject: `Booking confirmed: ${shipment.reference}`,
    text: lines.join('\n'),
  }
}

export const sendBookingConfirmationEmail = async (
  input: CreateBookingInput,
  response: BookingCreationDto,
): Promise<boolean> => sendMail(buildBookingConfirmationMessage(input, response))
