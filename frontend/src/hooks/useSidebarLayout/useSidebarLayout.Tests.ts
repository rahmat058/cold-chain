import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useSidebarLayout } from './useSidebarLayout'

describe('useSidebarLayout', () => {
  it('opens and closes the mobile sidebar', () => {
    const { result } = renderHook(() => useSidebarLayout())
    expect(result.current.isMobileSidebarOpen).toBe(false)

    act(() => result.current.openMobileSidebar())
    expect(result.current.isMobileSidebarOpen).toBe(true)

    act(() => result.current.closeMobileSidebar())
    expect(result.current.isMobileSidebarOpen).toBe(false)
  })

  it('toggles the desktop sidebar collapsed state', () => {
    const { result } = renderHook(() => useSidebarLayout())
    expect(result.current.isSidebarCollapsed).toBe(false)

    act(() => result.current.toggleSidebarCollapsed())
    expect(result.current.isSidebarCollapsed).toBe(true)

    act(() => result.current.toggleSidebarCollapsed())
    expect(result.current.isSidebarCollapsed).toBe(false)
  })
})
