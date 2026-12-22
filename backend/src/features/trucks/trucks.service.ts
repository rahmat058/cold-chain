import { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import { recordAudit } from '../audit/audit.service.js'
import { getTruckAllocatedPallets } from '../../shared/capacity.js'
import { lockBookingRows, lockEmergencyRows, lockTruckRows } from '../../shared/locks.js'
import { withTransactionRetry } from '../../shared/retry.js'
import { toNumber } from '../../shared/numbers.js'
import { appError } from '../../shared/error.js'
import * as model from './trucks.model.js'
import type { TruckRecord } from './trucks.model.js'
import type {
  CreateTruckInput,
  TruckDto,
  TruckListFilters,
  TruckListResult,
  TruckStatus,
  UpdateTruckInput,
} from './trucks.types.js'

const mapTruck = (truck: TruckRecord): TruckDto => {
  const allocatedBookingPallets = truck.allocations.reduce((sum, allocation) => sum + allocation.palletCount, 0)
  const allocatedRescuePallets = truck.rescueAllocations.reduce((sum, allocation) => sum + allocation.palletCount, 0)
  const allocatedPallets = allocatedBookingPallets + allocatedRescuePallets
  return {
    id: truck.id,
    truckNumber: truck.truckNumber,
    status: truck.status as TruckStatus,
    totalCapacity: truck.totalCapacity,
    allocatedPallets,
    availablePallets: Math.max(0, truck.totalCapacity - allocatedPallets),
    temperatureZones: truck.temperatureZones.map((zone) => ({
      minTemp: toNumber(zone.minTemp) ?? 0,
      maxTemp: toNumber(zone.maxTemp) ?? 0,
    })),
    origin: truck.origin,
    destination: truck.destination,
    latitude: toNumber(truck.latitude),
    longitude: toNumber(truck.longitude),
  }
}

const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'

export const listTrucks = async (filters: TruckListFilters): Promise<TruckListResult> => {
  const [records, total] = await Promise.all([model.listTruckRecords(filters), model.countTruckRecords(filters)])
  return {
    data: records.map(mapTruck),
    meta: { page: filters.page, limit: filters.limit, total },
  }
}

export const getTruck = async (truckId: string): Promise<TruckDto> => {
  const truck = await model.findTruckById(truckId)
  if (!truck) {
    throw appError('NOT_FOUND', 'Truck not found.')
  }
  return mapTruck(truck)
}

export const createTruck = async (input: CreateTruckInput): Promise<TruckDto> => {
  try {
    const truck = await withTransactionRetry(() =>
      prisma.$transaction(async (tx) => {
        const existing = await model.findTruckByNumber(input.truckNumber, tx)
        if (existing) {
          throw appError('TRUCK_NOT_ELIGIBLE', 'Truck number already exists.')
        }
        const created = await model.createTruckRecord(input, tx)
        await recordAudit(
          {
            actor: 'system',
            action: 'TRUCK_CREATED',
            entityType: 'TRUCK',
            entityId: created.id,
            metadata: {
              truckNumber: created.truckNumber,
              status: created.status,
              totalCapacity: created.totalCapacity,
            },
          },
          tx,
        )
        return created
      }),
    )
    return mapTruck(truck)
  } catch (error: unknown) {
    if (isUniqueViolation(error)) {
      throw appError('TRUCK_NOT_ELIGIBLE', 'Truck number already exists.')
    }
    throw error
  }
}

export const updateTruck = async (truckId: string, input: UpdateTruckInput): Promise<TruckDto> => {
  try {
    const truck = await withTransactionRetry(() =>
      prisma.$transaction(async (tx) => {
        await lockTruckRows(tx, [truckId])
        const existing = await model.findTruckById(truckId, tx)
        if (!existing) {
          throw appError('NOT_FOUND', 'Truck not found.')
        }

        if (input.truckNumber && input.truckNumber !== existing.truckNumber) {
          const duplicate = await model.findTruckByNumber(input.truckNumber, tx)
          if (duplicate && duplicate.id !== truckId) {
            throw appError('TRUCK_NOT_ELIGIBLE', 'Truck number already exists.')
          }
        }

        const allocatedPallets = await getTruckAllocatedPallets(tx, truckId)
        if (input.totalCapacity !== undefined && input.totalCapacity < allocatedPallets) {
          throw appError(
            'TRUCK_NOT_ELIGIBLE',
            `Capacity cannot be reduced below allocated pallets (${allocatedPallets}).`,
          )
        }

        const updated = await model.updateTruckRecord(truckId, input, tx)
        const changedFields = Object.keys(input).filter((key) => input[key as keyof UpdateTruckInput] !== undefined)
        await recordAudit(
          {
            actor: 'system',
            action: 'TRUCK_UPDATED',
            entityType: 'TRUCK',
            entityId: truckId,
            metadata: {
              changedFields,
              ...(input.truckNumber !== undefined ? { truckNumber: input.truckNumber } : {}),
              ...(input.status !== undefined ? { status: input.status } : {}),
            },
          },
          tx,
        )
        if (input.status !== undefined && input.status !== existing.status) {
          await recordAudit(
            {
              actor: 'system',
              action: 'TRUCK_STATUS_CHANGED',
              entityType: 'TRUCK',
              entityId: truckId,
              metadata: { from: existing.status, to: input.status },
            },
            tx,
          )
        }
        return updated
      }),
    )
    return mapTruck(truck)
  } catch (error: unknown) {
    if (isUniqueViolation(error)) {
      throw appError('TRUCK_NOT_ELIGIBLE', 'Truck number already exists.')
    }
    throw error
  }
}

export const deleteTruck = async (truckId: string): Promise<{ id: string }> => {
  return withTransactionRetry(() =>
    prisma.$transaction(
      async (tx) => {
        const existing = await model.findTruckById(truckId, tx)
        if (!existing) {
          throw appError('NOT_FOUND', 'Truck not found.')
        }

        const initialAllocations = await model.findTruckAllocationsForDeletion(truckId, tx)
        const initialBookingIds = [...new Set(initialAllocations.map((allocation) => allocation.bookingId))]
        const initialBookings = await model.findBookingsForDeletion(initialBookingIds, tx)
        const initialShipmentIds = [...new Set(initialBookings.map((booking) => booking.shipmentId))]
        const initialEmergencies = await model.findEmergenciesByTruckId(truckId, tx)
        const initialShipmentIdsToDelete = await model.findShipmentsWithoutOtherBookings(
          initialShipmentIds,
          initialBookingIds,
          tx,
        )
        const initialSourceAllocationIds = [
          ...new Set(initialBookings.flatMap((booking) => booking.allocations.map((allocation) => allocation.id))),
        ]
        const initialPlans = await model.findRescuePlansForTruckDeletion(
          {
            truckId,
            emergencyIds: initialEmergencies.map((emergency) => emergency.id),
            shipmentIds: initialShipmentIdsToDelete,
            sourceAllocationIds: initialSourceAllocationIds,
          },
          tx,
        )
        await lockEmergencyRows(tx, [
          ...initialEmergencies.map((emergency) => emergency.id),
          ...initialPlans.map((plan) => plan.emergencyId),
        ])
        await lockBookingRows(tx, initialBookingIds)
        const allTruckIds = await model.listAllTruckIds(tx)
        await lockTruckRows(
          tx,
          allTruckIds.map((truck) => truck.id),
        )

        const truck = await model.findTruckById(truckId, tx)
        if (!truck) {
          throw appError('NOT_FOUND', 'Truck not found.')
        }
        const allocationsOnTruck = await model.findTruckAllocationsForDeletion(truckId, tx)
        const bookingIds = [...new Set(allocationsOnTruck.map((allocation) => allocation.bookingId))]
        const bookings = await model.findBookingsForDeletion(bookingIds, tx)
        const shipmentIds = [...new Set(bookings.map((booking) => booking.shipmentId))]
        const emergencies = await model.findEmergenciesByTruckId(truckId, tx)
        const emergencyIds = emergencies.map((emergency) => emergency.id)
        const shipmentIdsToDelete = await model.findShipmentsWithoutOtherBookings(shipmentIds, bookingIds, tx)
        const sourceAllocationIds = [
          ...new Set(bookings.flatMap((booking) => booking.allocations.map((allocation) => allocation.id))),
        ]
        const plans = await model.findRescuePlansForTruckDeletion(
          {
            truckId,
            emergencyIds,
            shipmentIds: shipmentIdsToDelete,
            sourceAllocationIds,
          },
          tx,
        )
        const planIds = [...new Set(plans.map((plan) => plan.id))]

        const deletedPlans = await model.deleteRescuePlansByIds(planIds, tx)
        const deletedBookings = await model.deleteBookingsByIds(bookingIds, tx)
        const deletedShipments = await model.deleteShipmentsByIds(shipmentIdsToDelete, tx)
        const deletedEmergencies = await model.deleteEmergenciesByIds(emergencyIds, tx)
        await model.deleteTruckRecord(truckId, tx)

        await recordAudit(
          {
            actor: 'system',
            action: 'TRUCK_DELETED',
            entityType: 'TRUCK',
            entityId: truckId,
            metadata: {
              truckId,
              truckNumber: truck.truckNumber,
              deletedTemperatureZones: truck.temperatureZones.length,
              deletedBookings: deletedBookings.count,
              deletedShipments: deletedShipments.count,
              deletedEmergencies: deletedEmergencies.count,
              deletedRescuePlans: deletedPlans.count,
            },
          },
          tx,
        )

        return { id: truckId }
      },
      { timeout: 15000, maxWait: 5000 },
    ),
  )
}
