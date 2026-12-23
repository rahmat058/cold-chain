import { ZodError } from 'zod'
import type { ErrorRequestHandler, RequestHandler } from 'express'
import { logger } from '../bootstrap/logger.js'

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'IDEMPOTENCY_KEY_REQUIRED'
  | 'NOT_FOUND'
  | 'IDEMPOTENCY_KEY_REUSED'
  | 'INSUFFICIENT_CAPACITY'
  | 'CAPACITY_CHANGED_RETRY'
  | 'SHIPMENT_ALREADY_BOOKED'
  | 'BOOKING_NOT_EDITABLE'
  | 'TRUCK_VERSION_CONFLICT'
  | 'RESCUE_PLAN_ALREADY_PROCESSED'
  | 'RESCUE_CAPACITY_CHANGED'
  | 'TRUCK_NOT_ELIGIBLE'
  | 'NO_TEMPERATURE_COMPATIBLE_TRUCK'
  | 'INTERNAL_ERROR'
  | 'DATABASE_UNAVAILABLE'
  | 'NOT_IMPLEMENTED'

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  IDEMPOTENCY_KEY_REQUIRED: 400,
  NOT_FOUND: 404,
  IDEMPOTENCY_KEY_REUSED: 409,
  INSUFFICIENT_CAPACITY: 409,
  CAPACITY_CHANGED_RETRY: 409,
  SHIPMENT_ALREADY_BOOKED: 409,
  BOOKING_NOT_EDITABLE: 409,
  TRUCK_VERSION_CONFLICT: 409,
  RESCUE_PLAN_ALREADY_PROCESSED: 409,
  RESCUE_CAPACITY_CHANGED: 409,
  TRUCK_NOT_ELIGIBLE: 422,
  NO_TEMPERATURE_COMPATIBLE_TRUCK: 422,
  INTERNAL_ERROR: 500,
  DATABASE_UNAVAILABLE: 503,
  NOT_IMPLEMENTED: 501,
}

export class AppError extends Error {
  readonly code: ErrorCode
  readonly status: number
  readonly details: unknown

  constructor(code: ErrorCode, message: string, details: unknown = []) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.status = STATUS_BY_CODE[code]
    this.details = details
  }
}

export const appError = (code: ErrorCode, message: string, details?: unknown): AppError =>
  new AppError(code, message, details)

export const notImplemented = (feature: string): AppError =>
  appError('NOT_IMPLEMENTED', `${feature} is scaffolded but not implemented yet.`)

export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    })
    return
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The request is invalid.',
        details: err.issues,
      },
    })
    return
  }

  if (err instanceof SyntaxError && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'The request body is not valid JSON.', details: [] },
    })
    return
  }

  logger.error(err instanceof Error ? (err.stack ?? err.message) : String(err))
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.', details: [] },
  })
}

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found.`,
      details: [],
    },
  })
}
