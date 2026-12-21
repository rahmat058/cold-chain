import { http, type DeleteResult } from '@/services/http'
import type {
  ApprovePlanPayload,
  ApprovePlanResult,
  PlannerStrategy,
  RejectPlanPayload,
  RejectPlanResult,
  RescuePlanDetail,
  RescuePlanGeneration,
} from './rescue.types'

export function generatePlan(
  emergencyId: string,
  strategy: PlannerStrategy = 'BALANCED',
): Promise<RescuePlanGeneration> {
  return http.post<RescuePlanGeneration>(`/emergencies/${emergencyId}/plan`, { strategy })
}

export function listPlans(emergencyId: string): Promise<RescuePlanDetail[]> {
  return http.get<RescuePlanDetail[]>(`/emergencies/${emergencyId}/plans`)
}

export function getPlan(rescuePlanId: string): Promise<RescuePlanDetail> {
  return http.get<RescuePlanDetail>(`/rescue-plans/${rescuePlanId}`)
}

export function approvePlan(rescuePlanId: string, payload: ApprovePlanPayload): Promise<ApprovePlanResult> {
  return http.post<ApprovePlanResult>(`/rescue-plans/${rescuePlanId}/approve`, payload)
}

export function rejectPlan(rescuePlanId: string, payload: RejectPlanPayload): Promise<RejectPlanResult> {
  return http.post<RejectPlanResult>(`/rescue-plans/${rescuePlanId}/reject`, payload)
}

export function deletePlan(rescuePlanId: string): Promise<DeleteResult> {
  return http.delete<DeleteResult>(`/rescue-plans/${rescuePlanId}`)
}
