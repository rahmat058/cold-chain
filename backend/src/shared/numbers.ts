import type { Prisma } from '@prisma/client'

export type NumericLike = number | string | Prisma.Decimal | null | undefined

export const toNumber = (value: NumericLike): number | null => {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export const toRequiredNumber = (value: NumericLike): number => {
  const parsed = toNumber(value)
  if (parsed === null) {
    throw new Error('Expected a finite numeric value.')
  }
  return parsed
}

export const roundScore = (value: number): number => Math.round(value * 100) / 100

export const clamp = (value: number, min = 0, max = 100): number => Math.min(max, Math.max(min, value))
