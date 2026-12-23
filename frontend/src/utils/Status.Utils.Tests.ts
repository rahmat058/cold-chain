import { describe, expect, it } from 'vitest'
import {
  bookingAllocationStatusMeta,
  bookingUrgencyMeta,
  emergencyStatusMeta,
  emergencyTypeLabels,
  rescuePlanStatusMeta,
  truckSlotAllocationTypeLabels,
  truckSlotStatusMeta,
} from './Status.Utils'

describe('status metadata', () => {
  it('uses the danger tone for rejected emergencies and rescue plans', () => {
    expect(emergencyStatusMeta.REJECTED).toEqual({ label: 'Rejected', tone: 'danger' })
    expect(rescuePlanStatusMeta.REJECTED).toEqual({ label: 'Rejected', tone: 'danger' })
  })

  it('labels approved rescue plans and reserved allocations distinctly', () => {
    expect(rescuePlanStatusMeta.APPROVED).toEqual({ label: 'Approved', tone: 'info' })
    expect(rescuePlanStatusMeta.DISPATCHED).toEqual({ label: 'Dispatched', tone: 'success' })
  })

  it('labels the extended disruption types', () => {
    expect(emergencyTypeLabels).toEqual({
      COOLING_FAILURE: 'Cooling failure',
      TEMPERATURE_BREACH: 'Temperature breach',
      BREAKDOWN: 'Breakdown',
      DELAY: 'Delay',
    })
  })

  it('maps truck slot statuses and allocation types to labels and tones', () => {
    expect(truckSlotStatusMeta.AVAILABLE).toEqual({ label: 'Available', tone: 'success' })
    expect(truckSlotStatusMeta.OCCUPIED).toEqual({ label: 'Occupied', tone: 'info' })
    expect(truckSlotStatusMeta.RESERVED).toEqual({ label: 'Reserved', tone: 'warning' })
    expect(truckSlotAllocationTypeLabels).toEqual({ BOOKING: 'Booking', RESCUE: 'Rescue' })
  })

  it('maps booking urgency and allocation statuses to semantic tones', () => {
    expect(bookingUrgencyMeta.CRITICAL.tone).toBe('danger')
    expect(bookingAllocationStatusMeta.ACTIVE).toEqual({ label: 'Active', tone: 'success' })
    expect(bookingAllocationStatusMeta.RELEASED.tone).toBe('neutral')
  })
})
