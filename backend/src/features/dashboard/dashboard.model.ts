import { prisma } from '../../bootstrap/database.js'
import { ACTIVE_BOOKING_STATUSES, ACTIVE_RESCUE_ALLOCATION_STATUSES } from '../../shared/capacity.js'

export const getDashboardCounts = async () => {
  const [totalTrucks, availableTrucks, activeBookings, activeEmergencies, pendingRescuePlans] = await Promise.all([
    prisma.truck.count(),
    prisma.truck.count({ where: { status: 'AVAILABLE' } }),
    prisma.booking.count({ where: { status: { in: [...ACTIVE_BOOKING_STATUSES] } } }),
    prisma.emergency.count({
      where: {
        status: {
          in: ['DETECTED', 'PLANNING', 'PENDING_APPROVAL', 'APPROVED', 'DISPATCHED'],
        },
      },
    }),
    prisma.rescuePlan.count({ where: { status: 'PENDING_APPROVAL' } }),
  ])

  return { totalTrucks, availableTrucks, activeBookings, activeEmergencies, pendingRescuePlans }
}

export const getDashboardCapacity = async () => {
  const [truckCapacityResult, bookingAllocationResult, rescueAllocationResult] = await Promise.all([
    prisma.truck.aggregate({ _sum: { totalCapacity: true } }),
    prisma.bookingAllocation.aggregate({
      _sum: { palletCount: true },
      where: {
        status: 'ACTIVE',
        booking: { status: { in: [...ACTIVE_BOOKING_STATUSES] } },
      },
    }),
    prisma.rescueAllocation.aggregate({
      _sum: { palletCount: true },
      where: { status: { in: [...ACTIVE_RESCUE_ALLOCATION_STATUSES] } },
    }),
  ])

  return {
    totalPalletCapacity: truckCapacityResult._sum.totalCapacity ?? 0,
    allocatedPallets: (bookingAllocationResult._sum.palletCount ?? 0) + (rescueAllocationResult._sum.palletCount ?? 0),
  }
}
