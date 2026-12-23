import type { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import { AppError, appError } from '../../shared/error.js'
import { hashRequest } from '../../shared/idempotency.js'
import { claimIdempotencyRecord, completeIdempotencyRecord } from '../../shared/idempotencyStore.js'
import { lockTruckRows } from '../../shared/locks.js'
import { toNumber, toRequiredNumber } from '../../shared/numbers.js'
import { compareStableStrings } from '../../shared/routing.js'
import { withTransactionRetry } from '../../shared/retry.js'
import { recordAudit } from '../audit/audit.service.js'
import * as emergenciesModel from '../emergencies/emergencies.model.js'
import type { AffectedAllocationRecord, EmergencyRecord } from '../emergencies/emergencies.model.js'
import * as emergenciesService from '../emergencies/emergencies.service.js'
import type {
  AffectedShipmentDto,
  EmergencyDto,
  EmergencyStatus,
  EmergencyType,
  Severity,
} from '../emergencies/emergencies.types.js'
import type { TruckStatus } from '../trucks/trucks.types.js'
import * as model from './telemetry.model.js'
import { evaluateTelemetryBreach, higherSeverity, normalizeTelemetryTemperature } from './telemetry.rules.js'
import type {
  TelemetryIngestDto,
  TelemetryInput,
  TelemetrySeverity,
  TelemetryShipmentRange,
} from './telemetry.types.js'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const SEVERITIES: readonly Severity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const EMERGENCY_TYPES: readonly EmergencyType[] = ['COOLING_FAILURE', 'TEMPERATURE_BREACH', 'BREAKDOWN', 'DELAY']
const EMERGENCY_STATUSES: readonly EmergencyStatus[] = [
  'DETECTED',
  'PLANNING',
  'PENDING_APPROVAL',
  'APPROVED',
  'DISPATCHED',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
  'FAILED',
]
const TRUCK_STATUSES: readonly TruckStatus[] = ['AVAILABLE', 'IN_TRANSIT', 'OUT_OF_SERVICE', 'MAINTENANCE']

const parseStoredDisruption = (value: unknown): EmergencyDto | null => {
  if (value === null) return null
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.truckId !== 'string' ||
    typeof value.truckNumber !== 'string' ||
    typeof value.type !== 'string' ||
    !EMERGENCY_TYPES.includes(value.type as EmergencyType) ||
    typeof value.severity !== 'string' ||
    !SEVERITIES.includes(value.severity as Severity) ||
    typeof value.status !== 'string' ||
    !EMERGENCY_STATUSES.includes(value.status as EmergencyStatus) ||
    typeof value.description !== 'string' ||
    (value.observedTemp !== null && (typeof value.observedTemp !== 'number' || !Number.isFinite(value.observedTemp))) ||
    typeof value.createdAt !== 'string' ||
    typeof value.updatedAt !== 'string' ||
    !Array.isArray(value.affectedShipments)
  ) {
    throw appError('INTERNAL_ERROR', 'Stored idempotency response is invalid.')
  }
  return {
    id: value.id,
    truckId: value.truckId,
    truckNumber: value.truckNumber,
    type: value.type as EmergencyType,
    severity: value.severity as Severity,
    status: value.status as EmergencyStatus,
    description: value.description,
    observedTemp: value.observedTemp as number | null,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    affectedShipments: emergenciesService.parseAffectedShipments(value.affectedShipments as Prisma.JsonValue),
  }
}

const parseStoredTelemetryResponse = (value: Prisma.JsonValue): TelemetryIngestDto => {
  if (
    !isRecord(value) ||
    typeof value.telemetryId !== 'string' ||
    typeof value.truckId !== 'string' ||
    typeof value.observedTemp !== 'number' ||
    !Number.isFinite(value.observedTemp) ||
    typeof value.recordedAt !== 'string' ||
    typeof value.breach !== 'boolean' ||
    (value.severity !== null &&
      (typeof value.severity !== 'string' || !SEVERITIES.includes(value.severity as Severity))) ||
    typeof value.truckStatus !== 'string' ||
    !TRUCK_STATUSES.includes(value.truckStatus as TruckStatus) ||
    !Array.isArray(value.affectedShipments)
  ) {
    throw appError('INTERNAL_ERROR', 'Stored idempotency response is invalid.')
  }
  return {
    telemetryId: value.telemetryId,
    truckId: value.truckId,
    observedTemp: value.observedTemp,
    recordedAt: value.recordedAt,
    breach: value.breach,
    severity: value.severity as TelemetrySeverity | null,
    truckStatus: value.truckStatus as TruckStatus,
    disruption: parseStoredDisruption(value.disruption),
    affectedShipments: emergenciesService.parseAffectedShipments(value.affectedShipments as Prisma.JsonValue),
  }
}

const deriveShipmentRanges = (allocations: AffectedAllocationRecord[]): TelemetryShipmentRange[] => {
  const ranges = new Map<string, TelemetryShipmentRange>()
  for (const allocation of allocations) {
    const shipment = allocation.booking.shipment
    if (!ranges.has(shipment.id)) {
      ranges.set(shipment.id, {
        shipmentId: shipment.id,
        requiredMinTemp: toRequiredNumber(shipment.requiredMinTemp),
        requiredMaxTemp: toRequiredNumber(shipment.requiredMaxTemp),
      })
    }
  }
  return [...ranges.values()].sort((a, b) => compareStableStrings(a.shipmentId, b.shipmentId))
}

export const ingestTelemetry = async (
  truckId: string,
  input: TelemetryInput,
  idempotencyKey: string,
): Promise<TelemetryIngestDto> => {
  const normalizedInput = { ...input, observedTemp: normalizeTelemetryTemperature(input.observedTemp) }
  const requestHash = hashRequest({ truckId, input: normalizedInput })
  try {
    return await withTransactionRetry(() =>
      prisma.$transaction(
        async (tx) => {
          const idempotencyRecord = await claimIdempotencyRecord(tx, 'TELEMETRY', idempotencyKey, requestHash)
          if (!idempotencyRecord) {
            throw appError('INTERNAL_ERROR', 'Unable to claim idempotency record.')
          }
          if (idempotencyRecord.requestHash !== requestHash) {
            throw appError('IDEMPOTENCY_KEY_REUSED', 'This Idempotency-Key was already used with a different payload.')
          }
          if (idempotencyRecord.status === 'COMPLETED' && idempotencyRecord.response !== null) {
            return parseStoredTelemetryResponse(idempotencyRecord.response)
          }
          if (idempotencyRecord.status !== 'PROCESSING') {
            throw appError(
              'CAPACITY_CHANGED_RETRY',
              'The previous telemetry request did not complete. Retry the request.',
            )
          }

          await lockTruckRows(tx, [truckId])
          const truck = await model.findTruckForTelemetry(truckId, tx)
          if (!truck) {
            throw appError('NOT_FOUND', 'Truck not found.')
          }

          const activeAllocations = await emergenciesModel.findActiveAllocationsForTruck(truckId, tx)
          const evaluation = evaluateTelemetryBreach({
            observedTemp: normalizedInput.observedTemp,
            zones: truck.temperatureZones.map((zone) => ({
              minTemp: toRequiredNumber(zone.minTemp),
              maxTemp: toRequiredNumber(zone.maxTemp),
            })),
            shipments: deriveShipmentRanges(activeAllocations),
          })

          const recordedAt = normalizedInput.recordedAt ? new Date(normalizedInput.recordedAt) : new Date()
          const source = normalizedInput.source ?? 'manual'
          let emergencyRecord: EmergencyRecord | null = null
          let disruption: EmergencyDto | null = null
          let affectedShipments: AffectedShipmentDto[] = []
          let truckStatus: TruckStatus = truck.status
          let responseSeverity: TelemetrySeverity | null = null

          if (evaluation.breach) {
            const readingSeverity = evaluation.severity ?? 'LOW'
            const existingEmergency = await emergenciesModel.findOpenTemperatureBreachEmergency(truckId, tx)
            if (existingEmergency) {
              const existingSeverity = existingEmergency.severity as TelemetrySeverity
              const effectiveSeverity = higherSeverity(existingSeverity, readingSeverity)
              responseSeverity = effectiveSeverity
              const storedObservedTemp = toNumber(existingEmergency.observedTemp)
              emergencyRecord =
                effectiveSeverity !== existingSeverity || storedObservedTemp !== normalizedInput.observedTemp
                  ? await emergenciesModel.updateEmergencyRecord(
                      existingEmergency.id,
                      { severity: effectiveSeverity, observedTemp: normalizedInput.observedTemp },
                      tx,
                    )
                  : existingEmergency
              affectedShipments = emergenciesService.parseAffectedShipments(existingEmergency.affectedShipments)
              if (truck.status !== 'MAINTENANCE' && truck.status !== 'OUT_OF_SERVICE') {
                await emergenciesModel.updateTruckStatus(truckId, 'MAINTENANCE', tx)
                await recordAudit(
                  {
                    actor: 'system',
                    action: 'TRUCK_STATUS_CHANGED',
                    entityType: 'TRUCK',
                    entityId: truckId,
                    metadata: {
                      from: truck.status,
                      to: 'MAINTENANCE',
                      emergencyId: existingEmergency.id,
                      reason: 'TEMPERATURE_BREACH',
                    },
                  },
                  tx,
                )
              }
              truckStatus = truck.status === 'OUT_OF_SERVICE' ? 'OUT_OF_SERVICE' : 'MAINTENANCE'
              disruption = emergenciesService.mapEmergencyRecord(emergencyRecord, affectedShipments)
            } else {
              const creation = await emergenciesService.createEmergencyInTransaction(tx, {
                truckId,
                type: 'TEMPERATURE_BREACH',
                severity: readingSeverity,
                description: `Telemetry reading ${normalizedInput.observedTemp}°C breached the required temperature range.`,
                observedTemp: normalizedInput.observedTemp,
              })
              emergencyRecord = creation.emergency
              affectedShipments = creation.affectedShipments
              responseSeverity = readingSeverity
              disruption = emergenciesService.mapEmergencyRecord(creation.emergency, creation.affectedShipments)
              truckStatus = creation.truckStatus as TruckStatus
            }
          }

          const reading = await model.createTelemetryReadingRecord(
            {
              truckId,
              observedTemp: normalizedInput.observedTemp,
              recordedAt,
              source,
              breach: evaluation.breach,
              emergencyId: emergencyRecord?.id ?? null,
            },
            tx,
          )

          const response: TelemetryIngestDto = {
            telemetryId: reading.id,
            truckId,
            observedTemp: toNumber(reading.observedTemp) ?? normalizedInput.observedTemp,
            recordedAt: reading.recordedAt.toISOString(),
            breach: evaluation.breach,
            severity: evaluation.breach ? responseSeverity : null,
            truckStatus,
            disruption,
            affectedShipments: evaluation.breach ? affectedShipments : [],
          }

          await recordAudit(
            {
              actor: 'system',
              action: 'TRUCK_TELEMETRY_RECORDED',
              entityType: 'TELEMETRY_READING',
              entityId: reading.id,
              metadata: {
                telemetryId: reading.id,
                truckId,
                truckNumber: truck.truckNumber,
                observedTemp: response.observedTemp,
                recordedAt: response.recordedAt,
                source,
                breach: evaluation.breach,
                severity: response.severity,
                emergencyId: emergencyRecord?.id ?? null,
                affectedShipmentCount: response.affectedShipments.length,
                affectedPallets: response.affectedShipments.reduce((sum, entry) => sum + entry.affectedPallets, 0),
                truckStatus,
              },
            },
            tx,
          )

          await completeIdempotencyRecord(tx, idempotencyRecord.id, response as unknown as Prisma.InputJsonValue, 201)
          return response
        },
        { timeout: 15000, maxWait: 5000 },
      ),
    )
  } catch (error: unknown) {
    if (error instanceof AppError && error.code === 'IDEMPOTENCY_KEY_REUSED') {
      await recordAudit({
        actor: 'system',
        action: 'IDEMPOTENCY_CONFLICT',
        entityType: 'IDEMPOTENCY_RECORD',
        entityId: idempotencyKey,
        metadata: { reason: 'IDEMPOTENCY_KEY_REUSED', scope: 'TELEMETRY' },
      })
    }
    throw error
  }
}
