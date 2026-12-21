import type { Prisma } from '@prisma/client'

export const lockTruckRows = async (tx: Prisma.TransactionClient, truckIds: string[]): Promise<void> => {
  const sortedUniqueIds = [...new Set(truckIds)].sort()
  for (const id of sortedUniqueIds) {
    await tx.$queryRaw`SELECT "id" FROM "Truck" WHERE "id" = ${id}::uuid FOR UPDATE`
  }
}

export const lockEmergencyRows = async (tx: Prisma.TransactionClient, emergencyIds: string[]): Promise<void> => {
  const sortedUniqueIds = [...new Set(emergencyIds)].sort()
  for (const id of sortedUniqueIds) {
    await tx.$queryRaw`SELECT "id" FROM "Emergency" WHERE "id" = ${id}::uuid FOR UPDATE`
  }
}

export const lockBookingRows = async (tx: Prisma.TransactionClient, bookingIds: string[]): Promise<void> => {
  const sortedUniqueIds = [...new Set(bookingIds)].sort()
  for (const id of sortedUniqueIds) {
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id" = ${id}::uuid FOR UPDATE`
  }
}
