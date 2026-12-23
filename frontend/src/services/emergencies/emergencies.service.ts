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
  return http.post<Emergency>('/disruptions', payload, {
    headers: { 'Idempotency-Key': idempotencyKey },
  })
}

export function listEmergencies(query: EmergencyQuery = {}): Promise<EmergencyListResult> {
  return http.getWithMeta<Emergency[], PaginationMeta>('/disruptions', { params: query })
}

export function getEmergency(emergencyId: string): Promise<EmergencyDetail> {
  return http.get<EmergencyDetail>(`/disruptions/${emergencyId}`)
}

export function updateEmergency(emergencyId: string, payload: UpdateEmergencyPayload): Promise<EmergencyDetail> {
  return http.patch<EmergencyDetail>(`/disruptions/${emergencyId}`, payload)
}

export function deleteEmergency(emergencyId: string): Promise<DeleteResult> {
  return http.delete<DeleteResult>(`/disruptions/${emergencyId}`)
}
