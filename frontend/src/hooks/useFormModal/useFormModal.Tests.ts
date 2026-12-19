import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useFormModal } from './useFormModal'

describe('useFormModal', () => {
  it('opens with a fresh form version and closes cleanly', () => {
    const { result } = renderHook(() => useFormModal())
    expect(result.current.isOpen).toBe(false)
    expect(result.current.formVersion).toBe(0)

    act(() => result.current.open())
    expect(result.current.isOpen).toBe(true)
    expect(result.current.formVersion).toBe(1)

    act(() => result.current.close())
    expect(result.current.isOpen).toBe(false)

    act(() => result.current.open())
    expect(result.current.formVersion).toBe(2)
  })

  it('resets the form version without changing the open state', () => {
    const { result } = renderHook(() => useFormModal())
    act(() => result.current.open())

    act(() => result.current.resetForm())
    expect(result.current.formVersion).toBe(2)
    expect(result.current.isOpen).toBe(true)
  })
})
