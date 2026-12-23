import type { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import type { DatabaseClient } from '../../shared/capacity.js'
import { hubSelect } from '../hubs/hubs.model.js'
import type { CreateTruckInput, TruckListFilters, UpdateTruckInput } from './trucks.types.js'

const truckInclude = {
  originHub: { select: hubSelect },
  destinationHub: { select: hubSelect },
  temperatureZones: true,
  allocations: {
    where: {
      status: 'ACTIVE',
      booking: { status: { in: ['CONFIRMED', 'DISRUPTED'] } },
    },
    select: { palletCount: true },
  },
  rescueAllocations: {
    where: { status: { in: ['RESERVED', 'DISPATCHED'] } },
    select: { palletCount: true },
  },
} satisfies Prisma.TruckInclude

export type TruckRecord = Prisma.TruckGetPayload<{ include: typeof truckInclude }>

export interface TruckHubPatch {
  originHubId?: string | null
  destinationHubId?: string | null
}

const buildTruckWhere = (filters: TruckListFilters): Prisma.TruckWhereInput => ({
  ...(filters.status ? { status: filters.status } : {}),
  ...(filters.search
    ? {
        OR: [
          { truckNumber: { contains: filters.search, mode: 'insensitive' as const } },
          { origin: { contains: filters.search, mode: 'insensitive' as const } },
          { destination: { contains: filters.search, mode: 'insensitive' as const } },
        ],
      }
    : {}),
})

export const findTruckById = (id: string, client: DatabaseClient = prisma) =>
  client.truck.findUnique({
    where: { id },
    include: truckInclude,
  })

export const findTruckByNumber = (truckNumber: string, client: DatabaseClient = prisma) =>
  client.truck.findUnique({ where: { truckNumber } })

export const listTruckRecords = (filters: TruckListFilters, client: DatabaseClient = prisma) =>
  client.truck.findMany({
    where: buildTruckWhere(filters),
    skip: (filters.page - 1) * filters.limit,
    take: filters.limit,
    orderBy: [{ createdAt: 'desc' }, { truckNumber: 'asc' }],
    include: truckInclude,
  })

export const countTruckRecords = (filters: TruckListFilters, client: DatabaseClient = prisma) =>
  client.truck.count({ where: buildTruckWhere(filters) })

export const createTruckRecord = (
  input: CreateTruckInput,
  hubLinks: { originHubId: string | null; destinationHubId: string | null },
  client: DatabaseClient = prisma,
) =>
  client.truck.create({
    data: {
      truckNumber: input.truckNumber,
      totalCapacity: input.totalCapacity,
      status: input.status ?? 'AVAILABLE',
      origin: input.origin,
      destination: input.destination,
      originHubId: hubLinks.originHubId,
      destinationHubId: hubLinks.destinationHubId,
      latitude: input.latitude,
      longitude: input.longitude,
      temperatureZones: { create: input.temperatureZones },
    },
    include: truckInclude,
  })

export const updateTruckRecord = (
  id: string,
  input: UpdateTruckInput,
  hubLinks: TruckHubPatch,
  client: DatabaseClient = prisma,
) => {
  const { temperatureZones, expectedVersion: _expectedVersion, ...patch } = input
  const run = async (tx: Prisma.TransactionClient) => {
    if (temperatureZones) {
      await tx.truckTemperatureZone.deleteMany({ where: { truckId: id } })
    }
    return tx.truck.update({
      where: { id },
      data: {
        ...patch,
        ...hubLinks,
        version: { increment: 1 },
        ...(temperatureZones ? { temperatureZones: { create: temperatureZones } } : {}),
      },
      include: truckInclude,
    })
  }
  if (client === prisma) return prisma.$transaction(run)
  return run(client as Prisma.TransactionClient)
}

const truckSlotsInclude = {
  temperatureZones: true,
  allocations: {
    where: {
      status: 'ACTIVE',
      booking: { status: { in: ['CONFIRMED', 'DISRUPTED'] } },
    },
    include: { booking: { include: { shipment: true } } },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
  rescueAllocations: {
    where: { status: { in: ['RESERVED', 'DISPATCHED'] } },
    include: { shipment: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.TruckInclude

export type TruckSlotsRecord = Prisma.TruckGetPayload<{ include: typeof truckSlotsInclude }>

export const findTruckForSlots = (id: string, client: DatabaseClient = prisma) =>
  client.truck.findUnique({
    where: { id },
    include: truckSlotsInclude,
  })

export const listAllTruckIds = (client: DatabaseClient = prisma) =>
  client.truck.findMany({ select: { id: true }, orderBy: { id: 'asc' } })

export const findTruckAllocationsForDeletion = (truckId: string, client: DatabaseClient = prisma) =>
  client.bookingAllocation.findMany({
    where: { truckId },
    select: {
      id: true,
      bookingId: true,
      palletCount: true,
      booking: { select: { shipmentId: true } },
    },
    orderBy: { id: 'asc' },
  })

export const findBookingsForDeletion = async (bookingIds: string[], client: DatabaseClient = prisma) => {
  if (bookingIds.length === 0) return []
  return client.booking.findMany({
    where: { id: { in: bookingIds } },
    select: {
      id: true,
      shipmentId: true,
      allocations: { select: { id: true, truckId: true } },
    },
    orderBy: { id: 'asc' },
  })
}

export const findEmergenciesByTruckId = (truckId: string, client: DatabaseClient = prisma) =>
  client.emergency.findMany({
    where: { truckId },
    select: { id: true },
    orderBy: { id: 'asc' },
  })

export const findShipmentsWithoutOtherBookings = async (
  shipmentIds: string[],
  excludedBookingIds: string[],
  client: DatabaseClient = prisma,
): Promise<string[]> => {
  if (shipmentIds.length === 0) return []
  const remaining = await client.booking.findMany({
    where: {
      shipmentId: { in: shipmentIds },
      ...(excludedBookingIds.length > 0 ? { id: { notIn: excludedBookingIds } } : {}),
    },
    select: { shipmentId: true },
  })
  const kept = new Set(remaining.map((booking) => booking.shipmentId))
  return shipmentIds.filter((shipmentId) => !kept.has(shipmentId))
}

export interface TruckDeletionRescuePlanParams {
  truckId: string
  emergencyIds: string[]
  shipmentIds: string[]
  sourceAllocationIds: string[]
}

export const findRescuePlansForTruckDeletion = (
  params: TruckDeletionRescuePlanParams,
  client: DatabaseClient = prisma,
) => {
  const conditions: Prisma.RescuePlanWhereInput[] = [{ allocations: { some: { truckId: params.truckId } } }]
  if (params.emergencyIds.length > 0) {
    conditions.push({ emergencyId: { in: params.emergencyIds } })
  }
  if (params.shipmentIds.length > 0) {
    conditions.push({ allocations: { some: { shipmentId: { in: params.shipmentIds } } } })
  }
  if (params.sourceAllocationIds.length > 0) {
    conditions.push({ allocations: { some: { sourceAllocationId: { in: params.sourceAllocationIds } } } })
  }
  return client.rescuePlan.findMany({
    where: { OR: conditions },
    select: { id: true, emergencyId: true },
  })
}

export const deleteRescuePlansByIds = (ids: string[], client: DatabaseClient = prisma) =>
  ids.length === 0 ? Promise.resolve({ count: 0 }) : client.rescuePlan.deleteMany({ where: { id: { in: ids } } })

export const deleteBookingsByIds = (ids: string[], client: DatabaseClient = prisma) =>
  ids.length === 0 ? Promise.resolve({ count: 0 }) : client.booking.deleteMany({ where: { id: { in: ids } } })

export const deleteShipmentsByIds = (ids: string[], client: DatabaseClient = prisma) =>
  ids.length === 0 ? Promise.resolve({ count: 0 }) : client.shipment.deleteMany({ where: { id: { in: ids } } })

export const deleteEmergenciesByIds = (ids: string[], client: DatabaseClient = prisma) =>
  ids.length === 0 ? Promise.resolve({ count: 0 }) : client.emergency.deleteMany({ where: { id: { in: ids } } })

export const deleteTruckRecord = (id: string, client: DatabaseClient = prisma) =>
  client.truck.delete({ where: { id }, select: { id: true } })
