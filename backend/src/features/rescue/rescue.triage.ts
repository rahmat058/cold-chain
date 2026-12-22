import type { EmergencyType, Severity } from '../emergencies/emergencies.types.js'
import type {
  RescuePlanDraft,
  TriageAssistantResult,
  TriageCandidateNote,
  TriageRecommendation,
} from './rescue.types.js'

export const TRIAGE_ASSISTANT_PROVIDER = 'local-heuristic'
export const TRIAGE_ASSISTANT_VERSION = 'local-triage-v1'

export interface TriageAssistantInput {
  draft: RescuePlanDraft
  emergency: {
    type: EmergencyType
    severity: Severity
    observedTemp: number | null
  }
}

export interface TriageAssistant {
  readonly provider: string
  readonly version: string
  assist(input: TriageAssistantInput): TriageAssistantResult
}

const pluralisePallets = (count: number): string => `${count} pallet${count === 1 ? '' : 's'}`

const buildRiskFlags = (draft: RescuePlanDraft, emergency: TriageAssistantInput['emergency']): string[] => {
  const flags: string[] = []
  if (emergency.severity === 'CRITICAL' || emergency.severity === 'HIGH') {
    flags.push(`Emergency severity is ${emergency.severity}; prioritize dispatcher review.`)
  }
  if (draft.totalAffectedPallets === 0) {
    flags.push('No active cargo is affected; no rescue transfer is required.')
  }
  if (draft.totalAffectedPallets > 0 && draft.candidates.length === 0) {
    flags.push('No eligible rescue truck meets the deterministic temperature, route, status and capacity constraints.')
  }
  if (!draft.complete) {
    flags.push(
      `Incomplete coverage: only ${draft.coveredPallets} of ${draft.totalAffectedPallets} affected pallets can be covered.`,
    )
  }
  if (draft.limitations.some((entry) => entry.includes('Location data is missing'))) {
    flags.push('Location data is missing for at least one candidate; neutral distance and ETA scores were used.')
  }
  if (draft.limitations.some((entry) => entry.includes('Route data is missing'))) {
    flags.push('Route data is missing for at least one candidate; neutral route compatibility was used.')
  }
  if (draft.limitations.some((entry) => entry.includes('ETA scoring uses deterministic straight-line distance'))) {
    flags.push('ETA uses deterministic straight-line distance at 60 km/h; no live traffic or road routing is used.')
  }
  return flags
}

const buildCandidateNotes = (draft: RescuePlanDraft): TriageCandidateNote[] =>
  draft.candidates.slice(0, 3).map((candidate) => ({
    truckId: candidate.truckId,
    truckNumber: candidate.truckNumber,
    note: `${pluralisePallets(candidate.proposedPallets)} proposed at score ${candidate.score} (distance ${candidate.scoreBreakdown.distance}, ETA ${candidate.scoreBreakdown.eta}, capacity fit ${candidate.scoreBreakdown.capacityFit}, route ${candidate.scoreBreakdown.routeCompatibility}).`,
  }))

const buildSummary = (draft: RescuePlanDraft): string => {
  if (draft.totalAffectedPallets === 0) {
    return 'No active cargo is affected; no rescue transfer is required.'
  }
  if (!draft.complete) {
    return `Only ${draft.coveredPallets} of ${draft.totalAffectedPallets} affected pallets can be covered by ${draft.candidates.length} eligible truck${draft.candidates.length === 1 ? '' : 's'}; approval is blocked until a complete plan is available.`
  }
  const topCandidate = draft.candidates[0]
  const coverage = `All ${pluralisePallets(draft.totalAffectedPallets)} can be covered by ${draft.candidates.length} eligible truck${draft.candidates.length === 1 ? '' : 's'}`
  if (!topCandidate) return `${coverage}; dispatcher review is required.`
  return `${coverage}; top candidate ${topCandidate.truckNumber} proposes ${pluralisePallets(topCandidate.proposedPallets)} at score ${topCandidate.score}. Deterministic eligibility and capacity checks remain authoritative; dispatcher approval is required.`
}

const buildRecommendation = (draft: RescuePlanDraft): TriageRecommendation => {
  if (draft.totalAffectedPallets === 0) return 'NO_AFFECTED_CARGO'
  return draft.complete ? 'READY_FOR_REVIEW' : 'INCOMPLETE_RESCUE'
}

/**
 * Local, offline AI-assisted triage layer. It only explains and summarises the
 * deterministic planner result; eligibility, capacity, scoring, ordering and
 * completeness remain owned by `rescue.planner.ts` and cannot be overridden here.
 * A future local provider can implement `TriageAssistant` without changing those
 * invariants or requiring a paid external API.
 */
export const localTriageAssistant: TriageAssistant = {
  provider: TRIAGE_ASSISTANT_PROVIDER,
  version: TRIAGE_ASSISTANT_VERSION,
  assist(input: TriageAssistantInput): TriageAssistantResult {
    const { draft, emergency } = input
    return {
      provider: TRIAGE_ASSISTANT_PROVIDER,
      version: TRIAGE_ASSISTANT_VERSION,
      summary: buildSummary(draft),
      recommendation: buildRecommendation(draft),
      riskFlags: buildRiskFlags(draft, emergency),
      candidateNotes: buildCandidateNotes(draft),
    }
  },
}
