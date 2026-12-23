import { http, type PaginationMeta } from '@/services/http'
import type { AuditListResult, AuditLog, AuditQuery } from './audit.types'

export function listAuditLogs(query: AuditQuery = {}): Promise<AuditListResult> {
  return http.getWithMeta<AuditLog[], PaginationMeta>('/v1/audit-logs', { params: query })
}
