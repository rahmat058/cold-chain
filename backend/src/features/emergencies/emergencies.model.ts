import { prisma } from "../../bootstrap/database.js";
import type { EmergencyListFilters } from "./emergencies.types.js";

export const findEmergencyById = (id: string) =>
  prisma.emergency.findUnique({
    where: { id },
    include: { rescuePlans: { include: { allocations: true } } },
  });

export const listEmergencyRecords = (filters: EmergencyListFilters) =>
  prisma.emergency.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.severity ? { severity: filters.severity } : {}),
      ...(filters.type ? { type: filters.type } : {}),
    },
    skip: (filters.page - 1) * filters.limit,
    take: filters.limit,
    orderBy: { createdAt: "desc" },
  });
