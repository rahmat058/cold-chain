import { prisma } from "../../bootstrap/database.js";

export const getDashboardCounts = async () => {
  const [totalTrucks, availableTrucks, activeBookings, activeEmergencies, pendingRescuePlans] =
    await Promise.all([
      prisma.truck.count(),
      prisma.truck.count({ where: { status: "AVAILABLE" } }),
      prisma.booking.count({ where: { status: { in: ["CONFIRMED", "DISRUPTED"] } } }),
      prisma.emergency.count({
        where: {
          status: {
            in: ["DETECTED", "PLANNING", "PENDING_APPROVAL", "APPROVED", "DISPATCHED"],
          },
        },
      }),
      prisma.rescuePlan.count({ where: { status: "PENDING_APPROVAL" } }),
    ]);

  return { totalTrucks, availableTrucks, activeBookings, activeEmergencies, pendingRescuePlans };
};
