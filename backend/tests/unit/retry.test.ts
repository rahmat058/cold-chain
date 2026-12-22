import { Prisma } from '@prisma/client'
import { describe, expect, it } from 'vitest'
import { AppError } from '../../src/shared/error.js'
import { isTransientTransactionError, withTransactionRetry } from '../../src/shared/retry.js'

describe('transaction retry helper', () => {
  it('returns immediately when the operation succeeds', async () => {
    let attempts = 0
    const result = await withTransactionRetry(async () => {
      attempts += 1
      return 'ok'
    })
    expect(result).toBe('ok')
    expect(attempts).toBe(1)
  })

  it('retries transient conflicts and succeeds within the attempt cap', async () => {
    let attempts = 0
    let sleeps = 0
    const result = await withTransactionRetry(
      async () => {
        attempts += 1
        if (attempts < 3) throw new Error('ERROR: deadlock detected (SQLSTATE 40P01)')
        return 'recovered'
      },
      {
        maxAttempts: 3,
        baseDelayMs: 0,
        sleep: async () => {
          sleeps += 1
        },
      },
    )
    expect(result).toBe('recovered')
    expect(attempts).toBe(3)
    expect(sleeps).toBe(2)
  })

  it('throws after exhausting the bounded attempts', async () => {
    let attempts = 0
    await expect(
      withTransactionRetry(
        async () => {
          attempts += 1
          throw new Prisma.PrismaClientKnownRequestError('Transaction conflict', {
            code: 'P2034',
            clientVersion: 'test',
          })
        },
        { maxAttempts: 2, baseDelayMs: 0, sleep: async () => undefined },
      ),
    ).rejects.toThrow('Transaction conflict')
    expect(attempts).toBe(2)
  })

  it('does not retry business or validation errors', async () => {
    let attempts = 0
    await expect(
      withTransactionRetry(
        async () => {
          attempts += 1
          throw new AppError('INSUFFICIENT_CAPACITY', 'No capacity.')
        },
        { maxAttempts: 3, baseDelayMs: 0, sleep: async () => undefined },
      ),
    ).rejects.toBeInstanceOf(AppError)
    expect(attempts).toBe(1)
  })

  it('classifies deadlock and serialization errors as transient', () => {
    expect(isTransientTransactionError(new Error('deadlock detected'))).toBe(true)
    expect(isTransientTransactionError(new Error('could not serialize access due to concurrent update'))).toBe(true)
    expect(isTransientTransactionError(new Error('value too long'))).toBe(false)
    expect(isTransientTransactionError(new AppError('VALIDATION_ERROR', 'Invalid input.'))).toBe(false)
  })
})
