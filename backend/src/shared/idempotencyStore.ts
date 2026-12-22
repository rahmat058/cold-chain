import type { IdempotencyScope, IdempotencyStatus, Prisma } from '@prisma/client'

export interface IdempotencyRow {
  id: string
  scope: IdempotencyScope
  key: string
  requestHash: string
  status: IdempotencyStatus
  response: Prisma.JsonValue | null
}

export const claimIdempotencyRecord = async (
  tx: Prisma.TransactionClient,
  scope: IdempotencyScope,
  key: string,
  requestHash: string,
): Promise<IdempotencyRow | null> => {
  await tx.$executeRaw`
    INSERT INTO "IdempotencyRecord" ("id", "scope", "key", "requestHash", "status", "createdAt", "updatedAt")
    VALUES (gen_random_uuid(), ${scope}::"IdempotencyScope", ${key}, ${requestHash}, 'PROCESSING'::"IdempotencyStatus", now(), now())
    ON CONFLICT ("scope", "key") DO NOTHING
  `
  const rows = await tx.$queryRaw<IdempotencyRow[]>`
    SELECT "id", "scope", "key", "requestHash", "status", "response"
    FROM "IdempotencyRecord"
    WHERE "scope" = ${scope}::"IdempotencyScope" AND "key" = ${key}
    FOR UPDATE
  `
  return rows[0] ?? null
}

export const completeIdempotencyRecord = (tx: Prisma.TransactionClient, id: string, response: Prisma.InputJsonValue) =>
  tx.idempotencyRecord.update({
    where: { id },
    data: { status: 'COMPLETED', response },
  })
