import { prisma } from "../../bootstrap/database.js";
import type { AuditListFilters } from "./audit.types.js";

export const listAuditRecords = (filters: AuditListFilters, skip: number, take: number) =>
  prisma.auditLog.findMany({
    where: {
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
    },
    skip,
    take,
    orderBy: { createdAt: "desc" },
  });
