import type {
  LegacyRescuePlanDetailDto,
  LegacyRescuePlanGenerationDto,
  RescuePlanDetailDto,
  RescuePlanGenerationDto,
} from './rescue.types.js'

export const toLegacyRescuePlanGeneration = (dto: RescuePlanGenerationDto): LegacyRescuePlanGenerationDto => {
  const { disruptionId: _disruptionId, revision, ...rest } = dto
  return { ...rest, version: revision }
}

export const toLegacyRescuePlanDetail = (dto: RescuePlanDetailDto): LegacyRescuePlanDetailDto => {
  const { disruptionId, revision, ...rest } = dto
  return { ...rest, emergencyId: disruptionId, version: revision }
}
