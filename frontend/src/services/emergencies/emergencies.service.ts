import { http, type DeleteResult, type PaginationMeta } from '@/services/http'
import type {
  CreateEmergencyPayload,
  Emergency,
  EmergencyDetail,
  EmergencyListResult,
  EmergencyQuery,
  UpdateEmergencyPayload,
} from './emergencies.types'

export function createEmergency(payload: CreateEmergencyPayload, idempotencyKey: string): Promise<Emergency> {
  return http.post<Emergency>('/emergencies', payload, {
    headers: { 'Idempotency-Key': idempotencyKey },
  })
}

export function listEmergencies(query: EmergencyQuery = {}): Promise<EmergencyListResult> {
  return http.getWithMeta<Emergency[], PaginationMeta>('/emergencies', { params: query })
}

export function getEmergency(emergencyId: string): Promise<EmergencyDetail> {
  return http.get<EmergencyDetail>(`/emergencies/${emergencyId}`)
}

export function updateEmergency(emergencyId: string, payload: UpdateEmergencyPayload): Promise<EmergencyDetail> {
  return http.patch<EmergencyDetail>(`/emergencies/${emergencyId}`, payload)
}

export function deleteEmergency(emergencyId: string): Promise<DeleteResult> {
  return http.delete<DeleteResult>(`/emergencies/${emergencyId}`)
}
