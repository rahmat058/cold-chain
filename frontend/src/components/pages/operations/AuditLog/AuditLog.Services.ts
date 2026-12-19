import { z } from 'zod'
import type { AuditFilterDraft, AuditFilterQuery } from './AuditLog.Types'

export const auditFilterFormSchema: z.ZodType<AuditFilterDraft> = z
  .object({
    entityType: z.string().trim().max(100, 'Entity type is too long.'),
    entityId: z
      .string()
      .trim()
      .refine((value) => value === '' || z.string().uuid().safeParse(value).success, 'Entity ID must be a valid UUID.'),
    action: z.string().trim().max(100, 'Action is too long.'),
    from: z
      .string()
      .refine((value) => value.trim() === '' || !Number.isNaN(new Date(value).getTime()), 'Enter a valid start time.'),
    to: z
      .string()
      .refine((value) => value.trim() === '' || !Number.isNaN(new Date(value).getTime()), 'Enter a valid end time.'),
  })
  .superRefine((value, context) => {
    const from = value.from.trim()
    const to = value.to.trim()
    if (!from || !to) return
    const fromTime = new Date(from).getTime()
    const toTime = new Date(to).getTime()
    if (Number.isNaN(fromTime) || Number.isNaN(toTime)) return
    if (fromTime > toTime) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'From time must be before To time.',
        path: ['to'],
      })
    }
  })

export type AuditFilterParseResult =
  { success: true; query: AuditFilterQuery } | { success: false; errors: Record<string, string> }

export function toAuditFilterQuery(draft: AuditFilterDraft): AuditFilterQuery {
  const query: AuditFilterQuery = {}
  const entityType = draft.entityType.trim()
  const entityId = draft.entityId.trim()
  const action = draft.action.trim()
  const from = draft.from.trim()
  const to = draft.to.trim()

  if (entityType) query.entityType = entityType
  if (entityId) query.entityId = entityId
  if (action) query.action = action
  if (from) query.from = new Date(from).toISOString()
  if (to) query.to = new Date(to).toISOString()
  return query
}

export function parseAuditFilters(draft: AuditFilterDraft): AuditFilterParseResult {
  const result = auditFilterFormSchema.safeParse(draft)
  if (result.success) {
    return { success: true, query: toAuditFilterQuery(result.data) }
  }

  const errors: Record<string, string> = {}
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? 'form')
    if (!errors[key]) errors[key] = issue.message
  }
  return { success: false, errors }
}

export function emptyAuditFilters(): AuditFilterDraft {
  return { entityType: '', entityId: '', action: '', from: '', to: '' }
}

export type AuditActionTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

export function auditActionTone(action: string): AuditActionTone {
  if (
    action.includes('CONFLICT') ||
    action.includes('FAILED') ||
    action.endsWith('_CANCELLED') ||
    action.endsWith('_REJECTED') ||
    action.endsWith('_RELEASED')
  ) {
    return 'danger'
  }
  if (action.includes('STATUS_CHANGED')) return 'warning'
  if (action.endsWith('_UPDATED') || action.endsWith('_TRANSFERRED')) return 'info'
  if (
    action.endsWith('_CREATED') ||
    action.includes('APPROVED') ||
    action.includes('GENERATED') ||
    action.includes('DISPATCHED')
  ) {
    return 'success'
  }
  return 'neutral'
}

export function summarizeMetadata(metadata: Record<string, unknown> | null): string {
  if (!metadata) return '—'
  try {
    return JSON.stringify(metadata)
  } catch {
    return '—'
  }
}
