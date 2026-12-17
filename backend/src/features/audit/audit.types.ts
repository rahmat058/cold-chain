export interface AuditListFilters {
  entityType?: string
  entityId?: string
  action?: string
  from?: string
  to?: string
  page: number
  limit: number
}

export interface AuditEventInput {
  actor: string
  action: string
  entityType: string
  entityId: string
  metadata?: Record<string, unknown>
}

export interface AuditLogDto {
  id: string
  actor: string
  action: string
  entityType: string
  entityId: string
  metadata: Record<string, unknown> | null
  createdAt: string
}

export interface AuditListResult {
  data: AuditLogDto[]
  meta: {
    page: number
    limit: number
    total: number
  }
}
