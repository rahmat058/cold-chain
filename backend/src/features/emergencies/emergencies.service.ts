import type { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import { appError } from '../../shared/error.js'
import { lockTruckRows } from '../../shared/locks.js'
import { toNumber, toRequiredNumber } from '../../shared/numbers.js'
import { compareStableStrings } from '../../shared/routing.js'
import { recordAudit } from '../audit/audit.service.js'
import * as model from './emergencies.model.js'
import type { AffectedAllocationRecord, EmergencyDetailRecord, EmergencyRecord } from './emergencies.model.js'
import type {
  AffectedShipmentDto,
  CreateEmergencyInput,
  EmergencyDetailDto,
  EmergencyDto,
  EmergencyListFilters,
  EmergencyListResult,
  EmergencyType,
  RescuePlanSummaryDto,
  UpdateEmergencyInput,
} from './emergencies.types.js'

export const EMERGENCY_TRUCK_STATUS_POLICY: Record<EmergencyType, 'OUT_OF_SERVICE' | 'MAINTENANCE'> = {
  COOLING_FAILURE: 'OUT_OF_SERVICE',
  TEMPERATURE_BREACH: 'MAINTENANCE',
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const buildAffectedShipments = (allocations: AffectedAllocationRecord[]): AffectedShipmentDto[] => {
  const grouped = new Map<string, AffectedShipmentDto>()
  for (const allocation of allocations) {
    const shipment = allocation.booking.shipment
    const existing = grouped.get(shipment.id)
    const pallets = allocation.palletCount
    if (existing) {
      existing.affectedPallets += pallets
      continue
    }
    grouped.set(shipment.id, {
      shipmentId: shipment.id,
      shipmentReference: shipment.reference,
      affectedPallets: pallets,
      requiredMinTemp: toRequiredNumber(shipment.requiredMinTemp),
      requiredMaxTemp: toRequiredNumber(shipment.requiredMaxTemp),
    })
  }
  return [...grouped.values()].sort((a, b) => compareStableStrings(a.shipmentReference, b.shipmentReference))
}

const parseAffectedFromExplanation = (explanation: Prisma.JsonValue): AffectedShipmentDto[] | null => {
  if (!isRecord(explanation) || !Array.isArray(explanation.affectedShipments)) return null
  const entries: AffectedShipmentDto[] = []
  for (const entry of explanation.affectedShipments) {
    if (
      !isRecord(entry) ||
      typeof entry.shipmentId !== 'string' ||
      typeof entry.shipmentReference !== 'string' ||
      typeof entry.affectedPallets !== 'number' ||
      typeof entry.requiredMinTemp !== 'number' ||
      typeof entry.requiredMaxTemp !== 'number'
    ) {
      return null
    }
    entries.push({
      shipmentId: entry.shipmentId,
      shipmentReference: entry.shipmentReference,
      affectedPallets: entry.affectedPallets,
      requiredMinTemp: entry.requiredMinTemp,
      requiredMaxTemp: entry.requiredMaxTemp,
    })
  }
  return entries
}

const mapEmergency = (record: EmergencyRecord, affectedShipments: AffectedShipmentDto[]): EmergencyDto => ({
  id: record.id,
  truckId: record.truckId,
  truckNumber: record.truck.truckNumber,
  type: record.type,
  severity: record.severity,
  status: record.status,
  description: record.description,
  observedTemp: toNumber(record.observedTemp),
  createdAt: record.createdAt.toISOString(),
  updatedAt: record.updatedAt.toISOString(),
  affectedShipments,
})

const parsePlanSummary = (plan: EmergencyDetailRecord['rescuePlans'][number]): RescuePlanSummaryDto => ({
  rescuePlanId: plan.id,
  status: plan.status,
  version: plan.version,
  plannerVersion: plan.plannerVersion,
  complete: isRecord(plan.explanation) && plan.explanation.complete === true,
  createdAt: plan.createdAt.toISOString(),
})

const fallbackAffectedFromRescueAllocations = (
  allocations: Array<{
    shipmentId: string
    palletCount: number
    shipment: {
      reference: string
      requiredMinTemp: Prisma.Decimal
      requiredMaxTemp: Prisma.Decimal
    }
  }>,
): AffectedShipmentDto[] => {
  const grouped = new Map<string, AffectedShipmentDto>()
  for (const allocation of allocations) {
    if (allocation.palletCount <= 0) continue
    const existing = grouped.get(allocation.shipmentId)
    if (existing) {
      existing.affectedPallets += allocation.palletCount
      continue
    }
    grouped.set(allocation.shipmentId, {
      shipmentId: allocation.shipmentId,
      shipmentReference: allocation.shipment.reference,
      affectedPallets: allocation.palletCount,
      requiredMinTemp: toRequiredNumber(allocation.shipment.requiredMinTemp),
      requiredMaxTemp: toRequiredNumber(allocation.shipment.requiredMaxTemp),
    })
  }
  return [...grouped.values()].sort((a, b) => compareStableStrings(a.shipmentReference, b.shipmentReference))
}

const resolveAffectedShipments = async (
  emergencyId: string,
  truckId: string,
  latestPlanExplanation?: Prisma.JsonValue,
): Promise<AffectedShipmentDto[]> => {
  if (latestPlanExplanation !== undefined) {
    const parsed = parseAffectedFromExplanation(latestPlanExplanation)
    if (parsed !== null) return parsed
  }
  const activeAllocations = await model.findActiveAllocationsForTruck(truckId)
  if (activeAllocations.length > 0) return buildAffectedShipments(activeAllocations)
  const rescueAllocations = await model.findRescueAllocationsForEmergency(emergencyId)
  return fallbackAffectedFromRescueAllocations(rescueAllocations)
}

export const createEmergency = async (input: CreateEmergencyInput): Promise<EmergencyDto> => {
  return prisma.$transaction(
    async (tx) => {
      await lockTruckRows(tx, [input.truckId])
      const truck = await model.findTruckForEmergency(input.truckId, tx)
      if (!truck) {
        throw appError('NOT_FOUND', 'Truck not found.')
      }

      const targetStatus = EMERGENCY_TRUCK_STATUS_POLICY[input.type]
      if (truck.status !== targetStatus) {
        await model.updateTruckStatus(truck.id, targetStatus, tx)
      }

      const emergency = await model.createEmergencyRecord(input, 'DETECTED', tx)
      const affectedAllocations = await model.findActiveAllocationsForTruck(truck.id, tx)
      const affectedShipments = buildAffectedShipments(affectedAllocations)

      await recordAudit(
        {
          actor: 'system',
          action: 'EMERGENCY_CREATED',
          entityType: 'EMERGENCY',
          entityId: emergency.id,
          metadata: {
            truckId: truck.id,
            truckNumber: truck.truckNumber,
            type: input.type,
            severity: input.severity,
            affectedShipmentCount: affectedShipments.length,
            affectedPallets: affectedShipments.reduce((sum, shipment) => sum + shipment.affectedPallets, 0),
          },
        },
        tx,
      )
      if (truck.status !== targetStatus) {
        await recordAudit(
          {
            actor: 'system',
            action: 'TRUCK_STATUS_CHANGED',
            entityType: 'TRUCK',
            entityId: truck.id,
            metadata: { from: truck.status, to: targetStatus, emergencyId: emergency.id, reason: input.type },
          },
          tx,
        )
      }

      return mapEmergency(emergency, affectedShipments)
    },
    { timeout: 15000, maxWait: 5000 },
  )
}

export const listEmergencies = async (filters: EmergencyListFilters): Promise<EmergencyListResult> => {
  const [records, total] = await Promise.all([
    model.listEmergencyRecords(filters),
    model.countEmergencyRecords(filters),
  ])
  const data = await Promise.all(
    records.map(async (record) => {
      const affectedShipments = await resolveAffectedShipments(
        record.id,
        record.truckId,
        record.rescuePlans[0]?.explanation,
      )
      return mapEmergency(record, affectedShipments)
    }),
  )
  return {
    data,
    meta: { page: filters.page, limit: filters.limit, total },
  }
}

export const getEmergency = async (emergencyId: string): Promise<EmergencyDetailDto> => {
  const emergency = await model.findEmergencyById(emergencyId)
  if (!emergency) {
    throw appError('NOT_FOUND', 'Emergency not found.')
  }

  const latestPlan = emergency.rescuePlans[0]
  const affectedShipments = await resolveAffectedShipments(emergency.id, emergency.truckId, latestPlan?.explanation)

  const base = mapEmergency(emergency, affectedShipments)
  return {
    ...base,
    rescuePlans: emergency.rescuePlans.map(parsePlanSummary),
  }
}

export const updateEmergency = async (
  emergencyId: string,
  input: UpdateEmergencyInput,
): Promise<EmergencyDetailDto> => {
  await prisma.$transaction(
    async (tx) => {
      const locked = await model.lockEmergencyRow(tx, emergencyId)
      if (!locked) {
        throw appError('NOT_FOUND', 'Emergency not found.')
      }
      const existing = await model.findEmergencyById(emergencyId, tx)
      if (!existing) {
        throw appError('NOT_FOUND', 'Emergency not found.')
      }

      const data: Prisma.EmergencyUpdateInput = {}
      const from: Record<string, unknown> = {}
      const to: Record<string, unknown> = {}

      if (input.severity !== undefined && input.severity !== existing.severity) {
        data.severity = input.severity
        from.severity = existing.severity
        to.severity = input.severity
      }
      if (input.description !== undefined && input.description !== existing.description) {
        data.description = input.description
        from.description = existing.description
        to.description = input.description
      }
      if (input.observedTemp !== undefined) {
        const currentTemp = toNumber(existing.observedTemp)
        if (currentTemp !== input.observedTemp) {
          data.observedTemp = input.observedTemp
          from.observedTemp = currentTemp
          to.observedTemp = input.observedTemp
        }
      }

      if (Object.keys(to).length === 0) {
        return
      }

      await model.updateEmergencyRecord(emergencyId, data, tx)
      await recordAudit(
        {
          actor: 'system',
          action: 'EMERGENCY_UPDATED',
          entityType: 'EMERGENCY',
          entityId: emergencyId,
          metadata: { changedFields: Object.keys(to), from, to },
        },
        tx,
      )
    },
    { timeout: 15000, maxWait: 5000 },
  )

  return getEmergency(emergencyId)
}
