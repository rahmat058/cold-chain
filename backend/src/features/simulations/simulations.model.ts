import { prisma } from '../../bootstrap/database.js'
import type { DatabaseClient } from '../../shared/capacity.js'

export const findOverlappingTruckZone = (minTemp: number, maxTemp: number, client: DatabaseClient = prisma) =>
  client.truckTemperatureZone.findFirst({
    where: {
      minTemp: { lte: maxTemp },
      maxTemp: { gte: minTemp },
    },
    select: { id: true },
  })

export const sumAllocatedPalletsForTruck = async (
  truckId: string,
  client: DatabaseClient = prisma,
): Promise<number> => {
  const [bookingResult, rescueResult] = await Promise.all([
    client.bookingAllocation.aggregate({
      _sum: { palletCount: true },
      where: {
        truckId,
        status: 'ACTIVE',
        booking: { status: { in: ['CONFIRMED', 'DISRUPTED'] } },
      },
    }),
    client.rescueAllocation.aggregate({
      _sum: { palletCount: true },
      where: {
        truckId,
        status: { in: ['RESERVED', 'DISPATCHED'] },
      },
    }),
  ])
  return (bookingResult._sum.palletCount ?? 0) + (rescueResult._sum.palletCount ?? 0)
}
