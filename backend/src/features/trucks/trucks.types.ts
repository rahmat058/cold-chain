import type { HubDto } from '../hubs/hubs.types.js'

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
  expectedVersion?: number
}

export interface TruckListFilters {
  status?: TruckStatus
  search?: string
  page: number
  limit: number
}

export interface TemperatureBoundsDto {
  minTemp: number
  maxTemp: number
}

export interface TruckDto {
  id: string
  truckNumber: string
  status: TruckStatus
  version: number
  totalCapacity: number
  allocatedPallets: number
  availablePallets: number
  temperatureZones: TemperatureZoneInput[]
  temperatureBounds: TemperatureBoundsDto | null
  origin: string | null
  destination: string | null
  originHub: HubDto | null
  destinationHub: HubDto | null
  latitude: number | null
  longitude: number | null
}

export type TruckSlotStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED'
export type TruckSlotAllocationType = 'BOOKING' | 'RESCUE'

export interface TruckSlotDto {
  id: string
  slotNumber: number
  status: TruckSlotStatus
  shipmentId: string | null
  shipmentReference: string | null
  allocationId: string | null
  allocationType: TruckSlotAllocationType | null
}

export interface TruckSlotsDto {
  truckId: string
  totalCapacity: number
  allocatedPallets: number
  availablePallets: number
  slots: TruckSlotDto[]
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
