import type { PaginationMeta } from '@/services/http'

export interface AuditQuery {
  entityType?: string
  entityId?: string
  action?: string
  from?: string
  to?: string
  page?: number
  limit?: number
}

export interface AuditLog {
  id: string
  actor: string
  action: string
  entityType: string
  entityId: string
  metadata: Record<string, unknown> | null
  createdAt: string
}

export interface AuditListResult {
  data: AuditLog[]
  meta: PaginationMeta
}
