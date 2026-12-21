import type { DeleteResult, PaginationMeta } from '@/services/http'

export type { DeleteResult }

export type TruckStatus = 'AVAILABLE' | 'IN_TRANSIT' | 'OUT_OF_SERVICE' | 'MAINTENANCE'

export interface TemperatureZone {
  minTemp: number
  maxTemp: number
}

export interface Truck {
  id: string
  truckNumber: string
  status: TruckStatus
  totalCapacity: number
  allocatedPallets: number
  availablePallets: number
  temperatureZones: TemperatureZone[]
  origin: string | null
  destination: string | null
  latitude: number | null
  longitude: number | null
}

export interface TruckQuery {
  status?: TruckStatus
  search?: string
  page?: number
  limit?: number
}

export interface CreateTruckPayload {
  truckNumber: string
  totalCapacity: number
  status?: TruckStatus
  origin?: string | null
  destination?: string | null
  latitude?: number | null
  longitude?: number | null
  temperatureZones: TemperatureZone[]
}

export interface UpdateTruckPayload {
  truckNumber?: string
  totalCapacity?: number
  status?: TruckStatus
  origin?: string | null
  destination?: string | null
  latitude?: number | null
  longitude?: number | null
  temperatureZones?: TemperatureZone[]
}

export interface TruckListResult {
  data: Truck[]
  meta: PaginationMeta
}
