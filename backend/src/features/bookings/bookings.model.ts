import type { IdempotencyStatus, Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import type { DatabaseClient } from '../../shared/capacity.js'
import type { BookingListFilters, Urgency } from './bookings.types.js'

const bookingInclude = {
  shipment: true,
  allocations: {
    include: { truck: true },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.BookingInclude

export type BookingRecord = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>

const buildBookingWhere = (filters: BookingListFilters): Prisma.BookingWhereInput => ({
  ...(filters.status ? { status: filters.status } : {}),
  ...(filters.shipmentReference
    ? {
        shipment: {
          reference: { contains: filters.shipmentReference, mode: 'insensitive' as const },
        },
      }
    : {}),
})

export interface IdempotencyRow {
  id: string
  key: string
  requestHash: string
  status: IdempotencyStatus
  response: Prisma.JsonValue | null
}

export const claimIdempotencyRecord = async (
  tx: Prisma.TransactionClient,
  key: string,
  requestHash: string,
): Promise<IdempotencyRow | null> => {
  await tx.$executeRaw`
    INSERT INTO "IdempotencyRecord" ("id", "key", "requestHash", "status", "createdAt", "updatedAt")
    VALUES (gen_random_uuid(), ${key}, ${requestHash}, 'PROCESSING'::"IdempotencyStatus", now(), now())
    ON CONFLICT ("key") DO NOTHING
  `
  const rows = await tx.$queryRaw<IdempotencyRow[]>`
    SELECT "id", "key", "requestHash", "status", "response"
    FROM "IdempotencyRecord"
    WHERE "key" = ${key}
    FOR UPDATE
  `
  return rows[0] ?? null
}

export const completeIdempotencyRecord = (tx: Prisma.TransactionClient, id: string, response: Prisma.InputJsonValue) =>
  tx.idempotencyRecord.update({
    where: { id },
    data: { status: 'COMPLETED', response },
  })

export const findShipmentByReference = (reference: string, client: DatabaseClient = prisma) =>
  client.shipment.findUnique({
    where: { reference },
    include: {
      bookings: {
        where: { status: { in: ['CONFIRMED', 'DISRUPTED'] } },
        select: { id: true, status: true },
      },
    },
  })

export const createShipmentRecord = (
  input: {
    reference: string
    palletCount: number
    requiredMinTemp: number
    requiredMaxTemp: number
    origin: string
    destination: string
    urgency: Urgency
    deliveryBy: Date | null
  },
  client: DatabaseClient = prisma,
) =>
  client.shipment.create({
    data: {
      ...input,
      status: 'BOOKED',
    },
  })

export const updateShipmentRecord = (
  id: string,
  input: {
    reference: string
    palletCount: number
    requiredMinTemp: number
    requiredMaxTemp: number
    origin: string
    destination: string
    urgency: Urgency
    deliveryBy: Date | null
  },
  client: DatabaseClient = prisma,
) =>
  client.shipment.update({
    where: { id },
    data: { ...input, status: 'BOOKED' },
  })

export const updateShipmentStatus = (id: string, status: 'BOOKED' | 'CANCELLED', client: DatabaseClient = prisma) =>
  client.shipment.update({ where: { id }, data: { status } })

export const updateShipmentDetailsRecord = (
  id: string,
  input: {
    reference: string
    palletCount: number
    requiredMinTemp: number
    requiredMaxTemp: number
    origin: string
    destination: string
    urgency: Urgency
    deliveryBy: Date | null
    status: 'BOOKED' | 'DISRUPTED'
  },
  client: DatabaseClient = prisma,
) =>
  client.shipment.update({
    where: { id },
    data: input,
  })

export const listAvailableTrucksWithZones = (client: DatabaseClient = prisma) =>
  client.truck.findMany({
    where: { status: 'AVAILABLE' },
    include: { temperatureZones: true },
    orderBy: { id: 'asc' },
  })

export const listAllTrucksWithZones = (client: DatabaseClient = prisma) =>
  client.truck.findMany({
    include: { temperatureZones: true },
    orderBy: { id: 'asc' },
  })

export const findTruckWithZonesById = (id: string, client: DatabaseClient = prisma) =>
  client.truck.findUnique({
    where: { id },
    include: { temperatureZones: true },
  })

export const createBookingRecord = (
  shipmentId: string,
  allocations: Array<{ truckId: string; palletCount: number }>,
  client: DatabaseClient = prisma,
): Promise<BookingRecord> =>
  client.booking.create({
    data: {
      shipmentId,
      status: 'CONFIRMED',
      allocations: {
        create: allocations.map((allocation) => ({
          truckId: allocation.truckId,
          palletCount: allocation.palletCount,
          status: 'ACTIVE',
        })),
      },
    },
    include: bookingInclude,
  })

export const lockBookingRow = async (tx: Prisma.TransactionClient, bookingId: string): Promise<boolean> => {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Booking" WHERE "id" = ${bookingId}::uuid FOR UPDATE
  `
  return rows.length > 0
}

export const findBookingById = (id: string, client: DatabaseClient = prisma) =>
  client.booking.findUnique({
    where: { id },
    include: bookingInclude,
  })

export const listBookingRecords = (filters: BookingListFilters, client: DatabaseClient = prisma) =>
  client.booking.findMany({
    where: buildBookingWhere(filters),
    skip: (filters.page - 1) * filters.limit,
    take: filters.limit,
    orderBy: { createdAt: 'desc' },
    include: bookingInclude,
  })

export const countBookingRecords = (filters: BookingListFilters, client: DatabaseClient = prisma) =>
  client.booking.count({ where: buildBookingWhere(filters) })

export const releaseActiveAllocations = (bookingId: string, releasedAt: Date, client: DatabaseClient = prisma) =>
  client.bookingAllocation.updateMany({
    where: { bookingId, status: 'ACTIVE' },
    data: { status: 'RELEASED', releasedAt },
  })

export const updateBookingStatus = (id: string, status: 'CANCELLED', client: DatabaseClient = prisma) =>
  client.booking.update({ where: { id }, data: { status } })

export const deleteBookingAllocations = (bookingId: string, client: DatabaseClient = prisma) =>
  client.bookingAllocation.deleteMany({ where: { bookingId } })

export const createBookingAllocations = (
  bookingId: string,
  allocations: Array<{ truckId: string; palletCount: number }>,
  client: DatabaseClient = prisma,
) =>
  client.bookingAllocation.createMany({
    data: allocations.map((allocation) => ({
      bookingId,
      truckId: allocation.truckId,
      palletCount: allocation.palletCount,
      status: 'ACTIVE' as const,
    })),
  })

export const findRescuePlansForBookingDeletion = (
  shipmentId: string,
  sourceAllocationIds: string[],
  client: DatabaseClient = prisma,
) =>
  client.rescuePlan.findMany({
    where: {
      OR: [
        { allocations: { some: { shipmentId } } },
        ...(sourceAllocationIds.length > 0
          ? [{ allocations: { some: { sourceAllocationId: { in: sourceAllocationIds } } } }]
          : []),
      ],
    },
    select: { id: true, emergencyId: true },
  })

export const deleteRescuePlansByIds = (ids: string[], client: DatabaseClient = prisma) =>
  client.rescuePlan.deleteMany({ where: { id: { in: ids } } })

export const deleteBookingRecord = (id: string, client: DatabaseClient = prisma) =>
  client.booking.delete({ where: { id }, select: { id: true } })

export const countBookingsByShipment = (shipmentId: string, client: DatabaseClient = prisma) =>
  client.booking.count({ where: { shipmentId } })

export const deleteShipmentRecord = (id: string, client: DatabaseClient = prisma) =>
  client.shipment.delete({ where: { id }, select: { id: true } })
