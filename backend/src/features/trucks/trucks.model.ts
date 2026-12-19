import type { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import type { DatabaseClient } from '../../shared/capacity.js'
import type { CreateTruckInput, TruckListFilters, UpdateTruckInput } from './trucks.types.js'

const truckInclude = {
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

export const createTruckRecord = (input: CreateTruckInput, client: DatabaseClient = prisma) =>
  client.truck.create({
    data: {
      truckNumber: input.truckNumber,
      totalCapacity: input.totalCapacity,
      status: input.status ?? 'AVAILABLE',
      origin: input.origin,
      destination: input.destination,
      latitude: input.latitude,
      longitude: input.longitude,
      temperatureZones: { create: input.temperatureZones },
    },
    include: truckInclude,
  })

export const updateTruckRecord = (id: string, input: UpdateTruckInput, client: DatabaseClient = prisma) => {
  const { temperatureZones, ...patch } = input
  const run = async (tx: Prisma.TransactionClient) => {
    if (temperatureZones) {
      await tx.truckTemperatureZone.deleteMany({ where: { truckId: id } })
    }
    return tx.truck.update({
      where: { id },
      data: {
        ...patch,
        ...(temperatureZones ? { temperatureZones: { create: temperatureZones } } : {}),
      },
      include: truckInclude,
    })
  }
  if (client === prisma) return prisma.$transaction(run)
  return run(client as Prisma.TransactionClient)
}
