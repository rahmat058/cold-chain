export interface ApiEnvelope<T> {
  data: T
  meta?: Record<string, unknown>
}

export interface ApiErrorPayload {
  code: string
  message: string
  details?: unknown
}

export interface ApiErrorBody {
  error: ApiErrorPayload
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
}

export interface PaginatedResult<T, M = PaginationMeta> {
  data: T
  meta: M
}

export interface DeleteResult {
  id: string
}
