import { asyncHandler } from '../../shared/async.js'
import { appError } from '../../shared/error.js'
import { sendSuccess } from '../../shared/http.js'
import { idempotencyKey, requestQuery } from '../../shared/request.js'
import * as service from './bookings.service.js'
import {
  bookingIdParamSchema,
  createBookingSchema,
  listBookingsQuerySchema,
  updateBookingSchema,
} from './bookings.validation.js'
import type { BookingListFilters, CreateBookingInput, UpdateBookingInput } from './bookings.types.js'

export const create = asyncHandler(async (req, res) => {
  const key = idempotencyKey(req)
  if (!key) {
    throw appError('IDEMPOTENCY_KEY_REQUIRED', 'Idempotency-Key header is required.')
  }
  const input = createBookingSchema.parse(req.body) as CreateBookingInput
  const result = await service.createBooking(input, key)
  sendSuccess(res, result, undefined, 201)
})

export const list = asyncHandler(async (req, res) => {
  const filters = listBookingsQuerySchema.parse(requestQuery(req)) as BookingListFilters
  const result = await service.listBookings(filters)
  sendSuccess(res, result.data, { ...result.meta })
})

export const getById = asyncHandler(async (req, res) => {
  const { bookingId } = bookingIdParamSchema.parse(req.params)
  const result = await service.getBooking(bookingId)
  sendSuccess(res, result)
})

export const cancel = asyncHandler(async (req, res) => {
  const { bookingId } = bookingIdParamSchema.parse(req.params)
  const result = await service.cancelBooking(bookingId)
  sendSuccess(res, result)
})

export const update = asyncHandler(async (req, res) => {
  const { bookingId } = bookingIdParamSchema.parse(req.params)
  const input = updateBookingSchema.parse(req.body) as UpdateBookingInput
  const result = await service.updateBooking(bookingId, input)
  sendSuccess(res, result)
})

export const remove = asyncHandler(async (req, res) => {
  const { bookingId } = bookingIdParamSchema.parse(req.params)
  const result = await service.deleteBooking(bookingId)
  sendSuccess(res, result)
})
