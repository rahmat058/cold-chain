import type { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import type { DatabaseClient } from '../../shared/capacity.js'
import type { ProposedRescueAllocation, RescueAllocationStatus } from './rescue.types.js'

const planInclude = {
  emergency: true,
  allocations: {
    include: { truck: true, shipment: true },
    orderBy: { id: 'asc' },
  },
} satisfies Prisma.RescuePlanInclude

export type RescuePlanRecord = Prisma.RescuePlanGetPayload<{ include: typeof planInclude }>
export type EmergencyWithTruckRecord = Prisma.EmergencyGetPayload<{ include: { truck: true } }>
export type TruckWithZonesRecord = Prisma.TruckGetPayload<{ include: { temperatureZones: true } }>
export type SourceAllocationRecord = Prisma.BookingAllocationGetPayload<{ include: { booking: true } }>

export const lockEmergencyRow = async (tx: Prisma.TransactionClient, emergencyId: string): Promise<boolean> => {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Emergency" WHERE "id" = ${emergencyId}::uuid FOR UPDATE
  `
  return rows.length > 0
}

export const findEmergencyWithTruck = (emergencyId: string, client: DatabaseClient = prisma) =>
  client.emergency.findUnique({
    where: { id: emergencyId },
    include: { truck: true },
  })

export const listAllTrucksWithZones = (client: DatabaseClient = prisma) =>
  client.truck.findMany({
    include: { temperatureZones: true },
    orderBy: { id: 'asc' },
  })

export const findTruckWithZonesById = (truckId: string, client: DatabaseClient = prisma) =>
  client.truck.findUnique({
    where: { id: truckId },
    include: { temperatureZones: true },
  })

export const findSourceAllocationsByIds = (ids: string[], client: DatabaseClient = prisma) =>
  client.bookingAllocation.findMany({
    where: { id: { in: ids } },
    include: { booking: true },
  })

export const transitionPlanIfCurrent = (
  tx: Prisma.TransactionClient,
  rescuePlanId: string,
  where: { status: 'PENDING_APPROVAL' | 'APPROVED'; revision: number },
  data: Prisma.RescuePlanUpdateManyMutationInput,
) =>
  tx.rescuePlan.updateMany({
    where: {
      id: rescuePlanId,
      status: where.status,
      revision: where.revision,
    },
    data,
  })

export const updatePlanAllocationStatuses = (
  tx: Prisma.TransactionClient,
  rescuePlanId: string,
  fromStatus: RescueAllocationStatus,
  toStatus: RescueAllocationStatus,
) =>
  tx.rescueAllocation.updateMany({
    where: { rescuePlanId, status: fromStatus },
    data: { status: toStatus },
  })

export const updateSourceAllocation = (
  tx: Prisma.TransactionClient,
  allocationId: string,
  data: Prisma.BookingAllocationUpdateInput,
) => tx.bookingAllocation.update({ where: { id: allocationId }, data })

export const countActiveRescuePlansForEmergency = (
  emergencyId: string,
  excludePlanId: string | null = null,
  client: DatabaseClient = prisma,
) =>
  client.rescuePlan.count({
    where: {
      emergencyId,
      status: { in: ['PENDING_APPROVAL', 'APPROVED', 'DISPATCHED'] },
      ...(excludePlanId ? { id: { not: excludePlanId } } : {}),
    },
  })

export const createRescuePlanRecord = (
  input: {
    emergencyId: string
    plannerVersion: string
    score: number | null
    explanation: Prisma.InputJsonValue
    allocations: ProposedRescueAllocation[]
  },
  client: DatabaseClient = prisma,
): Promise<RescuePlanRecord> =>
  client.rescuePlan.create({
    data: {
      emergencyId: input.emergencyId,
      status: 'PENDING_APPROVAL',
      revision: 1,
      plannerVersion: input.plannerVersion,
      score: input.score,
      explanation: input.explanation,
      allocations: {
        create: input.allocations.map((allocation) => ({
          truckId: allocation.truckId,
          shipmentId: allocation.shipmentId,
          palletCount: allocation.palletCount,
          status: 'PROPOSED',
          sourceAllocationId: allocation.sourceAllocationId,
        })),
      },
    },
    include: planInclude,
  })

export const findRescuePlanById = (rescuePlanId: string, client: DatabaseClient = prisma) =>
  client.rescuePlan.findUnique({
    where: { id: rescuePlanId },
    include: planInclude,
  })

export const listRescuePlansByEmergency = (emergencyId: string, client: DatabaseClient = prisma) =>
  client.rescuePlan.findMany({
    where: { emergencyId },
    orderBy: { createdAt: 'desc' },
    include: planInclude,
  })

export const deleteRescuePlanRecord = (rescuePlanId: string, client: DatabaseClient = prisma) =>
  client.rescuePlan.delete({ where: { id: rescuePlanId }, select: { id: true } })
