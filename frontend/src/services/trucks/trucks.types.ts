import type { DeleteResult, PaginationMeta } from '@/services/http'
import type { AffectedShipment, Emergency, Severity } from '@/services/emergencies'

export type { DeleteResult }

export type TruckStatus = 'AVAILABLE' | 'IN_TRANSIT' | 'OUT_OF_SERVICE' | 'MAINTENANCE'

export interface TemperatureZone {
  minTemp: number
  maxTemp: number
}

export interface TemperatureBounds {
  minTemp: number
  maxTemp: number
}

export interface Hub {
  id: string
  code: string
  name: string
  region: string | null
  latitude: number | null
  longitude: number | null
}

export interface Truck {
  id: string
  truckNumber: string
  status: TruckStatus
  version: number
  totalCapacity: number
  allocatedPallets: number
  availablePallets: number
  temperatureZones: TemperatureZone[]
  temperatureBounds: TemperatureBounds | null
  origin: string | null
  destination: string | null
  originHub: Hub | null
  destinationHub: Hub | null
  latitude: number | null
  longitude: number | null
}

export type TruckSlotStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED'
export type TruckSlotAllocationType = 'BOOKING' | 'RESCUE'

export interface TruckSlot {
  id: string
  slotNumber: number
  status: TruckSlotStatus
  shipmentId: string | null
  shipmentReference: string | null
  allocationId: string | null
  allocationType: TruckSlotAllocationType | null
}

export interface TruckSlots {
  truckId: string
  totalCapacity: number
  allocatedPallets: number
  availablePallets: number
  slots: TruckSlot[]
}

export interface TelemetryPayload {
  observedTemp: number
  recordedAt?: string
  source?: string
}

export interface TelemetryResult {
  telemetryId: string
  truckId: string
  observedTemp: number
  recordedAt: string
  breach: boolean
  severity: Severity | null
  truckStatus: TruckStatus
  disruption: Emergency | null
  affectedShipments: AffectedShipment[]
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
  expectedVersion?: number
}

export interface TruckListResult {
  data: Truck[]
  meta: PaginationMeta
}
