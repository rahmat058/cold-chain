import { beforeEach, describe, expect, it } from 'vitest'
import { useAlertStore } from './alerts.store'

describe('alert store', () => {
  beforeEach(() => {
    useAlertStore.setState({ alertCount: 0 })
  })

  it('starts with zero active alerts', () => {
    expect(useAlertStore.getState().alertCount).toBe(0)
  })

  it('stores a positive alert count', () => {
    useAlertStore.getState().setAlertCount(4)
    expect(useAlertStore.getState().alertCount).toBe(4)
  })

  it('clamps negative alert counts to zero', () => {
    useAlertStore.getState().setAlertCount(-2)
    expect(useAlertStore.getState().alertCount).toBe(0)
  })
})
