import type { Request } from 'express'
import { appError } from './error.js'

export const IDEMPOTENCY_KEY_MAX_LENGTH = 200

export const requestQuery = (req: Request): Record<string, unknown> => (req.query ?? {}) as Record<string, unknown>

export const requestParams = (req: Request): Record<string, string> => (req.params ?? {}) as Record<string, string>

export const idempotencyKey = (req: Request): string | undefined => {
  const value = req.header('Idempotency-Key')
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (trimmed === '') return undefined
  if (trimmed.length > IDEMPOTENCY_KEY_MAX_LENGTH) {
    throw appError('VALIDATION_ERROR', `Idempotency-Key must be ${IDEMPOTENCY_KEY_MAX_LENGTH} characters or fewer.`)
  }
  return trimmed
}
