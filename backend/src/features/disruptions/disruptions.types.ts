import type { EmergencyDetailDto, EmergencyDto, EmergencyListResult } from '../emergencies/emergencies.types.js'
import type {
  ApproveRescuePlanV1Dto,
  ExecuteRescuePlanV1Dto,
  RejectRescuePlanV1Dto,
  RescuePlanDetailDto,
  RescuePlanGenerationDto,
} from '../rescue/rescue.types.js'

export type DisruptionDto = EmergencyDto
export type DisruptionDetailDto = EmergencyDetailDto
export type DisruptionListResult = EmergencyListResult
export type DisruptionRescuePlanGenerationDto = RescuePlanGenerationDto
export type DisruptionRescuePlanDetailDto = RescuePlanDetailDto
export type DisruptionRescueDecisionDto = ApproveRescuePlanV1Dto | ExecuteRescuePlanV1Dto
export type DisruptionRescueRejectDto = RejectRescuePlanV1Dto
