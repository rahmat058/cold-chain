import { prisma } from "../../bootstrap/database.js";
import type { BookingListFilters } from "./bookings.types.js";

export const findIdempotencyRecord = (key: string) =>
  prisma.idempotencyRecord.findUnique({ where: { key } });

export const findActiveBookingForShipment = (shipmentId: string) =>
  prisma.booking.findFirst({
    where: {
      shipmentId,
      status: { in: ["CONFIRMED", "DISRUPTED"] },
    },
  });

export const findBookingById = (id: string) =>
  prisma.booking.findUnique({
    where: { id },
    include: {
      shipment: true,
      allocations: { include: { truck: true } },
    },
  });

export const listBookingRecords = (filters: BookingListFilters, skip: number, take: number) =>
  prisma.booking.findMany({
    where: {
      ...(filters.status ? { status: filters.status as never } : {}),
      ...(filters.shipmentReference
        ? {
            shipment: {
              reference: { contains: filters.shipmentReference, mode: "insensitive" as const },
            },
          }
        : {}),
    },
    skip,
    take,
    orderBy: { createdAt: "desc" },
    include: {
      shipment: true,
      allocations: { include: { truck: true } },
    },
  });
