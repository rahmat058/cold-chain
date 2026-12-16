import { notImplemented } from "../../shared/error.js";
import type { BookingListFilters, CreateBookingInput } from "./bookings.types.js";

export const createBooking = async (
  _input: CreateBookingInput,
  _idempotencyKey: string,
): Promise<unknown> => {
  throw notImplemented("Idempotent booking engine");
};

export const listBookings = async (_filters: BookingListFilters): Promise<unknown> => {
  throw notImplemented("Booking listing");
};

export const getBooking = async (_bookingId: string): Promise<unknown> => {
  throw notImplemented("Booking details");
};

export const cancelBooking = async (_bookingId: string): Promise<unknown> => {
  throw notImplemented("Booking cancellation");
};
