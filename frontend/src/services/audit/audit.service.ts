import { http, type PaginationMeta } from '@/services/http'
import type { AuditListResult, AuditLog, AuditQuery } from './audit.types'

export function listAuditLogs(query: AuditQuery = {}): Promise<AuditListResult> {
  return http.getWithMeta<AuditLog[], PaginationMeta>('/audit-logs', { params: query })
}
