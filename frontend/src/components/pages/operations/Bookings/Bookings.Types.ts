import type { Urgency } from '@/services/bookings'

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
  initialValues: BookingFormValues
  pending: boolean
  serverError: string | null
  onCancel: () => void
  onSubmit: (values: BookingFormValues) => void
}
