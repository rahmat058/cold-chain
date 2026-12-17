import { http, type PaginationMeta } from '@/services/http'
import type { Booking, BookingCreation, BookingListResult, BookingQuery, CreateBookingPayload } from './bookings.types'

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
