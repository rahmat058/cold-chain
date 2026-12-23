import type { PaginationMeta } from '@/services/http'
import type { Hub } from '@/services/trucks'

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
  spoilageDeadline?: string
}

export interface CreateBookingPayload {
  shipment: ShipmentInput
}

export interface UpdateBookingPayload {
  shipment: ShipmentInput
}

export interface BookingQuery {
  status?: BookingStatus
  shipmentReference?: string
  page?: number
  limit?: number
}

export interface BookingCreationAllocation {
  truckId: string
  truckNumber: string
  palletCount: number
}

export interface BookingCreation {
  bookingId: string
  shipmentId: string
  status: 'CONFIRMED'
  allocations: BookingCreationAllocation[]
  totalAllocated: number
}

export interface BookingShipment {
  id: string
  reference: string
  palletCount: number
  requiredMinTemp: number
  requiredMaxTemp: number
  origin: string
  destination: string
  originHub: Hub | null
  destinationHub: Hub | null
  urgency: Urgency
  status: ShipmentStatus
  deliveryBy: string | null
  spoilageDeadline: string | null
}

export interface BookingAllocation {
  id: string
  truckId: string
  truckNumber: string
  palletCount: number
  status: AllocationStatus
}

export interface Booking {
  bookingId: string
  shipmentId: string
  status: BookingStatus
  createdAt: string
  updatedAt: string
  shipment: BookingShipment
  allocations: BookingAllocation[]
  totalAllocated: number
}

export interface BookingListResult {
  data: Booking[]
  meta: PaginationMeta
}
