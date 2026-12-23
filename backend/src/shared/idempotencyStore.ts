import type { IdempotencyScope, IdempotencyStatus, Prisma } from '@prisma/client'

export const IDEMPOTENCY_TTL_HOURS = 24
export const IDEMPOTENCY_TTL_MS = IDEMPOTENCY_TTL_HOURS * 60 * 60 * 1000

export interface IdempotencyRow {
  id: string
  scope: IdempotencyScope
  key: string
  requestHash: string
  status: IdempotencyStatus
  statusCode: number | null
  response: Prisma.JsonValue | null
  expiresAt: Date | null
}

export const isIdempotencyExpired = (expiresAt: Date | null, now: Date = new Date()): boolean =>
  expiresAt !== null && expiresAt.getTime() <= now.getTime()

export const claimIdempotencyRecord = async (
  tx: Prisma.TransactionClient,
  scope: IdempotencyScope,
  key: string,
  requestHash: string,
): Promise<IdempotencyRow | null> => {
  const now = new Date()
  const expiresAt = new Date(now.getTime() + IDEMPOTENCY_TTL_MS)

  await tx.$executeRaw`
    INSERT INTO "IdempotencyRecord" ("id", "scope", "key", "requestHash", "status", "createdAt", "updatedAt", "expiresAt")
    VALUES (gen_random_uuid(), ${scope}::"IdempotencyScope", ${key}, ${requestHash}, 'PROCESSING'::"IdempotencyStatus", now(), now(), ${expiresAt})
    ON CONFLICT ("scope", "key") DO NOTHING
  `
  const rows = await tx.$queryRaw<IdempotencyRow[]>`
    SELECT "id", "scope", "key", "requestHash", "status", "statusCode", "response", "expiresAt"
    FROM "IdempotencyRecord"
    WHERE "scope" = ${scope}::"IdempotencyScope" AND "key" = ${key}
    FOR UPDATE
  `
  const row = rows[0] ?? null
  if (!row) return null
  if (!isIdempotencyExpired(row.expiresAt, now)) return row

  const resetRows = await tx.$queryRaw<IdempotencyRow[]>`
    UPDATE "IdempotencyRecord"
    SET "requestHash" = ${requestHash},
        "status" = 'PROCESSING'::"IdempotencyStatus",
        "statusCode" = NULL,
        "response" = NULL,
        "expiresAt" = ${expiresAt},
        "updatedAt" = now()
    WHERE "id" = ${row.id}::uuid
    RETURNING "id", "scope", "key", "requestHash", "status", "statusCode", "response", "expiresAt"
  `
  return resetRows[0] ?? row
}

export const completeIdempotencyRecord = (
  tx: Prisma.TransactionClient,
  id: string,
  response: Prisma.InputJsonValue,
  statusCode: number,
) =>
  tx.idempotencyRecord.update({
    where: { id },
    data: {
      status: 'COMPLETED',
      response,
      statusCode,
      expiresAt: new Date(Date.now() + IDEMPOTENCY_TTL_MS),
    },
  })
