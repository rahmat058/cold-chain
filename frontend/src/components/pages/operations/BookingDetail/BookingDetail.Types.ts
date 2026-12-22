import type { ReactNode } from 'react'
import type { Booking } from '@/services/bookings'

export interface BookingDetailProps {
  bookingId: string
}

export interface BookingDetailHeaderProps {
  booking: Booking
  highlighted?: boolean
}

export interface BookingShipmentDetailsProps {
  booking: Booking
}

export interface BookingAllocationsProps {
  booking: Booking
}

export interface BookingSectionHeadingProps {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
  titleId?: string
}
