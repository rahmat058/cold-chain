import type { Prisma, PrismaClient } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import { logger } from '../../bootstrap/logger.js'
import * as model from './audit.model.js'
import type { AuditEventInput, AuditListFilters, AuditListResult, AuditLogDto } from './audit.types.js'

type AuditClient = Pick<PrismaClient, 'auditLog'> | Prisma.TransactionClient

export const recordAudit = async (input: AuditEventInput, client: AuditClient = prisma): Promise<void> => {
  await client.auditLog.create({
    data: {
      actor: input.actor,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: input.metadata as Prisma.InputJsonValue | undefined,
    },
  })
}

export const recordAuditBestEffort = async (input: AuditEventInput): Promise<void> => {
  try {
    await recordAudit(input)
  } catch (error: unknown) {
    logger.warn(`Audit write failed for ${input.action}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

const toMetadata = (value: Prisma.JsonValue | null): Record<string, unknown> | null => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

const mapAuditLog = (record: {
  id: string
  actor: string
  action: string
  entityType: string
  entityId: string
  metadata: Prisma.JsonValue | null
  createdAt: Date
}): AuditLogDto => ({
  id: record.id,
  actor: record.actor,
  action: record.action,
  entityType: record.entityType,
  entityId: record.entityId,
  metadata: toMetadata(record.metadata),
  createdAt: record.createdAt.toISOString(),
})

export const listAuditLogs = async (filters: AuditListFilters): Promise<AuditListResult> => {
  const [records, total] = await Promise.all([model.listAuditRecords(filters), model.countAuditRecords(filters)])
  return {
    data: records.map(mapAuditLog),
    meta: { page: filters.page, limit: filters.limit, total },
  }
}
