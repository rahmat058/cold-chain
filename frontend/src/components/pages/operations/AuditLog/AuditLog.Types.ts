export interface AuditFilterDraft {
  entityType: string
  entityId: string
  action: string
  from: string
  to: string
}

export interface AuditFilterQuery {
  entityType?: string
  entityId?: string
  action?: string
  from?: string
  to?: string
}
