import { useSearchParams } from 'next/navigation'

export function useHighlightParam(): string | null {
  const searchParams = useSearchParams()
  const value = searchParams.get('highlight')?.trim()
  return value ? value : null
}
