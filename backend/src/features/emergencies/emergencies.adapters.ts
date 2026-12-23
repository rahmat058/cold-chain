import type {
  EmergencyDetailDto,
  LegacyEmergencyDetailDto,
  LegacyRescuePlanSummaryDto,
  RescuePlanSummaryDto,
} from './emergencies.types.js'

export const toLegacyRescuePlanSummary = (summary: RescuePlanSummaryDto): LegacyRescuePlanSummaryDto => ({
  rescuePlanId: summary.rescuePlanId,
  status: summary.status,
  version: summary.revision,
  plannerVersion: summary.plannerVersion,
  complete: summary.complete,
  createdAt: summary.createdAt,
})

export const toLegacyEmergencyDetail = (detail: EmergencyDetailDto): LegacyEmergencyDetailDto => ({
  ...detail,
  rescuePlans: detail.rescuePlans.map(toLegacyRescuePlanSummary),
})
