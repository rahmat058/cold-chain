import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "../../bootstrap/database.js";
import { notImplemented } from "../../shared/error.js";
import type { AuditEventInput, AuditListFilters } from "./audit.types.js";

type AuditClient = Pick<PrismaClient, "auditLog"> | Prisma.TransactionClient;

export const recordAudit = async (
  input: AuditEventInput,
  client: AuditClient = prisma,
): Promise<void> => {
  await client.auditLog.create({
    data: {
      actor: input.actor,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: input.metadata as Prisma.InputJsonValue | undefined,
    },
  });
};

export const listAuditLogs = async (_filters: AuditListFilters): Promise<unknown> => {
  throw notImplemented("Audit log listing");
};
