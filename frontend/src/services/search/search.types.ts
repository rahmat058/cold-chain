export type SearchEntityType = 'TRUCK' | 'BOOKING' | 'EMERGENCY' | 'RESCUE_PLAN' | 'LOCATION'

export interface SearchResult {
  id: string
  entityType: SearchEntityType
  title: string
  subtitle: string
  reference: string | null
  matchedField: string | null
}

export interface GlobalSearchResponse {
  query: string
  results: SearchResult[]
}
