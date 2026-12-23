import type { AllocationStatus, BookingStatus, Urgency } from '@/services/bookings'
import type { EmergencyStatus, EmergencyType, Severity } from '@/services/emergencies'
import type { RescueAllocationStatus, RescuePlanStatus } from '@/services/rescue'
import type { TruckSlotAllocationType, TruckSlotStatus, TruckStatus } from '@/services/trucks'

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

export const truckStatusMeta: Record<TruckStatus, { label: string; tone: StatusTone }> = {
  AVAILABLE: { label: 'Available', tone: 'success' },
  IN_TRANSIT: { label: 'In transit', tone: 'info' },
  MAINTENANCE: { label: 'Maintenance', tone: 'warning' },
  OUT_OF_SERVICE: { label: 'Out of service', tone: 'danger' },
}

export const truckSlotStatusMeta: Record<TruckSlotStatus, { label: string; tone: StatusTone }> = {
  AVAILABLE: { label: 'Available', tone: 'success' },
  OCCUPIED: { label: 'Occupied', tone: 'info' },
  RESERVED: { label: 'Reserved', tone: 'warning' },
}

export const truckSlotAllocationTypeLabels: Record<TruckSlotAllocationType, string> = {
  BOOKING: 'Booking',
  RESCUE: 'Rescue',
}

export const bookingStatusMeta: Record<BookingStatus, { label: string; tone: StatusTone }> = {
  CONFIRMED: { label: 'Confirmed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  DISRUPTED: { label: 'Disrupted', tone: 'danger' },
  COMPLETED: { label: 'Completed', tone: 'info' },
}

export const bookingUrgencyMeta: Record<Urgency, { label: string; tone: StatusTone }> = {
  LOW: { label: 'Low', tone: 'neutral' },
  MEDIUM: { label: 'Medium', tone: 'info' },
  HIGH: { label: 'High', tone: 'warning' },
  CRITICAL: { label: 'Critical', tone: 'danger' },
}

export const bookingAllocationStatusMeta: Record<AllocationStatus, { label: string; tone: StatusTone }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  RELEASED: { label: 'Released', tone: 'neutral' },
  TRANSFERRED: { label: 'Transferred', tone: 'info' },
}

export const emergencyStatusMeta: Record<EmergencyStatus, { label: string; tone: StatusTone }> = {
  DETECTED: { label: 'Detected', tone: 'danger' },
  PLANNING: { label: 'Planning', tone: 'warning' },
  PENDING_APPROVAL: { label: 'Pending approval', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'info' },
  DISPATCHED: { label: 'Dispatched', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  FAILED: { label: 'Failed', tone: 'danger' },
}

export const emergencySeverityMeta: Record<Severity, { label: string; tone: StatusTone }> = {
  LOW: { label: 'Low', tone: 'neutral' },
  MEDIUM: { label: 'Medium', tone: 'info' },
  HIGH: { label: 'High', tone: 'warning' },
  CRITICAL: { label: 'Critical', tone: 'danger' },
}

export const emergencyTypeLabels: Record<EmergencyType, string> = {
  COOLING_FAILURE: 'Cooling failure',
  TEMPERATURE_BREACH: 'Temperature breach',
  BREAKDOWN: 'Breakdown',
  DELAY: 'Delay',
}

export const rescuePlanStatusMeta: Record<RescuePlanStatus, { label: string; tone: StatusTone }> = {
  PENDING_APPROVAL: { label: 'Pending approval', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'info' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
  DISPATCHED: { label: 'Dispatched', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'danger' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
}

export const rescueAllocationStatusMeta: Record<RescueAllocationStatus, { label: string; tone: StatusTone }> = {
  PROPOSED: { label: 'Proposed', tone: 'warning' },
  RESERVED: { label: 'Reserved', tone: 'info' },
  DISPATCHED: { label: 'Dispatched', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
}
