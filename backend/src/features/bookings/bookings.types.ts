import type { HubDto } from '../hubs/hubs.types.js'

export type Urgency = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type BookingStatus = 'CONFIRMED' | 'CANCELLED' | 'DISRUPTED' | 'COMPLETED'
export type AllocationStatus = 'ACTIVE' | 'RELEASED' | 'TRANSFERRED'
export type ShipmentStatus = 'DRAFT' | 'BOOKED' | 'DISRUPTED' | 'COMPLETED' | 'CANCELLED'

export interface ShipmentInput {
  reference: string
  palletCount: number
  requiredMinTemp: number
  requiredMaxTemp: number
  origin: string
  destination: string
  urgency?: Urgency
  deliveryBy?: string
}

export interface CreateBookingInput {
  shipment: ShipmentInput
}

export type UpdateBookingInput = CreateBookingInput

export interface BookingListFilters {
  status?: BookingStatus
  shipmentReference?: string
  page: number
  limit: number
}

export interface BookingAllocationDto {
  id: string
  truckId: string
  truckNumber: string
  palletCount: number
  status: AllocationStatus
}

export interface BookingShipmentDto {
  id: string
  reference: string
  palletCount: number
  requiredMinTemp: number
  requiredMaxTemp: number
  origin: string
  destination: string
  originHub: HubDto | null
  destinationHub: HubDto | null
  urgency: Urgency
  status: ShipmentStatus
  deliveryBy: string | null
  spoilageDeadline: string | null
}

export interface BookingDto {
  bookingId: string
  shipmentId: string
  status: BookingStatus
  createdAt: string
  updatedAt: string
  shipment: BookingShipmentDto
  allocations: BookingAllocationDto[]
  totalAllocated: number
}

export interface BookingCreationAllocationDto {
  truckId: string
  truckNumber: string
  palletCount: number
}

export interface BookingCreationDto {
  bookingId: string
  shipmentId: string
  status: 'CONFIRMED'
  allocations: BookingCreationAllocationDto[]
  totalAllocated: number
}

export interface BookingListResult {
  data: BookingDto[]
  meta: {
    page: number
    limit: number
    total: number
  }
}

export interface BookingExecutionOptions {
  skipConfirmationEmail?: boolean
}

export interface BookingExecutionResult {
  response: BookingCreationDto
  created: boolean
}
