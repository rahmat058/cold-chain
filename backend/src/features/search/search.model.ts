import type { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import type { DatabaseClient } from '../../shared/capacity.js'

const contains = (term: string) => ({ contains: term, mode: 'insensitive' as const })

export const searchTruckRecords = (term: string, client: DatabaseClient = prisma) =>
  client.truck.findMany({
    where: {
      OR: [
        { truckNumber: contains(term) },
        { origin: contains(term) },
        { destination: contains(term) },
        { region: contains(term) },
      ],
    },
    select: {
      id: true,
      truckNumber: true,
      status: true,
      origin: true,
      destination: true,
      region: true,
    },
    orderBy: [{ truckNumber: 'asc' }, { id: 'asc' }],
    take: 5,
  })

export const searchBookingRecords = (term: string, client: DatabaseClient = prisma) =>
  client.booking.findMany({
    where: {
      shipment: {
        OR: [{ reference: contains(term) }, { origin: contains(term) }, { destination: contains(term) }],
      },
    },
    select: {
      id: true,
      status: true,
      shipment: {
        select: {
          reference: true,
          origin: true,
          destination: true,
        },
      },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    take: 5,
  })

export const searchEmergencyRecords = (term: string, client: DatabaseClient = prisma) =>
  client.emergency.findMany({
    where: {
      OR: [{ truck: { truckNumber: contains(term) } }, { description: contains(term) }],
    },
    select: {
      id: true,
      type: true,
      severity: true,
      status: true,
      description: true,
      truck: { select: { truckNumber: true } },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    take: 5,
  })

export const searchRescuePlanRecords = (term: string, client: DatabaseClient = prisma) =>
  client.rescuePlan.findMany({
    where: {
      OR: [
        { emergency: { truck: { truckNumber: contains(term) } } },
        {
          allocations: {
            some: {
              OR: [
                { truck: { truckNumber: contains(term) } },
                {
                  shipment: {
                    OR: [{ reference: contains(term) }, { origin: contains(term) }, { destination: contains(term) }],
                  },
                },
              ],
            },
          },
        },
      ],
    },
    select: {
      id: true,
      status: true,
      emergency: {
        select: {
          truck: { select: { truckNumber: true } },
        },
      },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    take: 5,
  })

export const searchLocationRecords = async (
  term: string,
  client: DatabaseClient = prisma,
): Promise<Array<{ origin: string | null; destination: string | null }>> => {
  const locationFilter = (): Prisma.TruckWhereInput => ({
    OR: [{ origin: contains(term) }, { destination: contains(term) }],
  })
  const [trucks, shipments] = await Promise.all([
    client.truck.findMany({
      where: locationFilter(),
      select: { origin: true, destination: true },
      orderBy: [{ id: 'asc' }],
    }),
    client.shipment.findMany({
      where: { OR: [{ origin: contains(term) }, { destination: contains(term) }] },
      select: { origin: true, destination: true },
      orderBy: [{ id: 'asc' }],
    }),
  ])
  return [...trucks, ...shipments]
}
