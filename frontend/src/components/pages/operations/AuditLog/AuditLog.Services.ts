import { z } from 'zod'
import type { AuditFilterDraft, AuditFilterQuery } from './AuditLog.Types'

const auditFilterSchema = z
  .object({
    entityType: z.string().trim().max(100, 'Entity type is too long.').optional(),
    entityId: z.union([z.literal(''), z.string().trim().uuid('Entity ID must be a valid UUID.')]).optional(),
    action: z.string().trim().max(100, 'Action is too long.').optional(),
    from: z.string().optional(),
    to: z.string().optional(),
  })
  .refine(
    (value) => {
      if (!value.from || !value.to) return true
      return new Date(value.from).getTime() <= new Date(value.to).getTime()
    },
    { message: 'From time must be before To time.', path: ['to'] },
  )

export type AuditFilterParseResult =
  { success: true; query: AuditFilterQuery } | { success: false; errors: Record<string, string> }

export function parseAuditFilters(draft: AuditFilterDraft): AuditFilterParseResult {
  const result = auditFilterSchema.safeParse({
    entityType: draft.entityType.trim(),
    entityId: draft.entityId.trim(),
    action: draft.action.trim(),
    from: draft.from.trim(),
    to: draft.to.trim(),
  })

  if (!result.success) {
    const errors: Record<string, string> = {}
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? 'form')
      if (!errors[key]) errors[key] = issue.message
    }
    return { success: false, errors }
  }

  const query: AuditFilterQuery = {}
  if (result.data.entityType) query.entityType = result.data.entityType
  if (result.data.entityId) query.entityId = result.data.entityId
  if (result.data.action) query.action = result.data.action
  if (result.data.from) {
    const fromDate = new Date(result.data.from)
    if (Number.isNaN(fromDate.getTime())) return { success: false, errors: { from: 'Enter a valid start time.' } }
    query.from = fromDate.toISOString()
  }
  if (result.data.to) {
    const toDate = new Date(result.data.to)
    if (Number.isNaN(toDate.getTime())) return { success: false, errors: { to: 'Enter a valid end time.' } }
    query.to = toDate.toISOString()
  }

  return { success: true, query }
}

export function emptyAuditFilters(): AuditFilterDraft {
  return { entityType: '', entityId: '', action: '', from: '', to: '' }
}

export function summarizeMetadata(metadata: Record<string, unknown> | null): string {
  if (!metadata) return '—'
  try {
    return JSON.stringify(metadata)
  } catch {
    return '—'
  }
}
