import { prisma } from "../../bootstrap/database.js";

export const findRescuePlanById = (id: string) =>
  prisma.rescuePlan.findUnique({
    where: { id },
    include: { emergency: true, allocations: { include: { truck: true } } },
  });

export const listRescuePlansByEmergency = (emergencyId: string) =>
  prisma.rescuePlan.findMany({
    where: { emergencyId },
    orderBy: { createdAt: "desc" },
    include: { allocations: { include: { truck: true } } },
  });
