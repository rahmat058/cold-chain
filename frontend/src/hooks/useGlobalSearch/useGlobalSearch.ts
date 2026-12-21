import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useCommandPalette } from '@/hooks/useCommandPalette'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { searchGlobal, type SearchEntityType, type SearchResult } from '@/services/search'

export const GLOBAL_SEARCH_DEBOUNCE_MS = 250

const SEARCH_GROUP_DEFINITIONS: ReadonlyArray<{ entityType: SearchEntityType; label: string }> = [
  { entityType: 'TRUCK', label: 'Trucks' },
  { entityType: 'BOOKING', label: 'Bookings' },
  { entityType: 'EMERGENCY', label: 'Emergencies' },
  { entityType: 'RESCUE_PLAN', label: 'Rescue plans' },
  { entityType: 'LOCATION', label: 'Locations' },
]

const EMPTY_RESULTS: SearchResult[] = []

export interface GlobalSearchResultItem extends SearchResult {
  href: string
}

export interface GlobalSearchGroup {
  entityType: SearchEntityType
  label: string
  results: GlobalSearchResultItem[]
}

export function buildSearchResultHref(result: SearchResult): string {
  switch (result.entityType) {
    case 'TRUCK':
      return `/trucks?search=${encodeURIComponent(result.reference ?? result.title)}&highlight=${result.id}`
    case 'BOOKING':
      return `/bookings?shipmentReference=${encodeURIComponent(result.reference ?? result.title)}&highlight=${result.id}`
    case 'EMERGENCY':
      return `/emergencies/${result.id}?highlight=${result.id}`
    case 'RESCUE_PLAN':
      return `/rescue-plans/${result.id}?highlight=${result.id}`
    case 'LOCATION':
      return `/trucks?search=${encodeURIComponent(result.title)}`
  }
}

function groupResults(results: SearchResult[]): GlobalSearchGroup[] {
  return SEARCH_GROUP_DEFINITIONS.map(({ entityType, label }) => ({
    entityType,
    label,
    results: results
      .filter((result) => result.entityType === entityType)
      .map((result) => ({ ...result, href: buildSearchResultHref(result) })),
  })).filter((group) => group.results.length > 0)
}

export function useGlobalSearch() {
  const router = useRouter()
  const { isOpen, openPalette, closePalette, togglePalette } = useCommandPalette()
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query, GLOBAL_SEARCH_DEBOUNCE_MS)
  const term = debouncedQuery.trim()

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setQuery('')
        togglePalette()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [togglePalette])

  const openSearch = () => {
    setQuery('')
    openPalette()
  }

  const closeSearch = () => {
    setQuery('')
    closePalette()
  }

  const searchQuery = useQuery({
    queryKey: ['search', term],
    queryFn: () => searchGlobal(term),
    enabled: isOpen && term.length > 0,
    retry: false,
  })

  const trimmedQuery = query.trim()
  const isSearchActive = isOpen && term.length > 0
  const isDebouncing = isOpen && trimmedQuery.length > 0 && trimmedQuery !== term
  const results = isSearchActive ? (searchQuery.data?.results ?? EMPTY_RESULTS) : EMPTY_RESULTS
  const groups = useMemo(() => groupResults(results), [results])
  const isLoading = isOpen && (isDebouncing || (term.length > 0 && (searchQuery.isPending || searchQuery.isFetching)))
  const isError = isSearchActive && searchQuery.isError
  const error = isError
    ? searchQuery.error instanceof Error
      ? searchQuery.error.message
      : 'Unable to search right now.'
    : null

  const navigateTo = (href: string) => {
    closeSearch()
    router.push(href)
  }

  const selectResult = (result: GlobalSearchResultItem) => {
    navigateTo(result.href)
  }

  const retry = () => {
    void searchQuery.refetch()
  }

  return {
    isOpen,
    openPalette: openSearch,
    closePalette: closeSearch,
    togglePalette,
    query,
    setQuery,
    results,
    groups,
    isLoading,
    isError,
    error,
    navigateTo,
    selectResult,
    retry,
  }
}
