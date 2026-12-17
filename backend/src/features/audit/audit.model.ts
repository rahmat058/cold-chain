import type { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import type { AuditListFilters } from './audit.types.js'

const buildAuditWhere = (filters: AuditListFilters): Prisma.AuditLogWhereInput => ({
  ...(filters.entityType ? { entityType: filters.entityType } : {}),
  ...(filters.entityId ? { entityId: filters.entityId } : {}),
  ...(filters.action ? { action: filters.action } : {}),
  ...(filters.from || filters.to
    ? {
        createdAt: {
          ...(filters.from ? { gte: new Date(filters.from) } : {}),
          ...(filters.to ? { lte: new Date(filters.to) } : {}),
        },
      }
    : {}),
})

export const listAuditRecords = (filters: AuditListFilters) => {
  const skip = (filters.page - 1) * filters.limit
  return prisma.auditLog.findMany({
    where: buildAuditWhere(filters),
    skip,
    take: filters.limit,
    orderBy: { createdAt: 'desc' },
  })
}

export const countAuditRecords = (filters: AuditListFilters) =>
  prisma.auditLog.count({ where: buildAuditWhere(filters) })
