import { Prisma } from '@prisma/client'
import { logger } from '../bootstrap/logger.js'

export interface TransactionRetryOptions {
  maxAttempts?: number
  baseDelayMs?: number
  sleep?: (delayMs: number) => Promise<void>
}

const defaultSleep = (delayMs: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, delayMs)
  })

export const isTransientTransactionError = (error: unknown): boolean => {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
    return true
  }
  const message = error instanceof Error ? error.message : String(error)
  return /40P01|40001|deadlock detected|could not serialize access/i.test(message)
}

export const withTransactionRetry = async <T>(
  operation: () => Promise<T>,
  options: TransactionRetryOptions = {},
): Promise<T> => {
  const maxAttempts = Math.max(1, options.maxAttempts ?? 3)
  const baseDelayMs = Math.max(0, options.baseDelayMs ?? 25)
  const sleep = options.sleep ?? defaultSleep

  let attempt = 1
  for (;;) {
    try {
      return await operation()
    } catch (error: unknown) {
      if (attempt >= maxAttempts || !isTransientTransactionError(error)) {
        throw error
      }
      const errorMessage = error instanceof Error ? error.message : String(error)
      logger.warn(
        `Retrying transaction after transient PostgreSQL conflict (attempt ${attempt}/${maxAttempts}): ${errorMessage}`,
      )
      const jitter = Math.floor(Math.random() * Math.max(1, baseDelayMs))
      await sleep(baseDelayMs * attempt + jitter)
      attempt += 1
    }
  }
}
