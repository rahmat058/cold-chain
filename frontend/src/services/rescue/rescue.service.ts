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
  return http.post<RescuePlanGeneration>(`/disruptions/${disruptionId}/rescue-plans/generate`, { strategy })
}

export function listPlans(disruptionId: string): Promise<RescuePlanDetail[]> {
  return http.get<RescuePlanDetail[]>(`/disruptions/${disruptionId}/rescue-plans`)
}

export function getPlan(rescuePlanId: string): Promise<RescuePlanDetail> {
  return http.get<RescuePlanDetail>(`/rescue-plans/${rescuePlanId}`)
}

export function approvePlan(rescuePlanId: string, payload: ApprovePlanPayload): Promise<ApprovePlanResult> {
  return http.post<ApprovePlanResult>(`/rescue-plans/${rescuePlanId}/approve`, payload)
}

export function executePlan(rescuePlanId: string, payload: ExecutePlanPayload): Promise<ExecutePlanResult> {
  return http.post<ExecutePlanResult>(`/rescue-plans/${rescuePlanId}/execute`, payload)
}

export function rejectPlan(rescuePlanId: string, payload: RejectPlanPayload): Promise<RejectPlanResult> {
  return http.post<RejectPlanResult>(`/rescue-plans/${rescuePlanId}/reject`, payload)
}

export function deletePlan(rescuePlanId: string): Promise<DeleteResult> {
  return http.delete<DeleteResult>(`/rescue-plans/${rescuePlanId}`)
}
