import { randomUUID } from 'node:crypto'
import type { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import { logger } from '../../bootstrap/logger.js'
import { AppError } from '../../shared/error.js'
import { recordAudit } from '../audit/audit.service.js'
import { executeBookingCreation } from '../bookings/bookings.service.js'
import type { CreateBookingInput } from '../bookings/bookings.types.js'
import { deleteTruck } from '../trucks/trucks.service.js'
import * as model from './simulations.model.js'
import type {
  FlashSurgeInput,
  FlashSurgeResult,
  RetryStormInput,
  RetryStormResult,
  SimulationScenario,
} from './simulations.types.js'

const CONFLICT_CODES = new Set([
  'INSUFFICIENT_CAPACITY',
  'CAPACITY_CHANGED_RETRY',
  'IDEMPOTENCY_KEY_REUSED',
  'SHIPMENT_ALREADY_BOOKED',
  'BOOKING_NOT_EDITABLE',
])

interface SimulationTruck {
  id: string
  minTemp: number
  maxTemp: number
  capacity: number
}

interface AttemptOutcome {
  ok: boolean
  created: boolean
  bookingId: string | null
  conflict: boolean
}

const synthScenarioPrefix = (scenario: SimulationScenario): string => (scenario === 'flash-surge' ? 'FS' : 'RS')

const drawUniqueTemperatureRange = async (
  tx: Prisma.TransactionClient,
): Promise<{ minTemp: number; maxTemp: number }> => {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const minHundredths = 10000 + Math.floor(Math.random() * 80000)
    const minTemp = minHundredths / 100
    const maxTemp = Math.round((minTemp + 0.1) * 100) / 100
    const overlapping = await model.findOverlappingTruckZone(minTemp, maxTemp, tx)
    if (!overlapping) return { minTemp, maxTemp }
  }
  throw new Error('Unable to reserve a unique synthetic temperature range.')
}

const createSyntheticTruck = async (
  simulationId: string,
  scenario: SimulationScenario,
  capacity: number,
): Promise<SimulationTruck> => {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1::int AS locked FROM (SELECT pg_advisory_xact_lock(hashtext('coldchain:simulation:setup'))) AS simulation_lock`
    const range = await drawUniqueTemperatureRange(tx)
    const truckNumber = `SIM-${synthScenarioPrefix(scenario)}-${simulationId}`
    const created = await tx.truck.create({
      data: {
        truckNumber,
        totalCapacity: capacity,
        status: 'AVAILABLE',
        origin: 'Dhaka',
        destination: 'Chattogram',
        temperatureZones: { create: [{ minTemp: range.minTemp, maxTemp: range.maxTemp }] },
      },
      include: { temperatureZones: true },
    })
    await recordAudit(
      {
        actor: 'system',
        action: 'TRUCK_CREATED',
        entityType: 'TRUCK',
        entityId: created.id,
        metadata: { truckNumber, status: 'AVAILABLE', totalCapacity: capacity },
      },
      tx,
    )
    return { id: created.id, minTemp: range.minTemp, maxTemp: range.maxTemp, capacity }
  })
}

const cleanupSyntheticTruck = async (truckId: string): Promise<void> => {
  try {
    await deleteTruck(truckId)
  } catch (error: unknown) {
    logger.warn(
      `Simulation cleanup failed for synthetic truck ${truckId}: ${error instanceof Error ? error.message : String(error)}`,
    )
  }
}

const buildSimulationBookingInput = (
  simulationId: string,
  scenario: SimulationScenario,
  index: number,
  truck: SimulationTruck,
  palletCount: number,
): CreateBookingInput => ({
  shipment: {
    reference: `SIM-${synthScenarioPrefix(scenario)}-${simulationId}-${index}`,
    palletCount,
    requiredMinTemp: truck.minTemp,
    requiredMaxTemp: truck.maxTemp,
    origin: 'Dhaka',
    destination: 'Chattogram',
    urgency: 'MEDIUM',
  },
})

const attemptBooking = async (input: CreateBookingInput, idempotencyKey: string): Promise<AttemptOutcome> => {
  try {
    const result = await executeBookingCreation(input, idempotencyKey, { skipConfirmationEmail: true })
    return { ok: true, created: result.created, bookingId: result.response.bookingId, conflict: false }
  } catch (error: unknown) {
    if (error instanceof AppError) {
      return { ok: false, created: false, bookingId: null, conflict: CONFLICT_CODES.has(error.code) }
    }
    logger.warn(`Simulation booking attempt failed: ${error instanceof Error ? error.message : String(error)}`)
    return { ok: false, created: false, bookingId: null, conflict: false }
  }
}

export const runFlashSurge = async (input: FlashSurgeInput): Promise<FlashSurgeResult> => {
  const simulationId = randomUUID()
  const startedAt = Date.now()
  const demand = input.attempts * input.palletCount
  const capacity =
    input.capacity ??
    Math.max(1, Math.min(100, input.palletCount * Math.max(1, Math.floor(input.attempts / 2)), demand - 1))
  const truck = await createSyntheticTruck(simulationId, 'flash-surge', capacity)

  const result = await (async (): Promise<FlashSurgeResult> => {
    try {
      const outcomes = await Promise.all(
        Array.from({ length: input.attempts }, (_, index) =>
          attemptBooking(
            buildSimulationBookingInput(simulationId, 'flash-surge', index, truck, input.palletCount),
            `sim-${simulationId}-flash-${index}`,
          ),
        ),
      )
      const succeeded = outcomes.filter((outcome) => outcome.ok).length
      const conflicted = outcomes.filter((outcome) => !outcome.ok && outcome.conflict).length
      const failed = outcomes.filter((outcome) => !outcome.ok && !outcome.conflict).length
      const allocatedPallets = await model.sumAllocatedPalletsForTruck(truck.id)
      return {
        simulationId,
        scenario: 'flash-surge',
        attempts: input.attempts,
        succeeded,
        conflicted,
        failed,
        capacity,
        palletCount: input.palletCount,
        allocatedPallets,
        oversold: allocatedPallets > capacity,
        durationMs: Math.max(0, Date.now() - startedAt),
      }
    } finally {
      await cleanupSyntheticTruck(truck.id)
    }
  })()

  await recordAudit({
    actor: 'system',
    action: 'SIMULATION_FLASH_SURGE_COMPLETED',
    entityType: 'SIMULATION',
    entityId: simulationId,
    metadata: {
      simulationId,
      scenario: 'flash-surge',
      attempts: result.attempts,
      succeeded: result.succeeded,
      conflicted: result.conflicted,
      failed: result.failed,
      capacity: result.capacity,
      palletCount: result.palletCount,
      allocatedPallets: result.allocatedPallets,
      oversold: result.oversold,
      durationMs: result.durationMs,
    },
  })

  return result
}

export const runRetryStorm = async (input: RetryStormInput): Promise<RetryStormResult> => {
  const simulationId = randomUUID()
  const startedAt = Date.now()
  const capacity = Math.min(100, Math.max(input.palletCount, input.palletCount * 4))
  const truck = await createSyntheticTruck(simulationId, 'retry-storm', capacity)
  const key = `sim-${simulationId}-retry-storm`
  const payload = buildSimulationBookingInput(simulationId, 'retry-storm', 0, truck, input.palletCount)

  const result = await (async (): Promise<RetryStormResult> => {
    try {
      const outcomes = await Promise.all(Array.from({ length: input.attempts }, () => attemptBooking(payload, key)))
      const created = outcomes.filter((outcome) => outcome.ok && outcome.created).length
      const replayed = outcomes.filter((outcome) => outcome.ok && !outcome.created).length
      const conflicted = outcomes.filter((outcome) => !outcome.ok && outcome.conflict).length
      const failed = outcomes.filter((outcome) => !outcome.ok && !outcome.conflict).length
      const distinctBookingIds = new Set(outcomes.flatMap((outcome) => (outcome.bookingId ? [outcome.bookingId] : [])))
        .size
      const allocatedPallets = await model.sumAllocatedPalletsForTruck(truck.id)
      return {
        simulationId,
        scenario: 'retry-storm',
        attempts: input.attempts,
        created,
        replayed,
        conflicted,
        failed,
        distinctBookingIds,
        allocatedPallets,
        idempotencyHeld:
          created === 1 &&
          replayed === input.attempts - 1 &&
          distinctBookingIds === 1 &&
          allocatedPallets === input.palletCount,
        durationMs: Math.max(0, Date.now() - startedAt),
      }
    } finally {
      await cleanupSyntheticTruck(truck.id)
    }
  })()

  await recordAudit({
    actor: 'system',
    action: 'SIMULATION_RETRY_STORM_COMPLETED',
    entityType: 'SIMULATION',
    entityId: simulationId,
    metadata: {
      simulationId,
      scenario: 'retry-storm',
      attempts: result.attempts,
      created: result.created,
      replayed: result.replayed,
      conflicted: result.conflicted,
      failed: result.failed,
      distinctBookingIds: result.distinctBookingIds,
      allocatedPallets: result.allocatedPallets,
      idempotencyHeld: result.idempotencyHeld,
      durationMs: result.durationMs,
    },
  })

  return result
}
