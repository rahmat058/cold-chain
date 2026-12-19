import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDebouncedValue } from './useDebouncedValue'

describe('useDebouncedValue', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('updates only after the delay has elapsed', () => {
    vi.useFakeTimers()
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), {
      initialProps: { value: 'truck' },
    })

    expect(result.current).toBe('truck')

    rerender({ value: 'truck-0' })
    act(() => {
      vi.advanceTimersByTime(299)
    })
    expect(result.current).toBe('truck')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe('truck-0')
  })

  it('restarts the timer on rapid value changes', () => {
    vi.useFakeTimers()
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), {
      initialProps: { value: '' },
    })

    rerender({ value: 'T' })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    rerender({ value: 'TR' })
    act(() => {
      vi.advanceTimersByTime(299)
    })
    expect(result.current).toBe('')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe('TR')
  })
})
