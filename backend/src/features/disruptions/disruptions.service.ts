import * as emergenciesService from '../emergencies/emergencies.service.js'
import type {
  CreateEmergencyInput,
  EmergencyListFilters,
  UpdateEmergencyInput,
} from '../emergencies/emergencies.types.js'
import * as rescueService from '../rescue/rescue.service.js'
import type {
  ApproveRescuePlanInput,
  ExecuteRescuePlanInput,
  RejectRescuePlanInput,
  RescuePlanGenerationInput,
} from '../rescue/rescue.types.js'
import type {
  DisruptionDetailDto,
  DisruptionDto,
  DisruptionListResult,
  DisruptionRescuePlanDetailDto,
  DisruptionRescuePlanGenerationDto,
  DisruptionRescueDecisionDto,
  DisruptionRescueRejectDto,
} from './disruptions.types.js'

export const listDisruptions = async (filters: EmergencyListFilters): Promise<DisruptionListResult> =>
  emergenciesService.listEmergencies(filters)

export const getDisruption = async (disruptionId: string): Promise<DisruptionDetailDto> =>
  emergenciesService.getEmergency(disruptionId)

export const createDisruption = async (input: CreateEmergencyInput, idempotencyKey: string): Promise<DisruptionDto> =>
  emergenciesService.createEmergency(input, idempotencyKey)

export const updateDisruption = async (
  disruptionId: string,
  input: UpdateEmergencyInput,
): Promise<DisruptionDetailDto> => emergenciesService.updateEmergency(disruptionId, input)

export const deleteDisruption = async (disruptionId: string): Promise<{ id: string }> =>
  emergenciesService.deleteEmergency(disruptionId)

export const generateRescuePlan = async (
  disruptionId: string,
  input: RescuePlanGenerationInput,
): Promise<DisruptionRescuePlanGenerationDto> => rescueService.generatePlan(disruptionId, input)

export const listRescuePlans = async (disruptionId: string): Promise<DisruptionRescuePlanDetailDto[]> =>
  rescueService.listPlans(disruptionId)

export const getRescuePlan = async (rescuePlanId: string): Promise<DisruptionRescuePlanDetailDto> =>
  rescueService.getPlan(rescuePlanId)

export const deleteRescuePlan = async (rescuePlanId: string): Promise<{ id: string }> =>
  rescueService.deletePlan(rescuePlanId)

export const approveRescuePlan = async (
  rescuePlanId: string,
  input: ApproveRescuePlanInput,
): Promise<DisruptionRescueDecisionDto> => rescueService.approvePlan(rescuePlanId, input)

export const executeRescuePlan = async (
  rescuePlanId: string,
  input: ExecuteRescuePlanInput,
): Promise<DisruptionRescueDecisionDto> => rescueService.executePlan(rescuePlanId, input)

export const rejectRescuePlan = async (
  rescuePlanId: string,
  input: RejectRescuePlanInput,
): Promise<DisruptionRescueRejectDto> => rescueService.rejectPlan(rescuePlanId, input)
