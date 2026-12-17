import type { Prisma } from '@prisma/client'

export const lockTruckRows = async (tx: Prisma.TransactionClient, truckIds: string[]): Promise<void> => {
  const sortedUniqueIds = [...new Set(truckIds)].sort()
  for (const id of sortedUniqueIds) {
    await tx.$queryRaw`SELECT "id" FROM "Truck" WHERE "id" = ${id}::uuid FOR UPDATE`
  }
}
