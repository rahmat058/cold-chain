import { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import { getTruckAllocatedPallets } from '../../shared/capacity.js'
import { AppError, appError } from '../../shared/error.js'
import { lockTruckRows } from '../../shared/locks.js'
import { withTransactionRetry } from '../../shared/retry.js'
import { toNumber, toRequiredNumber } from '../../shared/numbers.js'
import { zonesCoverRange } from '../../shared/temperature.js'
import { recordAudit, recordAuditBestEffort } from '../audit/audit.service.js'
import * as emergenciesModel from '../emergencies/emergencies.model.js'
import * as model from './rescue.model.js'
import type { RescuePlanRecord, SourceAllocationRecord } from './rescue.model.js'
import { sendRescueDispatchEmail, type RescueDispatchMailInput } from './rescue.mail.js'
import { PLANNER_VERSION, buildRescuePlanDraft } from './rescue.planner.js'
import { TRIAGE_ASSISTANT_VERSION, localTriageAssistant } from './rescue.triage.js'
import type {
  AffectedCargoUnit,
  AffectedShipmentSnapshot,
  ApprovePlanDto,
  ApprovePlanInput,
  ApproveRescuePlanInput,
  ApproveRescuePlanV1Dto,
  ExecuteRescuePlanInput,
  ExecuteRescuePlanV1Dto,
  PlanningTruck,
  RejectPlanDto,
  RejectPlanInput,
  RejectRescuePlanInput,
  RejectRescuePlanV1Dto,
  RejectedCandidate,
  RescueCandidate,
  RescueDecisionAllocationDto,
  RescuePlanAllocationDto,
  RescuePlanDetailDto,
  RescuePlanDraft,
  RescuePlanExplanationData,
  RescuePlanGenerationDto,
  RescuePlanGenerationInput,
  RescueAllocationStatus,
  TriageAssistantResult,
  TriageCandidateNote,
  TriageRecommendation,
} from './rescue.types.js'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const parseStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : []

const parseCandidate = (entry: unknown): RescueCandidate | null => {
  if (
    !isRecord(entry) ||
    typeof entry.truckId !== 'string' ||
    typeof entry.truckNumber !== 'string' ||
    typeof entry.eligible !== 'boolean' ||
    typeof entry.proposedPallets !== 'number' ||
    typeof entry.score !== 'number' ||
    !isRecord(entry.scoreBreakdown) ||
    typeof entry.scoreBreakdown.distance !== 'number' ||
    typeof entry.scoreBreakdown.eta !== 'number' ||
    typeof entry.scoreBreakdown.capacityFit !== 'number' ||
    typeof entry.scoreBreakdown.routeCompatibility !== 'number'
  ) {
    return null
  }
  return {
    truckId: entry.truckId,
    truckNumber: entry.truckNumber,
    eligible: entry.eligible,
    proposedPallets: entry.proposedPallets,
    score: entry.score,
    scoreBreakdown: {
      distance: entry.scoreBreakdown.distance,
      eta: entry.scoreBreakdown.eta,
      capacityFit: entry.scoreBreakdown.capacityFit,
      routeCompatibility: entry.scoreBreakdown.routeCompatibility,
    },
    reasons: parseStringArray(entry.reasons),
  }
}

const parseRejectedCandidate = (entry: unknown): RejectedCandidate | null => {
  if (!isRecord(entry) || typeof entry.truckId !== 'string' || typeof entry.truckNumber !== 'string') {
    return null
  }
  return {
    truckId: entry.truckId,
    truckNumber: entry.truckNumber,
    reasons: parseStringArray(entry.reasons),
  }
}

const parseAffectedShipment = (entry: unknown): AffectedShipmentSnapshot | null => {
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
  return {
    shipmentId: entry.shipmentId,
    shipmentReference: entry.shipmentReference,
    affectedPallets: entry.affectedPallets,
    requiredMinTemp: entry.requiredMinTemp,
    requiredMaxTemp: entry.requiredMaxTemp,
  }
}

const TRIAGE_RECOMMENDATIONS: readonly TriageRecommendation[] = [
  'READY_FOR_REVIEW',
  'INCOMPLETE_RESCUE',
  'NO_AFFECTED_CARGO',
]

const parseTriageCandidateNote = (entry: unknown): TriageCandidateNote | null => {
  if (
    !isRecord(entry) ||
    typeof entry.truckId !== 'string' ||
    typeof entry.truckNumber !== 'string' ||
    typeof entry.note !== 'string'
  ) {
    return null
  }
  return { truckId: entry.truckId, truckNumber: entry.truckNumber, note: entry.note }
}

const parseTriageAssistant = (value: unknown): TriageAssistantResult | null => {
  if (
    !isRecord(value) ||
    typeof value.provider !== 'string' ||
    typeof value.version !== 'string' ||
    typeof value.summary !== 'string' ||
    typeof value.recommendation !== 'string' ||
    !TRIAGE_RECOMMENDATIONS.includes(value.recommendation as TriageRecommendation) ||
    !Array.isArray(value.riskFlags) ||
    !Array.isArray(value.candidateNotes)
  ) {
    return null
  }
  const candidateNotes = value.candidateNotes
    .map(parseTriageCandidateNote)
    .filter((entry): entry is TriageCandidateNote => entry !== null)
  return {
    provider: value.provider,
    version: value.version,
    summary: value.summary,
    recommendation: value.recommendation as TriageRecommendation,
    riskFlags: parseStringArray(value.riskFlags),
    candidateNotes,
  }
}

const parseExplanation = (value: Prisma.JsonValue): RescuePlanExplanationData => {
  const fallback: RescuePlanExplanationData = {
    complete: false,
    totalAffectedPallets: 0,
    coveredPallets: 0,
    candidates: [],
    rejectedCandidates: [],
    limitations: [],
    affectedShipments: [],
  }
  if (!isRecord(value)) return fallback
  const assistant = parseTriageAssistant(value.assistant)
  return {
    complete: value.complete === true,
    totalAffectedPallets: typeof value.totalAffectedPallets === 'number' ? value.totalAffectedPallets : 0,
    coveredPallets: typeof value.coveredPallets === 'number' ? value.coveredPallets : 0,
    candidates: Array.isArray(value.candidates)
      ? value.candidates.map(parseCandidate).filter((entry): entry is RescueCandidate => entry !== null)
      : [],
    rejectedCandidates: Array.isArray(value.rejectedCandidates)
      ? value.rejectedCandidates
          .map(parseRejectedCandidate)
          .filter((entry): entry is RejectedCandidate => entry !== null)
      : [],
    limitations: parseStringArray(value.limitations),
    affectedShipments: Array.isArray(value.affectedShipments)
      ? value.affectedShipments
          .map(parseAffectedShipment)
          .filter((entry): entry is AffectedShipmentSnapshot => entry !== null)
      : [],
    ...(assistant ? { assistant } : {}),
  }
}

const mapGeneration = (
  plan: RescuePlanRecord,
  draft: RescuePlanDraft,
  assistant: TriageAssistantResult,
): RescuePlanGenerationDto => ({
  rescuePlanId: plan.id,
  disruptionId: plan.emergencyId,
  revision: plan.revision,
  status: plan.status,
  plannerVersion: plan.plannerVersion,
  createdAt: plan.createdAt.toISOString(),
  complete: draft.complete,
  candidates: draft.candidates,
  rejectedCandidates: draft.rejectedCandidates,
  limitations: draft.limitations,
  assistant,
})

const mapPlanAllocation = (allocation: RescuePlanRecord['allocations'][number]): RescuePlanAllocationDto => ({
  id: allocation.id,
  truckId: allocation.truckId,
  truckNumber: allocation.truck.truckNumber,
  shipmentId: allocation.shipmentId,
  shipmentReference: allocation.shipment.reference,
  palletCount: allocation.palletCount,
  status: allocation.status as RescueAllocationStatus,
  sourceAllocationId: allocation.sourceAllocationId,
})

const mapPlanDetail = (plan: RescuePlanRecord): RescuePlanDetailDto => {
  const explanation = parseExplanation(plan.explanation)
  return {
    rescuePlanId: plan.id,
    disruptionId: plan.emergencyId,
    revision: plan.revision,
    status: plan.status,
    plannerVersion: plan.plannerVersion,
    createdAt: plan.createdAt.toISOString(),
    updatedAt: plan.updatedAt.toISOString(),
    approvedBy: plan.approvedBy,
    decisionReason: plan.decisionReason,
    complete: explanation.complete,
    totalAffectedPallets: explanation.totalAffectedPallets,
    coveredPallets: explanation.coveredPallets,
    candidates: explanation.candidates,
    rejectedCandidates: explanation.rejectedCandidates,
    limitations: explanation.limitations,
    affectedShipments: explanation.affectedShipments,
    assistant: explanation.assistant ?? null,
    allocations: plan.allocations.map(mapPlanAllocation),
  }
}

const toPlanningTruck = (truck: model.TruckWithZonesRecord, allocatedPallets: number): PlanningTruck => ({
  id: truck.id,
  truckNumber: truck.truckNumber,
  status: truck.status,
  origin: truck.origin,
  destination: truck.destination,
  latitude: toNumber(truck.latitude),
  longitude: toNumber(truck.longitude),
  temperatureZones: truck.temperatureZones.map((zone) => ({
    minTemp: toRequiredNumber(zone.minTemp),
    maxTemp: toRequiredNumber(zone.maxTemp),
  })),
  availablePallets: Math.max(0, truck.totalCapacity - allocatedPallets),
})

const toAffectedUnit = (allocation: emergenciesModel.AffectedAllocationRecord): AffectedCargoUnit => {
  const shipment = allocation.booking.shipment
  return {
    sourceAllocationId: allocation.id,
    shipmentId: shipment.id,
    shipmentReference: shipment.reference,
    palletCount: allocation.palletCount,
    requiredMinTemp: toRequiredNumber(shipment.requiredMinTemp),
    requiredMaxTemp: toRequiredNumber(shipment.requiredMaxTemp),
    origin: shipment.origin,
    destination: shipment.destination,
  }
}

export const generatePlan = async (
  emergencyId: string,
  _input: RescuePlanGenerationInput,
): Promise<RescuePlanGenerationDto> => {
  return withTransactionRetry(() =>
    prisma.$transaction(
      async (tx) => {
        const locked = await model.lockEmergencyRow(tx, emergencyId)
        if (!locked) {
          throw appError('NOT_FOUND', 'Emergency not found.')
        }
        const emergency = await model.findEmergencyWithTruck(emergencyId, tx)
        if (!emergency) {
          throw appError('NOT_FOUND', 'Emergency not found.')
        }
        if (!emergenciesModel.RESCUE_PLAN_GENERATION_STATUSES.includes(emergency.status)) {
          throw appError(
            'RESCUE_PLAN_ALREADY_PROCESSED',
            'Rescue plan generation is only allowed while the emergency is DETECTED, PLANNING, PENDING_APPROVAL or REJECTED.',
          )
        }

        const trucks = await model.listAllTrucksWithZones(tx)
        await lockTruckRows(
          tx,
          trucks.map((truck) => truck.id),
        )
        const refreshedTrucks = await Promise.all(
          trucks.map(async (truck) => {
            const fresh = await model.findTruckWithZonesById(truck.id, tx)
            if (!fresh) return null
            const allocated = await getTruckAllocatedPallets(tx, truck.id)
            return toPlanningTruck(fresh, allocated)
          }),
        )
        const planningTrucks = refreshedTrucks.filter((truck): truck is PlanningTruck => truck !== null)
        const affectedTruck = planningTrucks.find((truck) => truck.id === emergency.truckId)
        if (!affectedTruck) {
          throw appError('NOT_FOUND', 'Affected truck not found.')
        }

        const activeAllocations = await emergenciesModel.findActiveAllocationsForTruck(emergency.truckId, tx)
        const affectedUnits = activeAllocations.map(toAffectedUnit)
        const draft = buildRescuePlanDraft({
          affectedTruck,
          affectedUnits,
          candidateTrucks: planningTrucks,
        })
        const assistant = localTriageAssistant.assist({
          draft,
          emergency: {
            type: emergency.type,
            severity: emergency.severity,
            observedTemp: toNumber(emergency.observedTemp),
          },
        })

        const explanation = {
          complete: draft.complete,
          totalAffectedPallets: draft.totalAffectedPallets,
          coveredPallets: draft.coveredPallets,
          candidates: draft.candidates,
          rejectedCandidates: draft.rejectedCandidates,
          limitations: draft.limitations,
          affectedShipments: draft.affectedShipments,
          assistant,
        } as unknown as Prisma.InputJsonValue

        const plan = await model.createRescuePlanRecord(
          {
            emergencyId,
            plannerVersion: PLANNER_VERSION,
            score: draft.candidates[0]?.score ?? null,
            explanation,
            allocations: draft.allocations,
          },
          tx,
        )

        if (emergency.status !== 'PENDING_APPROVAL') {
          const statusTransition = await emergenciesModel.updateEmergencyStatusIfCurrent(
            emergencyId,
            emergenciesModel.RESCUE_PLAN_GENERATION_STATUSES,
            'PENDING_APPROVAL',
            tx,
          )
          if (statusTransition.count !== 1) {
            throw appError('RESCUE_PLAN_ALREADY_PROCESSED', 'The emergency is no longer eligible for plan generation.')
          }
          await recordAudit(
            {
              actor: 'system',
              action: 'EMERGENCY_STATUS_CHANGED',
              entityType: 'EMERGENCY',
              entityId: emergencyId,
              metadata: { from: emergency.status, to: 'PENDING_APPROVAL', rescuePlanId: plan.id },
            },
            tx,
          )
        }

        await recordAudit(
          {
            actor: 'system',
            action: 'RESCUE_PLAN_GENERATED',
            entityType: 'RESCUE_PLAN',
            entityId: plan.id,
            metadata: {
              emergencyId,
              complete: draft.complete,
              totalAffectedPallets: draft.totalAffectedPallets,
              coveredPallets: draft.coveredPallets,
              candidateCount: draft.candidates.length,
              rejectedCandidateCount: draft.rejectedCandidates.length,
              plannerVersion: PLANNER_VERSION,
              triageAssistantVersion: TRIAGE_ASSISTANT_VERSION,
            },
          },
          tx,
        )

        return mapGeneration(plan, draft, assistant)
      },
      { timeout: 15000, maxWait: 5000 },
    ),
  )
}

export const listPlans = async (emergencyId: string): Promise<RescuePlanDetailDto[]> => {
  const emergency = await model.findEmergencyWithTruck(emergencyId)
  if (!emergency) {
    throw appError('NOT_FOUND', 'Emergency not found.')
  }
  const plans = await model.listRescuePlansByEmergency(emergencyId)
  return plans.map(mapPlanDetail)
}

export const getPlan = async (rescuePlanId: string): Promise<RescuePlanDetailDto> => {
  const plan = await model.findRescuePlanById(rescuePlanId)
  if (!plan) {
    throw appError('NOT_FOUND', 'Rescue plan not found.')
  }
  return mapPlanDetail(plan)
}

type DecisionMode = 'APPROVE' | 'EXECUTE' | 'LEGACY_APPROVE'

interface DecisionInput {
  expectedRevision: number
  dispatcher: string
}

interface DecisionOutcome {
  response: ApproveRescuePlanV1Dto | ExecuteRescuePlanV1Dto | ApprovePlanDto
  mail: RescueDispatchMailInput | null
}

const DECISION_CONFLICT_CODES = new Set(['RESCUE_PLAN_ALREADY_PROCESSED', 'RESCUE_CAPACITY_CHANGED'])

const runDecisionTransaction = async (
  rescuePlanId: string,
  mode: DecisionMode,
  input: DecisionInput,
): Promise<DecisionOutcome> => {
  return withTransactionRetry(() =>
    prisma.$transaction(
      async (tx) => {
        const initialPlan = await model.findRescuePlanById(rescuePlanId, tx)
        if (!initialPlan) {
          throw appError('NOT_FOUND', 'Rescue plan not found.')
        }
        await model.lockEmergencyRow(tx, initialPlan.emergencyId)
        const decidedAt = new Date()
        const expectedStatus: 'PENDING_APPROVAL' | 'APPROVED' = mode === 'EXECUTE' ? 'APPROVED' : 'PENDING_APPROVAL'
        const transitionData: Prisma.RescuePlanUpdateManyMutationInput =
          mode === 'APPROVE'
            ? { status: 'APPROVED', revision: { increment: 1 }, approvedBy: input.dispatcher, updatedAt: decidedAt }
            : mode === 'LEGACY_APPROVE'
              ? { status: 'DISPATCHED', revision: { increment: 1 }, approvedBy: input.dispatcher, updatedAt: decidedAt }
              : { status: 'DISPATCHED', revision: { increment: 1 }, updatedAt: decidedAt }

        const transition = await model.transitionPlanIfCurrent(
          tx,
          rescuePlanId,
          { status: expectedStatus, revision: input.expectedRevision },
          transitionData,
        )
        if (transition.count !== 1) {
          throw appError(
            'RESCUE_PLAN_ALREADY_PROCESSED',
            mode === 'EXECUTE'
              ? 'The rescue plan is not approved at this revision.'
              : 'The rescue plan is no longer pending at this revision.',
          )
        }

        const plan = await model.findRescuePlanById(rescuePlanId, tx)
        if (!plan) {
          throw appError('NOT_FOUND', 'Rescue plan not found.')
        }
        const explanation = parseExplanation(plan.explanation)
        if (!explanation.complete) {
          throw appError('TRUCK_NOT_ELIGIBLE', 'Incomplete rescue plans cannot be approved as complete.')
        }

        const involvedTruckIds = [...plan.allocations.map((allocation) => allocation.truckId), plan.emergency.truckId]
        await lockTruckRows(tx, involvedTruckIds)
        const lockedPlan = await model.findRescuePlanById(rescuePlanId, tx)
        if (!lockedPlan) {
          throw appError('NOT_FOUND', 'Rescue plan not found.')
        }

        const allocationsByTruck = new Map<string, RescuePlanRecord['allocations']>()
        for (const allocation of lockedPlan.allocations) {
          if (allocation.truckId === lockedPlan.emergency.truckId) {
            throw appError('RESCUE_CAPACITY_CHANGED', 'A rescue candidate is no longer eligible.')
          }
          const existing = allocationsByTruck.get(allocation.truckId) ?? []
          existing.push(allocation)
          allocationsByTruck.set(allocation.truckId, existing)
        }

        for (const [truckId, allocations] of allocationsByTruck) {
          const truck = await model.findTruckWithZonesById(truckId, tx)
          if (!truck || truck.status !== 'AVAILABLE') {
            throw appError('RESCUE_CAPACITY_CHANGED', 'A rescue candidate is no longer available.')
          }
          const zones = truck.temperatureZones.map((zone) => ({
            minTemp: toRequiredNumber(zone.minTemp),
            maxTemp: toRequiredNumber(zone.maxTemp),
          }))
          let demandedPallets = 0
          for (const allocation of allocations) {
            demandedPallets += allocation.palletCount
            const compatible = zonesCoverRange(zones, {
              requiredMinTemp: toRequiredNumber(allocation.shipment.requiredMinTemp),
              requiredMaxTemp: toRequiredNumber(allocation.shipment.requiredMaxTemp),
            })
            if (!compatible) {
              throw appError('RESCUE_CAPACITY_CHANGED', 'A rescue candidate is no longer temperature compatible.')
            }
          }
          if (mode !== 'EXECUTE') {
            const allocatedPallets = await getTruckAllocatedPallets(tx, truckId)
            const availablePallets = Math.max(0, truck.totalCapacity - allocatedPallets)
            if (availablePallets < demandedPallets) {
              throw appError('RESCUE_CAPACITY_CHANGED', 'A rescue candidate no longer has enough capacity.')
            }
          }
        }

        const targetAllocationStatus: RescueAllocationStatus = mode === 'APPROVE' ? 'RESERVED' : 'DISPATCHED'
        let mail: RescueDispatchMailInput | null = null

        if (mode !== 'EXECUTE') {
          if (lockedPlan.allocations.some((allocation) => allocation.sourceAllocationId === null)) {
            throw appError('RESCUE_CAPACITY_CHANGED', 'A source allocation link is missing from the rescue plan.')
          }
          const sourceIds = [
            ...new Set(lockedPlan.allocations.map((allocation) => allocation.sourceAllocationId as string)),
          ]
          const sourceAllocations = await model.findSourceAllocationsByIds(sourceIds, tx)
          const sourceById = new Map<string, SourceAllocationRecord>(
            sourceAllocations.map((source) => [source.id, source]),
          )
          const transferredBySource = new Map<string, number>()

          for (const allocation of lockedPlan.allocations) {
            const sourceId = allocation.sourceAllocationId as string
            const source = sourceById.get(sourceId)
            if (
              !source ||
              source.truckId !== lockedPlan.emergency.truckId ||
              source.status !== 'ACTIVE' ||
              (source.booking.status !== 'CONFIRMED' && source.booking.status !== 'DISRUPTED') ||
              source.booking.shipmentId !== allocation.shipmentId
            ) {
              throw appError('RESCUE_CAPACITY_CHANGED', 'A source allocation is no longer active.')
            }
            const transferred = (transferredBySource.get(sourceId) ?? 0) + allocation.palletCount
            if (transferred > source.palletCount) {
              throw appError('RESCUE_CAPACITY_CHANGED', 'The rescue plan exceeds the source allocation quantity.')
            }
            transferredBySource.set(sourceId, transferred)
          }

          const allocationUpdate = await model.updatePlanAllocationStatuses(
            tx,
            rescuePlanId,
            'PROPOSED',
            targetAllocationStatus,
          )
          if (allocationUpdate.count !== lockedPlan.allocations.length) {
            throw appError('RESCUE_PLAN_ALREADY_PROCESSED', 'Rescue allocations are no longer proposed.')
          }

          for (const [sourceId, transferred] of transferredBySource) {
            const source = sourceById.get(sourceId)
            if (!source) continue
            if (transferred >= source.palletCount) {
              await model.updateSourceAllocation(tx, sourceId, { status: 'TRANSFERRED', releasedAt: decidedAt })
            } else {
              await model.updateSourceAllocation(tx, sourceId, { palletCount: { decrement: transferred } })
            }
            await recordAudit(
              {
                actor: input.dispatcher,
                action: 'ALLOCATION_TRANSFERRED',
                entityType: 'BOOKING_ALLOCATION',
                entityId: sourceId,
                metadata: {
                  rescuePlanId,
                  truckId: source.truckId,
                  palletCount: transferred,
                  remainingPallets: Math.max(0, source.palletCount - transferred),
                },
              },
              tx,
            )
          }

          for (const allocation of lockedPlan.allocations) {
            await recordAudit(
              {
                actor: input.dispatcher,
                action: mode === 'APPROVE' ? 'RESCUE_ALLOCATION_RESERVED' : 'RESCUE_ALLOCATION_DISPATCHED',
                entityType: 'RESCUE_ALLOCATION',
                entityId: allocation.id,
                metadata: {
                  rescuePlanId,
                  truckId: allocation.truckId,
                  shipmentId: allocation.shipmentId,
                  palletCount: allocation.palletCount,
                },
              },
              tx,
            )
          }
        } else {
          const allocationUpdate = await model.updatePlanAllocationStatuses(tx, rescuePlanId, 'RESERVED', 'DISPATCHED')
          if (allocationUpdate.count !== lockedPlan.allocations.length) {
            throw appError('RESCUE_PLAN_ALREADY_PROCESSED', 'Rescue allocations are no longer reserved.')
          }
          for (const allocation of lockedPlan.allocations) {
            await recordAudit(
              {
                actor: input.dispatcher,
                action: 'RESCUE_ALLOCATION_DISPATCHED',
                entityType: 'RESCUE_ALLOCATION',
                entityId: allocation.id,
                metadata: {
                  rescuePlanId,
                  truckId: allocation.truckId,
                  shipmentId: allocation.shipmentId,
                  palletCount: allocation.palletCount,
                },
              },
              tx,
            )
          }
        }

        const previousEmergencyStatus = lockedPlan.emergency.status
        if (mode === 'APPROVE') {
          if (previousEmergencyStatus !== 'APPROVED' && previousEmergencyStatus !== 'DISPATCHED') {
            await emergenciesModel.updateEmergencyStatus(lockedPlan.emergencyId, 'APPROVED', tx)
            await recordAudit(
              {
                actor: input.dispatcher,
                action: 'EMERGENCY_STATUS_CHANGED',
                entityType: 'EMERGENCY',
                entityId: lockedPlan.emergencyId,
                metadata: { from: previousEmergencyStatus, to: 'APPROVED', rescuePlanId },
              },
              tx,
            )
          }
          await recordAudit(
            {
              actor: input.dispatcher,
              action: 'RESCUE_PLAN_APPROVED',
              entityType: 'RESCUE_PLAN',
              entityId: rescuePlanId,
              metadata: {
                emergencyId: lockedPlan.emergencyId,
                dispatcher: input.dispatcher,
                allocationCount: lockedPlan.allocations.length,
                revision: lockedPlan.revision,
              },
            },
            tx,
          )
        } else {
          if (previousEmergencyStatus !== 'DISPATCHED') {
            await emergenciesModel.updateEmergencyStatus(lockedPlan.emergencyId, 'DISPATCHED', tx)
            await recordAudit(
              {
                actor: input.dispatcher,
                action: 'EMERGENCY_STATUS_CHANGED',
                entityType: 'EMERGENCY',
                entityId: lockedPlan.emergencyId,
                metadata: { from: previousEmergencyStatus, to: 'DISPATCHED', rescuePlanId },
              },
              tx,
            )
          }
          if (mode === 'LEGACY_APPROVE') {
            await recordAudit(
              {
                actor: input.dispatcher,
                action: 'RESCUE_PLAN_APPROVED',
                entityType: 'RESCUE_PLAN',
                entityId: rescuePlanId,
                metadata: {
                  emergencyId: lockedPlan.emergencyId,
                  dispatcher: input.dispatcher,
                  allocationCount: lockedPlan.allocations.length,
                  revision: lockedPlan.revision,
                },
              },
              tx,
            )
          }
          await recordAudit(
            {
              actor: input.dispatcher,
              action: 'RESCUE_PLAN_DISPATCHED',
              entityType: 'RESCUE_PLAN',
              entityId: rescuePlanId,
              metadata: {
                emergencyId: lockedPlan.emergencyId,
                dispatcher: input.dispatcher,
                revision: lockedPlan.revision,
              },
            },
            tx,
          )
          const affectedTruck = await model.findTruckWithZonesById(lockedPlan.emergency.truckId, tx)
          mail = {
            rescuePlanId,
            emergencyId: lockedPlan.emergencyId,
            emergencyType: lockedPlan.emergency.type,
            affectedTruckNumber: affectedTruck?.truckNumber ?? lockedPlan.emergency.truckId,
            dispatcher: mode === 'EXECUTE' ? (lockedPlan.approvedBy ?? input.dispatcher) : input.dispatcher,
            allocations: lockedPlan.allocations.map((allocation) => ({
              truckNumber: allocation.truck.truckNumber,
              shipmentReference: allocation.shipment.reference,
              palletCount: allocation.palletCount,
            })),
          }
        }

        const legacyAllocations = lockedPlan.allocations.map((allocation) => ({
          truckId: allocation.truckId,
          truckNumber: allocation.truck.truckNumber,
          shipmentId: allocation.shipmentId,
          palletCount: allocation.palletCount,
        }))
        const decisionAllocations: RescueDecisionAllocationDto[] = legacyAllocations.map((allocation) => ({
          ...allocation,
          status: targetAllocationStatus,
        }))
        const response: ApproveRescuePlanV1Dto | ExecuteRescuePlanV1Dto | ApprovePlanDto =
          mode === 'APPROVE'
            ? {
                rescuePlanId,
                disruptionId: lockedPlan.emergencyId,
                revision: lockedPlan.revision,
                status: 'APPROVED',
                approvedBy: lockedPlan.approvedBy ?? input.dispatcher,
                allocations: decisionAllocations,
              }
            : mode === 'LEGACY_APPROVE'
              ? {
                  rescuePlanId,
                  status: 'DISPATCHED',
                  approvedBy: input.dispatcher,
                  allocations: legacyAllocations,
                }
              : {
                  rescuePlanId,
                  disruptionId: lockedPlan.emergencyId,
                  revision: lockedPlan.revision,
                  status: 'DISPATCHED',
                  approvedBy: lockedPlan.approvedBy ?? input.dispatcher,
                  allocations: decisionAllocations,
                }
        return { response, mail }
      },
      { timeout: 15000, maxWait: 5000 },
    ),
  )
}

const runDecision = async <T>(rescuePlanId: string, mode: DecisionMode, input: DecisionInput): Promise<T> => {
  try {
    const outcome = await runDecisionTransaction(rescuePlanId, mode, input)
    if (outcome.mail) {
      await sendRescueDispatchEmail(outcome.mail)
    }
    return outcome.response as T
  } catch (error: unknown) {
    const normalized =
      error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
        ? appError('RESCUE_PLAN_ALREADY_PROCESSED', 'Another rescue plan for this emergency was already approved.')
        : error
    if (normalized instanceof AppError && DECISION_CONFLICT_CODES.has(normalized.code)) {
      await recordAuditBestEffort({
        actor: input.dispatcher,
        action: 'RESCUE_PLAN_CONFLICT',
        entityType: 'RESCUE_PLAN',
        entityId: rescuePlanId,
        metadata: {
          reason: normalized.code,
          mode,
          dispatcher: input.dispatcher,
          expectedRevision: input.expectedRevision,
        },
      })
    }
    throw normalized
  }
}

export const approvePlan = async (
  rescuePlanId: string,
  input: ApproveRescuePlanInput,
): Promise<ApproveRescuePlanV1Dto> => runDecision<ApproveRescuePlanV1Dto>(rescuePlanId, 'APPROVE', input)

export const executePlan = async (
  rescuePlanId: string,
  input: ExecuteRescuePlanInput,
): Promise<ExecuteRescuePlanV1Dto> => runDecision<ExecuteRescuePlanV1Dto>(rescuePlanId, 'EXECUTE', input)

export const approveLegacyPlan = async (rescuePlanId: string, input: ApprovePlanInput): Promise<ApprovePlanDto> =>
  runDecision<ApprovePlanDto>(rescuePlanId, 'LEGACY_APPROVE', {
    expectedRevision: input.expectedVersion,
    dispatcher: input.dispatcher,
  })

type RejectMode = 'REJECT' | 'LEGACY_REJECT'

const runReject = async (
  rescuePlanId: string,
  input: RejectRescuePlanInput,
  mode: RejectMode,
): Promise<RejectRescuePlanV1Dto> => {
  try {
    return await withTransactionRetry(() =>
      prisma.$transaction(
        async (tx) => {
          const initialPlan = await model.findRescuePlanById(rescuePlanId, tx)
          if (!initialPlan) {
            throw appError('NOT_FOUND', 'Rescue plan not found.')
          }
          await model.lockEmergencyRow(tx, initialPlan.emergencyId)
          const decidedAt = new Date()

          const transition = await model.transitionPlanIfCurrent(
            tx,
            rescuePlanId,
            { status: 'PENDING_APPROVAL', revision: input.expectedRevision },
            {
              status: 'REJECTED',
              revision: { increment: 1 },
              approvedBy: input.dispatcher,
              decisionReason: input.reason,
              updatedAt: decidedAt,
            },
          )
          if (transition.count !== 1) {
            throw appError('RESCUE_PLAN_ALREADY_PROCESSED', 'The rescue plan is no longer pending at this revision.')
          }

          const updated = await model.findRescuePlanById(rescuePlanId, tx)
          if (!updated) {
            throw appError('NOT_FOUND', 'Rescue plan not found.')
          }

          const otherActivePlans = await model.countActiveRescuePlansForEmergency(updated.emergencyId, rescuePlanId, tx)
          const emergencyStatusesToReject = ['DETECTED', 'PLANNING', 'PENDING_APPROVAL']
          if (otherActivePlans === 0 && emergencyStatusesToReject.includes(updated.emergency.status)) {
            await emergenciesModel.updateEmergencyStatus(updated.emergencyId, 'REJECTED', tx)
            await recordAudit(
              {
                actor: input.dispatcher,
                action: 'EMERGENCY_STATUS_CHANGED',
                entityType: 'EMERGENCY',
                entityId: updated.emergencyId,
                metadata: { from: updated.emergency.status, to: 'REJECTED', rescuePlanId },
              },
              tx,
            )
          }

          await recordAudit(
            {
              actor: input.dispatcher,
              action: 'RESCUE_PLAN_REJECTED',
              entityType: 'RESCUE_PLAN',
              entityId: rescuePlanId,
              metadata: {
                emergencyId: updated.emergencyId,
                dispatcher: input.dispatcher,
                reason: input.reason,
                revision: updated.revision,
              },
            },
            tx,
          )

          return {
            rescuePlanId,
            disruptionId: updated.emergencyId,
            revision: updated.revision,
            status: 'REJECTED',
            dispatcher: input.dispatcher,
            reason: input.reason,
            rejectedAt: decidedAt.toISOString(),
          }
        },
        { timeout: 15000, maxWait: 5000 },
      ),
    )
  } catch (error: unknown) {
    if (error instanceof AppError && error.code === 'RESCUE_PLAN_ALREADY_PROCESSED') {
      await recordAuditBestEffort({
        actor: input.dispatcher,
        action: 'RESCUE_PLAN_CONFLICT',
        entityType: 'RESCUE_PLAN',
        entityId: rescuePlanId,
        metadata: {
          reason: error.code,
          mode,
          dispatcher: input.dispatcher,
          expectedRevision: input.expectedRevision,
        },
      })
    }
    throw error
  }
}

export const rejectPlan = async (rescuePlanId: string, input: RejectRescuePlanInput): Promise<RejectRescuePlanV1Dto> =>
  runReject(rescuePlanId, input, 'REJECT')

export const rejectLegacyPlan = async (rescuePlanId: string, input: RejectPlanInput): Promise<RejectPlanDto> => {
  const result = await runReject(
    rescuePlanId,
    { expectedRevision: input.expectedVersion, dispatcher: input.dispatcher, reason: input.reason },
    'LEGACY_REJECT',
  )
  return {
    rescuePlanId: result.rescuePlanId,
    status: 'REJECTED',
    dispatcher: result.dispatcher,
    reason: result.reason,
    rejectedAt: result.rejectedAt,
  }
}

export const deletePlan = async (rescuePlanId: string): Promise<{ id: string }> => {
  return withTransactionRetry(() =>
    prisma.$transaction(
      async (tx) => {
        const initialPlan = await model.findRescuePlanById(rescuePlanId, tx)
        if (!initialPlan) {
          throw appError('NOT_FOUND', 'Rescue plan not found.')
        }
        await model.lockEmergencyRow(tx, initialPlan.emergencyId)
        const plan = await model.findRescuePlanById(rescuePlanId, tx)
        if (!plan) {
          throw appError('NOT_FOUND', 'Rescue plan not found.')
        }
        if (
          plan.status === 'APPROVED' ||
          plan.status === 'DISPATCHED' ||
          plan.allocations.some((allocation) => allocation.status === 'RESERVED' || allocation.status === 'DISPATCHED')
        ) {
          throw appError('RESCUE_PLAN_ALREADY_PROCESSED', 'Approved or dispatched rescue plans cannot be deleted.')
        }

        const allocationCount = plan.allocations.length
        await model.deleteRescuePlanRecord(rescuePlanId, tx)
        await recordAudit(
          {
            actor: 'system',
            action: 'RESCUE_PLAN_DELETED',
            entityType: 'RESCUE_PLAN',
            entityId: rescuePlanId,
            metadata: {
              rescuePlanId,
              emergencyId: plan.emergencyId,
              status: plan.status,
              deletedAllocations: allocationCount,
            },
          },
          tx,
        )

        return { id: rescuePlanId }
      },
      { timeout: 15000, maxWait: 5000 },
    ),
  )
}
