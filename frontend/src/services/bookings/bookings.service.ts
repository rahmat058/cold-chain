import { http, type PaginationMeta } from '@/services/http'
import type {
  Booking,
  BookingCreation,
  BookingListResult,
  BookingQuery,
  CreateBookingPayload,
  UpdateBookingPayload,
} from './bookings.types'

export function createBooking(payload: CreateBookingPayload, idempotencyKey: string): Promise<BookingCreation> {
  return http.post<BookingCreation>('/v1/bookings', payload, {
    headers: { 'Idempotency-Key': idempotencyKey },
  })
}

export function listBookings(query: BookingQuery = {}): Promise<BookingListResult> {
  return http.getWithMeta<Booking[], PaginationMeta>('/v1/bookings', { params: query })
}

export function getBooking(bookingId: string): Promise<Booking> {
  return http.get<Booking>(`/v1/bookings/${bookingId}`)
}

export function cancelBooking(bookingId: string): Promise<Booking> {
  return http.post<Booking>(`/v1/bookings/${bookingId}/cancel`)
}

export function updateBooking(bookingId: string, payload: UpdateBookingPayload): Promise<Booking> {
  return http.patch<Booking>(`/v1/bookings/${bookingId}`, payload)
}
