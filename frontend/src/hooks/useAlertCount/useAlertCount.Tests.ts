import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAlertStore } from '@/store/alerts'
import { useAlertCount } from './useAlertCount'

describe('useAlertCount', () => {
  beforeEach(() => {
    useAlertStore.setState({ alertCount: 0 })
  })

  it('reads the alert count from the global store and reacts to updates', () => {
    const { result } = renderHook(() => useAlertCount())
    expect(result.current).toBe(0)

    act(() => {
      useAlertStore.getState().setAlertCount(3)
    })

    expect(result.current).toBe(3)
  })
})
