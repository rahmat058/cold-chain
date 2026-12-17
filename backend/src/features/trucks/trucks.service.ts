import { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import { recordAudit } from '../audit/audit.service.js'
import { getTruckAllocatedPallets } from '../../shared/capacity.js'
import { lockTruckRows } from '../../shared/locks.js'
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
    const truck = await prisma.$transaction(async (tx) => {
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
    })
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
    const truck = await prisma.$transaction(async (tx) => {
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
    })
    return mapTruck(truck)
  } catch (error: unknown) {
    if (isUniqueViolation(error)) {
      throw appError('TRUCK_NOT_ELIGIBLE', 'Truck number already exists.')
    }
    throw error
  }
}
