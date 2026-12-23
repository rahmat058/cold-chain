import type { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import type { DatabaseClient } from '../../shared/capacity.js'
import { hubSelect } from '../hubs/hubs.model.js'
import type { BookingListFilters, Urgency } from './bookings.types.js'

const bookingInclude = {
  shipment: {
    include: {
      originHub: { select: hubSelect },
      destinationHub: { select: hubSelect },
    },
  },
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
    originHubId: string | null
    destinationHubId: string | null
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
    originHubId: string | null
    destinationHubId: string | null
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
    originHubId: string | null
    destinationHubId: string | null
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

export const countActiveRescueAllocationsForBooking = (bookingId: string, client: DatabaseClient = prisma) =>
  client.rescueAllocation.count({
    where: {
      status: { in: ['RESERVED', 'DISPATCHED'] },
      sourceAllocation: { is: { bookingId } },
    },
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
