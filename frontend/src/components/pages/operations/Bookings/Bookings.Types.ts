import type { CreateBookingPayload, Urgency } from '@/services/bookings'

export type BookingFormMode = 'create' | 'edit'

export interface BookingFormValues {
  reference: string
  palletCount: string
  requiredMinTemp: string
  requiredMaxTemp: string
  origin: string
  destination: string
  urgency: Urgency
  deliveryBy: string
  idempotencyKey: string
}

export interface BookingFormProps {
  mode: BookingFormMode
  initialValues: BookingFormValues
  pending: boolean
  serverError: string | null
  onCancel: () => void
  onSubmit: (payload: CreateBookingPayload, idempotencyKey: string) => void
}
