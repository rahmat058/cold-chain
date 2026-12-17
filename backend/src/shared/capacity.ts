import type { Prisma, PrismaClient } from '@prisma/client'

export type DatabaseClient = PrismaClient | Prisma.TransactionClient

export const ACTIVE_BOOKING_STATUSES = ['CONFIRMED', 'DISRUPTED'] as const
export const ACTIVE_RESCUE_ALLOCATION_STATUSES = ['RESERVED', 'DISPATCHED'] as const

export const getTruckAllocatedPallets = async (client: DatabaseClient, truckId: string): Promise<number> => {
  const [bookingResult, rescueResult] = await Promise.all([
    client.bookingAllocation.aggregate({
      _sum: { palletCount: true },
      where: {
        truckId,
        status: 'ACTIVE',
        booking: { status: { in: [...ACTIVE_BOOKING_STATUSES] } },
      },
    }),
    client.rescueAllocation.aggregate({
      _sum: { palletCount: true },
      where: {
        truckId,
        status: { in: [...ACTIVE_RESCUE_ALLOCATION_STATUSES] },
      },
    }),
  ])

  return (bookingResult._sum.palletCount ?? 0) + (rescueResult._sum.palletCount ?? 0)
}

export const computeAvailablePallets = (totalCapacity: number, allocatedPallets: number): number =>
  Math.max(0, totalCapacity - allocatedPallets)
