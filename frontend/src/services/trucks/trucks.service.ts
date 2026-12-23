import { http, type DeleteResult, type PaginationMeta } from '@/services/http'
import type {
  CreateTruckPayload,
  TelemetryPayload,
  TelemetryResult,
  Truck,
  TruckListResult,
  TruckQuery,
  TruckSlots,
  UpdateTruckPayload,
} from './trucks.types'

export function listTrucks(query: TruckQuery = {}): Promise<TruckListResult> {
  return http.getWithMeta<Truck[], PaginationMeta>('/trucks', { params: query })
}

export function getTruck(truckId: string): Promise<Truck> {
  return http.get<Truck>(`/trucks/${truckId}`)
}

export function getTruckSlots(truckId: string): Promise<TruckSlots> {
  return http.get<TruckSlots>(`/trucks/${truckId}/slots`)
}

export function createTruck(payload: CreateTruckPayload): Promise<Truck> {
  return http.post<Truck>('/trucks', payload)
}

export function updateTruck(truckId: string, payload: UpdateTruckPayload): Promise<Truck> {
  return http.patch<Truck>(`/trucks/${truckId}`, payload)
}

export function submitTelemetry(
  truckId: string,
  payload: TelemetryPayload,
  idempotencyKey: string,
): Promise<TelemetryResult> {
  return http.post<TelemetryResult>(`/trucks/${truckId}/telemetry`, payload, {
    headers: { 'Idempotency-Key': idempotencyKey },
  })
}

export function deleteTruck(truckId: string): Promise<DeleteResult> {
  return http.delete<DeleteResult>(`/trucks/${truckId}`)
}
