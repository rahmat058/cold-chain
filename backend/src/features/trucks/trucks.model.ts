import { prisma } from "../../bootstrap/database.js";
import type {
  CreateTruckInput,
  TruckListFilters,
  UpdateTruckInput,
} from "./trucks.types.js";

export const findTruckById = (id: string) =>
  prisma.truck.findUnique({
    where: { id },
    include: {
      temperatureZones: true,
      allocations: { where: { status: "ACTIVE" } },
    },
  });

export const findTruckByNumber = (truckNumber: string) =>
  prisma.truck.findUnique({ where: { truckNumber } });

export const listTruckRecords = (filters: TruckListFilters) => {
  const where = {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.search
      ? {
          OR: [
            { truckNumber: { contains: filters.search, mode: "insensitive" as const } },
            { origin: { contains: filters.search, mode: "insensitive" as const } },
            { destination: { contains: filters.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  return prisma.truck.findMany({
    where,
    skip: (filters.page - 1) * filters.limit,
    take: filters.limit,
    orderBy: { truckNumber: "asc" },
    include: {
      temperatureZones: true,
      allocations: { where: { status: "ACTIVE" } },
    },
  });
};

export const createTruckRecord = (input: CreateTruckInput) =>
  prisma.truck.create({
    data: {
      truckNumber: input.truckNumber,
      totalCapacity: input.totalCapacity,
      status: input.status ?? "AVAILABLE",
      origin: input.origin,
      destination: input.destination,
      latitude: input.latitude,
      longitude: input.longitude,
      temperatureZones: { create: input.temperatureZones },
    },
    include: { temperatureZones: true },
  });

export const updateTruckRecord = (id: string, input: UpdateTruckInput) => {
  const { temperatureZones, ...patch } = input;
  return prisma.$transaction(async (tx) => {
    if (temperatureZones) {
      await tx.truckTemperatureZone.deleteMany({ where: { truckId: id } });
    }
    return tx.truck.update({
      where: { id },
      data: {
        ...patch,
        ...(temperatureZones ? { temperatureZones: { create: temperatureZones } } : {}),
      },
      include: { temperatureZones: true },
    });
  });
};
