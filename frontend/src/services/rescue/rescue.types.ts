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

export interface TriageAssistant {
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

export interface AffectedShipmentSnapshot {
  shipmentId: string
  shipmentReference: string
  affectedPallets: number
  requiredMinTemp: number
  requiredMaxTemp: number
}

export interface RescuePlanGeneration {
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
  assistant: TriageAssistant | null
}

export interface RescuePlanAllocation {
  id: string
  truckId: string
  truckNumber: string
  shipmentId: string
  shipmentReference: string
  palletCount: number
  status: RescueAllocationStatus
  sourceAllocationId: string | null
}

export interface RescuePlanDetail {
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
  assistant: TriageAssistant | null
  allocations: RescuePlanAllocation[]
}

export interface ApprovePlanPayload {
  expectedRevision: number
  dispatcher: string
}

export type ExecutePlanPayload = ApprovePlanPayload

export interface RescueDecisionAllocation {
  truckId: string
  truckNumber: string
  shipmentId: string
  palletCount: number
  status: RescueAllocationStatus
}

export interface ApprovePlanResult {
  rescuePlanId: string
  disruptionId: string
  revision: number
  status: 'APPROVED'
  approvedBy: string
  allocations: RescueDecisionAllocation[]
}

export interface ExecutePlanResult {
  rescuePlanId: string
  disruptionId: string
  revision: number
  status: 'DISPATCHED'
  approvedBy: string
  allocations: RescueDecisionAllocation[]
}

export interface RejectPlanPayload {
  expectedRevision: number
  dispatcher: string
  reason: string
}

export interface RejectPlanResult {
  rescuePlanId: string
  disruptionId: string
  revision: number
  status: 'REJECTED'
  dispatcher: string
  reason: string
  rejectedAt: string
}
