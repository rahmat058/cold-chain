import { z } from 'zod'

export type TruckStatus = 'AVAILABLE' | 'IN_TRANSIT' | 'OUT_OF_SERVICE' | 'MAINTENANCE'

export interface TemperatureZoneInput {
  minTemp: number
  maxTemp: number
}

export interface CreateTruckInput {
  truckNumber: string
  totalCapacity: number
  status?: TruckStatus
  origin?: string | null
  destination?: string | null
  latitude?: number | null
  longitude?: number | null
  temperatureZones: TemperatureZoneInput[]
}

export interface UpdateTruckInput {
  truckNumber?: string
  totalCapacity?: number
  status?: TruckStatus
  origin?: string | null
  destination?: string | null
  latitude?: number | null
  longitude?: number | null
  temperatureZones?: TemperatureZoneInput[]
}

export interface TruckListFilters {
  status?: TruckStatus
  search?: string
  page: number
  limit: number
}

export interface TruckDto {
  id: string
  truckNumber: string
  status: TruckStatus
  totalCapacity: number
  allocatedPallets: number
  availablePallets: number
  temperatureZones: TemperatureZoneInput[]
  origin: string | null
  destination: string | null
  latitude: number | null
  longitude: number | null
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
}

export interface TruckListResult {
  data: TruckDto[]
  meta: PaginationMeta
}
