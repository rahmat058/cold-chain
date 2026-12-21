import { http } from '@/services/http'
import type { GlobalSearchResponse } from './search.types'

export function searchGlobal(q: string): Promise<GlobalSearchResponse> {
  return http.get<GlobalSearchResponse>('/search', { params: { q } })
}
