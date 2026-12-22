import { describe, expect, it } from 'vitest'
import { emergencyStatusMeta, rescuePlanStatusMeta } from './Status.Utils'

describe('status metadata', () => {
  it('uses the danger tone for rejected emergencies and rescue plans', () => {
    expect(emergencyStatusMeta.REJECTED).toEqual({ label: 'Rejected', tone: 'danger' })
    expect(rescuePlanStatusMeta.REJECTED).toEqual({ label: 'Rejected', tone: 'danger' })
  })
})
