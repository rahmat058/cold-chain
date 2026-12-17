import { clamp, roundScore } from '../../shared/numbers.js'
import { compareStableStrings } from '../../shared/routing.js'
import { zonesCoverRange } from '../../shared/temperature.js'
import type {
  AffectedCargoUnit,
  AffectedShipmentSnapshot,
  PlanningTruck,
  RescueCandidate,
  RescuePlanDraft,
  RejectedCandidate,
} from './rescue.types.js'

export const PLANNER_VERSION = 'heuristic-v1'

export const PLANNER_WEIGHTS = {
  distance: 40,
  eta: 30,
  capacityFit: 20,
  routeCompatibility: 10,
} as const

export const NEUTRAL_FACTOR_SCORE = 50
const DISTANCE_DECAY_KM = 500
const ETA_DECAY_MINUTES = 300
const AVERAGE_SPEED_KMH = 60
const EARTH_RADIUS_KM = 6371

const normalizePlace = (value: string | null | undefined): string | null => {
  if (!value) return null
  const normalized = value.trim().toLowerCase()
  return normalized === '' ? null : normalized
}

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180

export const haversineKm = (
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): number => {
  const dLat = toRadians(to.latitude - from.latitude)
  const dLon = toRadians(to.longitude - from.longitude)
  const lat1 = toRadians(from.latitude)
  const lat2 = toRadians(to.latitude)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  const distance = 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a))
  return Math.round(distance * 1000) / 1000
}

interface RoutePolicyEvaluation {
  compatible: boolean
  neutral: boolean
}

export const evaluateRoutePolicy = (affected: PlanningTruck, candidate: PlanningTruck): RoutePolicyEvaluation => {
  const affectedOrigin = normalizePlace(affected.origin)
  const affectedDestination = normalizePlace(affected.destination)
  const candidateOrigin = normalizePlace(candidate.origin)
  const candidateDestination = normalizePlace(candidate.destination)

  if (!affectedOrigin || !affectedDestination || !candidateOrigin || !candidateDestination) {
    return { compatible: true, neutral: true }
  }

  return {
    compatible: affectedOrigin === candidateOrigin && affectedDestination === candidateDestination,
    neutral: false,
  }
}

const hasCoordinates = (truck: PlanningTruck): truck is PlanningTruck & { latitude: number; longitude: number } =>
  typeof truck.latitude === 'number' && typeof truck.longitude === 'number'

const buildAffectedShipments = (units: AffectedCargoUnit[]): AffectedShipmentSnapshot[] => {
  const grouped = new Map<string, AffectedShipmentSnapshot>()
  for (const unit of units) {
    const existing = grouped.get(unit.shipmentId)
    if (existing) {
      existing.affectedPallets += unit.palletCount
      continue
    }
    grouped.set(unit.shipmentId, {
      shipmentId: unit.shipmentId,
      shipmentReference: unit.shipmentReference,
      affectedPallets: unit.palletCount,
      requiredMinTemp: unit.requiredMinTemp,
      requiredMaxTemp: unit.requiredMaxTemp,
    })
  }
  return [...grouped.values()].sort((a, b) => compareStableStrings(a.shipmentReference, b.shipmentReference))
}

export const buildRescuePlanDraft = (params: {
  affectedTruck: PlanningTruck
  affectedUnits: AffectedCargoUnit[]
  candidateTrucks: PlanningTruck[]
}): RescuePlanDraft => {
  const { affectedTruck, candidateTrucks } = params
  const affectedUnits = [...params.affectedUnits].sort(
    (a, b) =>
      compareStableStrings(a.shipmentReference, b.shipmentReference) ||
      compareStableStrings(a.sourceAllocationId, b.sourceAllocationId),
  )
  const totalAffectedPallets = affectedUnits.reduce((sum, unit) => sum + unit.palletCount, 0)
  const limitations: string[] = []
  const addLimitation = (message: string): void => {
    if (!limitations.includes(message)) limitations.push(message)
  }

  if (affectedUnits.length === 0) {
    return {
      complete: true,
      totalAffectedPallets: 0,
      coveredPallets: 0,
      candidates: [],
      rejectedCandidates: [],
      limitations: ['No active cargo is affected by this emergency.'],
      affectedShipments: [],
      allocations: [],
    }
  }

  addLimitation(
    'ETA scoring uses deterministic straight-line distance at 60 km/h; no live traffic or road routing is used.',
  )

  const orderedCandidates = [...candidateTrucks].sort(
    (a, b) => compareStableStrings(a.truckNumber, b.truckNumber) || compareStableStrings(a.id, b.id),
  )
  const rejectedCandidates: RejectedCandidate[] = []
  const scoredCandidates: Array<{
    truck: PlanningTruck
    score: number
    scoreBreakdown: RescueCandidate['scoreBreakdown']
    reasons: string[]
  }> = []

  for (const candidate of orderedCandidates) {
    const rejectionReasons: string[] = []
    const reasons: string[] = []

    if (candidate.id === affectedTruck.id) {
      rejectionReasons.push('The affected truck is excluded from rescue candidates.')
    }
    if (candidate.status !== 'AVAILABLE') {
      rejectionReasons.push(`Truck status is ${candidate.status}; only AVAILABLE trucks are eligible.`)
    }

    const compatibleUnits = affectedUnits.filter((unit) =>
      zonesCoverRange(candidate.temperatureZones, {
        requiredMinTemp: unit.requiredMinTemp,
        requiredMaxTemp: unit.requiredMaxTemp,
      }),
    )
    if (candidate.id !== affectedTruck.id && compatibleUnits.length === 0) {
      rejectionReasons.push('Temperature range is incompatible with the affected cargo.')
    } else if (candidate.id !== affectedTruck.id) {
      reasons.push('Temperature range is compatible with the affected cargo.')
    }

    if (candidate.availablePallets <= 0) {
      rejectionReasons.push('No remaining pallet capacity is available.')
    }

    const routeEvaluation = evaluateRoutePolicy(affectedTruck, candidate)
    if (!routeEvaluation.compatible) {
      rejectionReasons.push('Route is incompatible with the affected truck.')
    }

    if (rejectionReasons.length > 0) {
      rejectedCandidates.push({
        truckId: candidate.id,
        truckNumber: candidate.truckNumber,
        reasons: rejectionReasons,
      })
      continue
    }

    let distanceScore = NEUTRAL_FACTOR_SCORE
    let etaScore = NEUTRAL_FACTOR_SCORE
    if (hasCoordinates(affectedTruck) && hasCoordinates(candidate)) {
      const distanceKm = haversineKm(affectedTruck, candidate)
      const etaMinutes = (distanceKm / AVERAGE_SPEED_KMH) * 60
      distanceScore = roundScore(clamp(100 - (distanceKm / DISTANCE_DECAY_KM) * 100))
      etaScore = roundScore(clamp(100 - (etaMinutes / ETA_DECAY_MINUTES) * 100))
    } else {
      addLimitation(
        `Location data is missing for ${candidate.truckNumber}; distance and ETA use the neutral ${NEUTRAL_FACTOR_SCORE} score.`,
      )
    }

    const routeCompatibilityScore = routeEvaluation.neutral ? NEUTRAL_FACTOR_SCORE : 100
    if (routeEvaluation.neutral) {
      addLimitation(
        `Route data is missing for ${candidate.truckNumber}; route compatibility uses the neutral ${NEUTRAL_FACTOR_SCORE} score.`,
      )
    } else {
      reasons.push('Route matches the affected truck.')
    }

    const capacityFitScore =
      totalAffectedPallets > 0 ? roundScore(clamp((candidate.availablePallets / totalAffectedPallets) * 100)) : 100
    reasons.push(`${candidate.availablePallets} pallet slots are available.`)

    const score = roundScore(
      (distanceScore * PLANNER_WEIGHTS.distance +
        etaScore * PLANNER_WEIGHTS.eta +
        capacityFitScore * PLANNER_WEIGHTS.capacityFit +
        routeCompatibilityScore * PLANNER_WEIGHTS.routeCompatibility) /
        100,
    )

    scoredCandidates.push({
      truck: candidate,
      score,
      scoreBreakdown: {
        distance: distanceScore,
        eta: etaScore,
        capacityFit: capacityFitScore,
        routeCompatibility: routeCompatibilityScore,
      },
      reasons,
    })
  }

  scoredCandidates.sort(
    (a, b) =>
      b.score - a.score ||
      b.truck.availablePallets - a.truck.availablePallets ||
      compareStableStrings(a.truck.id, b.truck.id),
  )

  const remainingCapacity = new Map(scoredCandidates.map((entry) => [entry.truck.id, entry.truck.availablePallets]))
  const proposedPallets = new Map<string, number>(scoredCandidates.map((entry) => [entry.truck.id, 0]))
  const allocations: RescuePlanDraft['allocations'] = []
  let uncoveredPallets = 0

  for (const unit of affectedUnits) {
    let remainingForUnit = unit.palletCount
    for (const entry of scoredCandidates) {
      if (remainingForUnit <= 0) break
      const compatible = zonesCoverRange(entry.truck.temperatureZones, {
        requiredMinTemp: unit.requiredMinTemp,
        requiredMaxTemp: unit.requiredMaxTemp,
      })
      if (!compatible) continue
      const capacity = remainingCapacity.get(entry.truck.id) ?? 0
      if (capacity <= 0) continue
      const take = Math.min(capacity, remainingForUnit)
      allocations.push({
        truckId: entry.truck.id,
        shipmentId: unit.shipmentId,
        palletCount: take,
        sourceAllocationId: unit.sourceAllocationId,
      })
      remainingCapacity.set(entry.truck.id, capacity - take)
      proposedPallets.set(entry.truck.id, (proposedPallets.get(entry.truck.id) ?? 0) + take)
      remainingForUnit -= take
    }
    if (remainingForUnit > 0) {
      uncoveredPallets += remainingForUnit
    }
  }

  const coveredPallets = totalAffectedPallets - uncoveredPallets
  const complete = uncoveredPallets === 0
  if (!complete) {
    addLimitation(
      `Incomplete rescue: only ${coveredPallets} of ${totalAffectedPallets} affected pallets can be covered.`,
    )
  }

  const candidates: RescueCandidate[] = scoredCandidates.map((entry) => ({
    truckId: entry.truck.id,
    truckNumber: entry.truck.truckNumber,
    eligible: true,
    proposedPallets: proposedPallets.get(entry.truck.id) ?? 0,
    score: entry.score,
    scoreBreakdown: entry.scoreBreakdown,
    reasons: entry.reasons,
  }))

  return {
    complete,
    totalAffectedPallets,
    coveredPallets,
    candidates,
    rejectedCandidates,
    limitations,
    affectedShipments: buildAffectedShipments(affectedUnits),
    allocations,
  }
}
