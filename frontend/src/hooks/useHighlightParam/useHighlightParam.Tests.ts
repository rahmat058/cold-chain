import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSearchParams } from 'next/navigation'
import { useHighlightParam } from './useHighlightParam'

vi.mock('next/navigation', () => ({
  useSearchParams: vi.fn(),
}))

const mockedUseSearchParams = vi.mocked(useSearchParams)

function searchParams(query: string) {
  return new URLSearchParams(query) as unknown as ReturnType<typeof useSearchParams>
}

describe('useHighlightParam', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns the trimmed highlight query parameter', () => {
    mockedUseSearchParams.mockReturnValue(searchParams('highlight=%20truck-1%20'))
    const { result } = renderHook(() => useHighlightParam())
    expect(result.current).toBe('truck-1')
  })

  it('returns null when the parameter is missing or blank', () => {
    mockedUseSearchParams.mockReturnValue(searchParams(''))
    const missing = renderHook(() => useHighlightParam())
    expect(missing.result.current).toBeNull()

    mockedUseSearchParams.mockReturnValue(searchParams('highlight=%20'))
    const blank = renderHook(() => useHighlightParam())
    expect(blank.result.current).toBeNull()
  })
})
