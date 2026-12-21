export type SearchEntityType = 'TRUCK' | 'BOOKING' | 'EMERGENCY' | 'RESCUE_PLAN' | 'LOCATION'

export interface SearchQuery {
  q: string
}

export interface GlobalSearchResultDto {
  id: string
  entityType: SearchEntityType
  title: string
  subtitle: string
  reference: string | null
  matchedField: string | null
}

export interface GlobalSearchResponseDto {
  query: string
  results: GlobalSearchResultDto[]
}
