import { describe, expect, it } from 'vitest'
import {
  bookingAllocationStatusMeta,
  bookingUrgencyMeta,
  emergencyStatusMeta,
  rescuePlanStatusMeta,
} from './Status.Utils'

describe('status metadata', () => {
  it('uses the danger tone for rejected emergencies and rescue plans', () => {
    expect(emergencyStatusMeta.REJECTED).toEqual({ label: 'Rejected', tone: 'danger' })
    expect(rescuePlanStatusMeta.REJECTED).toEqual({ label: 'Rejected', tone: 'danger' })
  })

  it('maps booking urgency and allocation statuses to semantic tones', () => {
    expect(bookingUrgencyMeta.CRITICAL.tone).toBe('danger')
    expect(bookingAllocationStatusMeta.ACTIVE).toEqual({ label: 'Active', tone: 'success' })
    expect(bookingAllocationStatusMeta.RELEASED.tone).toBe('neutral')
  })
})
