import { http, type DeleteResult } from '@/services/http'
import type {
  ApprovePlanPayload,
  ApprovePlanResult,
  ExecutePlanPayload,
  ExecutePlanResult,
  PlannerStrategy,
  RejectPlanPayload,
  RejectPlanResult,
  RescuePlanDetail,
  RescuePlanGeneration,
} from './rescue.types'

export function generatePlan(
  disruptionId: string,
  strategy: PlannerStrategy = 'BALANCED',
): Promise<RescuePlanGeneration> {
  return http.post<RescuePlanGeneration>(`/v1/disruptions/${disruptionId}/rescue-plans/generate`, { strategy })
}

export function listPlans(disruptionId: string): Promise<RescuePlanDetail[]> {
  return http.get<RescuePlanDetail[]>(`/v1/disruptions/${disruptionId}/rescue-plans`)
}

export function getPlan(rescuePlanId: string): Promise<RescuePlanDetail> {
  return http.get<RescuePlanDetail>(`/v1/rescue-plans/${rescuePlanId}`)
}

export function approvePlan(rescuePlanId: string, payload: ApprovePlanPayload): Promise<ApprovePlanResult> {
  return http.post<ApprovePlanResult>(`/v1/rescue-plans/${rescuePlanId}/approve`, payload)
}

export function executePlan(rescuePlanId: string, payload: ExecutePlanPayload): Promise<ExecutePlanResult> {
  return http.post<ExecutePlanResult>(`/v1/rescue-plans/${rescuePlanId}/execute`, payload)
}

export function rejectPlan(rescuePlanId: string, payload: RejectPlanPayload): Promise<RejectPlanResult> {
  return http.post<RejectPlanResult>(`/v1/rescue-plans/${rescuePlanId}/reject`, payload)
}

export function deletePlan(rescuePlanId: string): Promise<DeleteResult> {
  return http.delete<DeleteResult>(`/v1/rescue-plans/${rescuePlanId}`)
}
