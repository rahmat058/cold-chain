import type { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import type { DatabaseClient } from '../../shared/capacity.js'
import type {
  AffectedShipmentDto,
  CreateEmergencyInput,
  EmergencyListFilters,
  EmergencyStatus,
  EmergencyType,
  Severity,
} from './emergencies.types.js'

export const RESCUE_PLAN_GENERATION_STATUSES: EmergencyStatus[] = [
  'DETECTED',
  'PLANNING',
  'PENDING_APPROVAL',
  'REJECTED',
]

export const OPEN_TEMPERATURE_BREACH_STATUSES: EmergencyStatus[] = [
  'DETECTED',
  'PLANNING',
  'PENDING_APPROVAL',
  'APPROVED',
  'DISPATCHED',
]

const emergencyInclude = {
  truck: true,
  rescuePlans: {
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      emergencyId: true,
      status: true,
      revision: true,
      plannerVersion: true,
      explanation: true,
      createdAt: true,
    },
  },
} satisfies Prisma.EmergencyInclude

export type EmergencyRecord = Prisma.EmergencyGetPayload<{ include: { truck: true } }>
export type EmergencyDetailRecord = Prisma.EmergencyGetPayload<{ include: typeof emergencyInclude }>

export const affectedAllocationInclude = {
  booking: { include: { shipment: true } },
} satisfies Prisma.BookingAllocationInclude

export type AffectedAllocationRecord = Prisma.BookingAllocationGetPayload<{
  include: typeof affectedAllocationInclude
}>

const buildEmergencyWhere = (filters: EmergencyListFilters): Prisma.EmergencyWhereInput => ({
  ...(filters.status ? { status: filters.status } : {}),
  ...(filters.severity ? { severity: filters.severity } : {}),
  ...(filters.type ? { type: filters.type } : {}),
})

export const findEmergencyById = (id: string, client: DatabaseClient = prisma) =>
  client.emergency.findUnique({
    where: { id },
    include: emergencyInclude,
  })

export const listEmergencyRecords = (filters: EmergencyListFilters, client: DatabaseClient = prisma) =>
  client.emergency.findMany({
    where: buildEmergencyWhere(filters),
    skip: (filters.page - 1) * filters.limit,
    take: filters.limit,
    orderBy: { createdAt: 'desc' },
    include: { truck: true },
  })

export const countEmergencyRecords = (filters: EmergencyListFilters, client: DatabaseClient = prisma) =>
  client.emergency.count({ where: buildEmergencyWhere(filters) })

export const findTruckForEmergency = (truckId: string, client: DatabaseClient = prisma) =>
  client.truck.findUnique({
    where: { id: truckId },
    include: { temperatureZones: true },
  })

export const updateTruckStatus = (
  truckId: string,
  status: 'OUT_OF_SERVICE' | 'MAINTENANCE',
  client: DatabaseClient = prisma,
) =>
  client.truck.update({
    where: { id: truckId },
    data: { status, version: { increment: 1 } },
  })

export const findOpenTemperatureBreachEmergency = (truckId: string, client: DatabaseClient = prisma) =>
  client.emergency.findFirst({
    where: {
      truckId,
      type: 'TEMPERATURE_BREACH',
      status: { in: OPEN_TEMPERATURE_BREACH_STATUSES },
    },
    include: { truck: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })

export const createEmergencyRecord = (
  input: CreateEmergencyInput,
  status: EmergencyStatus,
  affectedShipments: AffectedShipmentDto[],
  client: DatabaseClient = prisma,
) =>
  client.emergency.create({
    data: {
      truckId: input.truckId,
      type: input.type as EmergencyType,
      severity: input.severity as Severity,
      status,
      description: input.description,
      observedTemp: input.observedTemp,
      affectedShipments: affectedShipments as unknown as Prisma.InputJsonValue,
    },
    include: { truck: true },
  })

export const findActiveAllocationsForTruck = (truckId: string, client: DatabaseClient = prisma) =>
  client.bookingAllocation.findMany({
    where: {
      truckId,
      status: 'ACTIVE',
      booking: { status: { in: ['CONFIRMED', 'DISRUPTED'] } },
    },
    include: affectedAllocationInclude,
    orderBy: { id: 'asc' },
  })

export const updateEmergencyStatus = (emergencyId: string, status: EmergencyStatus, client: DatabaseClient = prisma) =>
  client.emergency.update({ where: { id: emergencyId }, data: { status } })

export const updateEmergencyStatusIfCurrent = (
  emergencyId: string,
  fromStatuses: EmergencyStatus[],
  status: EmergencyStatus,
  client: DatabaseClient = prisma,
) =>
  client.emergency.updateMany({
    where: { id: emergencyId, status: { in: fromStatuses } },
    data: { status },
  })

export const lockEmergencyRow = async (tx: Prisma.TransactionClient, emergencyId: string): Promise<boolean> => {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Emergency" WHERE "id" = ${emergencyId}::uuid FOR UPDATE
  `
  return rows.length > 0
}

export const updateEmergencyRecord = (
  emergencyId: string,
  data: Prisma.EmergencyUpdateInput,
  client: DatabaseClient = prisma,
) => client.emergency.update({ where: { id: emergencyId }, data, include: { truck: true } })

export const countRescueAllocationsForEmergency = (emergencyId: string, client: DatabaseClient = prisma) =>
  client.rescueAllocation.count({ where: { rescuePlan: { emergencyId } } })

export const countActiveRescueAllocationsForEmergency = (emergencyId: string, client: DatabaseClient = prisma) =>
  client.rescueAllocation.count({
    where: {
      status: { in: ['RESERVED', 'DISPATCHED'] },
      rescuePlan: { emergencyId },
    },
  })

export const deleteRescuePlansForEmergency = (emergencyId: string, client: DatabaseClient = prisma) =>
  client.rescuePlan.deleteMany({ where: { emergencyId } })

export const deleteEmergencyRecord = (emergencyId: string, client: DatabaseClient = prisma) =>
  client.emergency.delete({ where: { id: emergencyId }, select: { id: true } })
