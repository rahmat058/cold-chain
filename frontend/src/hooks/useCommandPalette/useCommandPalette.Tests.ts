import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useCommandPaletteStore } from '@/store/commandPalette'
import { useCommandPalette } from './useCommandPalette'

describe('useCommandPalette', () => {
  beforeEach(() => {
    useCommandPaletteStore.setState({ isOpen: false })
  })

  it('exposes the shared palette state and actions', () => {
    const { result } = renderHook(() => useCommandPalette())
    expect(result.current.isOpen).toBe(false)

    act(() => result.current.openPalette())
    expect(result.current.isOpen).toBe(true)

    act(() => result.current.togglePalette())
    expect(result.current.isOpen).toBe(false)

    act(() => result.current.closePalette())
    expect(result.current.isOpen).toBe(false)
  })
})
