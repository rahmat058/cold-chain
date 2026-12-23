import type { TemperatureRange } from '../../shared/temperature.js'

export type PlannerStrategy = 'BALANCED'
export type RescuePlanStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'DISPATCHED' | 'FAILED' | 'CANCELLED'
export type RescueAllocationStatus = 'PROPOSED' | 'RESERVED' | 'DISPATCHED' | 'CANCELLED'

export interface ScoreBreakdown {
  distance: number
  eta: number
  capacityFit: number
  routeCompatibility: number
}

export type TriageRecommendation = 'READY_FOR_REVIEW' | 'INCOMPLETE_RESCUE' | 'NO_AFFECTED_CARGO'

export interface TriageCandidateNote {
  truckId: string
  truckNumber: string
  note: string
}

export interface TriageAssistantResult {
  provider: string
  version: string
  summary: string
  recommendation: TriageRecommendation
  riskFlags: string[]
  candidateNotes: TriageCandidateNote[]
}

export interface RescueCandidate {
  truckId: string
  truckNumber: string
  eligible: boolean
  proposedPallets: number
  score: number
  scoreBreakdown: ScoreBreakdown
  reasons: string[]
}

export interface RejectedCandidate {
  truckId: string
  truckNumber: string
  reasons: string[]
}

export interface RescuePlanGenerationInput {
  strategy: PlannerStrategy
}

export interface AffectedCargoUnit {
  sourceAllocationId: string
  shipmentId: string
  shipmentReference: string
  palletCount: number
  requiredMinTemp: number
  requiredMaxTemp: number
  origin: string
  destination: string
}

export interface AffectedShipmentSnapshot {
  shipmentId: string
  shipmentReference: string
  affectedPallets: number
  requiredMinTemp: number
  requiredMaxTemp: number
}

export interface PlanningTruck {
  id: string
  truckNumber: string
  status: string
  origin: string | null
  destination: string | null
  latitude: number | null
  longitude: number | null
  temperatureZones: TemperatureRange[]
  availablePallets: number
}

export interface ProposedRescueAllocation {
  truckId: string
  shipmentId: string
  palletCount: number
  sourceAllocationId: string
}

export interface RescuePlanExplanationData {
  complete: boolean
  totalAffectedPallets: number
  coveredPallets: number
  candidates: RescueCandidate[]
  rejectedCandidates: RejectedCandidate[]
  limitations: string[]
  affectedShipments: AffectedShipmentSnapshot[]
  assistant?: TriageAssistantResult
}

export interface RescuePlanDraft extends RescuePlanExplanationData {
  allocations: ProposedRescueAllocation[]
}

export interface RescuePlanGenerationDto {
  rescuePlanId: string
  disruptionId: string
  revision: number
  status: RescuePlanStatus
  plannerVersion: string
  createdAt: string
  complete: boolean
  candidates: RescueCandidate[]
  rejectedCandidates: RejectedCandidate[]
  limitations: string[]
  assistant: TriageAssistantResult | null
}

export interface LegacyRescuePlanGenerationDto {
  rescuePlanId: string
  version: number
  status: RescuePlanStatus
  plannerVersion: string
  createdAt: string
  complete: boolean
  candidates: RescueCandidate[]
  rejectedCandidates: RejectedCandidate[]
  limitations: string[]
  assistant: TriageAssistantResult | null
}

export interface RescuePlanAllocationDto {
  id: string
  truckId: string
  truckNumber: string
  shipmentId: string
  shipmentReference: string
  palletCount: number
  status: RescueAllocationStatus
  sourceAllocationId: string | null
}

export interface RescuePlanDetailDto {
  rescuePlanId: string
  disruptionId: string
  revision: number
  status: RescuePlanStatus
  plannerVersion: string
  createdAt: string
  updatedAt: string
  approvedBy: string | null
  decisionReason: string | null
  complete: boolean
  totalAffectedPallets: number
  coveredPallets: number
  candidates: RescueCandidate[]
  rejectedCandidates: RejectedCandidate[]
  limitations: string[]
  affectedShipments: AffectedShipmentSnapshot[]
  assistant: TriageAssistantResult | null
  allocations: RescuePlanAllocationDto[]
}

export interface LegacyRescuePlanDetailDto {
  rescuePlanId: string
  emergencyId: string
  version: number
  status: RescuePlanStatus
  plannerVersion: string
  createdAt: string
  updatedAt: string
  approvedBy: string | null
  decisionReason: string | null
  complete: boolean
  totalAffectedPallets: number
  coveredPallets: number
  candidates: RescueCandidate[]
  rejectedCandidates: RejectedCandidate[]
  limitations: string[]
  affectedShipments: AffectedShipmentSnapshot[]
  assistant: TriageAssistantResult | null
  allocations: RescuePlanAllocationDto[]
}

export interface ApprovePlanInput {
  expectedVersion: number
  dispatcher: string
}

export interface ApproveRescuePlanInput {
  expectedRevision: number
  dispatcher: string
}

export interface ExecuteRescuePlanInput {
  expectedRevision: number
  dispatcher: string
}

export interface ApprovePlanAllocationDto {
  truckId: string
  truckNumber: string
  shipmentId: string
  palletCount: number
}

export interface ApprovePlanDto {
  rescuePlanId: string
  status: 'DISPATCHED'
  approvedBy: string
  allocations: ApprovePlanAllocationDto[]
}

export interface RescueDecisionAllocationDto extends ApprovePlanAllocationDto {
  status: RescueAllocationStatus
}

export interface ApproveRescuePlanV1Dto {
  rescuePlanId: string
  disruptionId: string
  revision: number
  status: 'APPROVED'
  approvedBy: string
  allocations: RescueDecisionAllocationDto[]
}

export interface ExecuteRescuePlanV1Dto {
  rescuePlanId: string
  disruptionId: string
  revision: number
  status: 'DISPATCHED'
  approvedBy: string
  allocations: RescueDecisionAllocationDto[]
}

export interface RejectPlanInput {
  expectedVersion: number
  dispatcher: string
  reason: string
}

export interface RejectRescuePlanInput {
  expectedRevision: number
  dispatcher: string
  reason: string
}

export interface RejectPlanDto {
  rescuePlanId: string
  status: 'REJECTED'
  dispatcher: string
  reason: string
  rejectedAt: string
}

export interface RejectRescuePlanV1Dto {
  rescuePlanId: string
  disruptionId: string
  revision: number
  status: 'REJECTED'
  dispatcher: string
  reason: string
  rejectedAt: string
}
