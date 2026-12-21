import { http, type DeleteResult, type PaginationMeta } from '@/services/http'
import type {
  Booking,
  BookingCreation,
  BookingListResult,
  BookingQuery,
  CreateBookingPayload,
  UpdateBookingPayload,
} from './bookings.types'

export function createBooking(payload: CreateBookingPayload, idempotencyKey: string): Promise<BookingCreation> {
  return http.post<BookingCreation>('/bookings', payload, {
    headers: { 'Idempotency-Key': idempotencyKey },
  })
}

export function listBookings(query: BookingQuery = {}): Promise<BookingListResult> {
  return http.getWithMeta<Booking[], PaginationMeta>('/bookings', { params: query })
}

export function getBooking(bookingId: string): Promise<Booking> {
  return http.get<Booking>(`/bookings/${bookingId}`)
}

export function cancelBooking(bookingId: string): Promise<Booking> {
  return http.post<Booking>(`/bookings/${bookingId}/cancel`)
}

export function updateBooking(bookingId: string, payload: UpdateBookingPayload): Promise<Booking> {
  return http.patch<Booking>(`/bookings/${bookingId}`, payload)
}

export function deleteBooking(bookingId: string): Promise<DeleteResult> {
  return http.delete<DeleteResult>(`/bookings/${bookingId}`)
}
