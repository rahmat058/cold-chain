'use client'

import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Input } from '@/components/atoms'
import { FormField, StateBlock } from '@/components/molecules'
import { MainLayout } from '@/components/templates'
import { listAuditLogs } from '@/services/audit'
import { formatDateTime, formatShortId } from '@/utils/Format.Utils'
import { emptyAuditFilters, parseAuditFilters, summarizeMetadata } from './AuditLog.Services'
import type { AuditFilterDraft, AuditFilterQuery } from './AuditLog.Types'

const PAGE_LIMIT = 10

export function AuditLog() {
  const [draft, setDraft] = useState<AuditFilterDraft>(emptyAuditFilters())
  const [applied, setApplied] = useState<AuditFilterQuery>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [page, setPage] = useState(1)

  const query = { ...applied, page, limit: PAGE_LIMIT }

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['audit-logs', query],
    queryFn: () => listAuditLogs(query),
    retry: false,
  })

  const updateDraft = (key: keyof AuditFilterDraft, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  const handleApply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = parseAuditFilters(draft)
    if (!parsed.success) {
      setErrors(parsed.errors)
      return
    }
    setErrors({})
    setApplied(parsed.query)
    setPage(1)
  }

  const handleReset = () => {
    setDraft(emptyAuditFilters())
    setErrors({})
    setApplied({})
    setPage(1)
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.meta.total / Math.max(1, data.meta.limit))) : 1

  return (
    <MainLayout active="audit">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Audit log</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Append-only record of truck, booking, emergency, rescue and idempotency events.
          </p>
        </div>

        <form
          onSubmit={handleApply}
          className="space-y-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
          aria-label="Audit log filters"
          noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <FormField label="Entity type" htmlFor="audit-entity-type" error={errors.entityType}>
              <Input
                id="audit-entity-type"
                value={draft.entityType}
                onChange={(event) => updateDraft('entityType', event.target.value)}
                placeholder="TRUCK"
                invalid={Boolean(errors.entityType)}
              />
            </FormField>
            <FormField label="Entity ID" htmlFor="audit-entity-id" error={errors.entityId}>
              <Input
                id="audit-entity-id"
                value={draft.entityId}
                onChange={(event) => updateDraft('entityId', event.target.value)}
                placeholder="UUID"
                invalid={Boolean(errors.entityId)}
              />
            </FormField>
            <FormField label="Action" htmlFor="audit-action" error={errors.action}>
              <Input
                id="audit-action"
                value={draft.action}
                onChange={(event) => updateDraft('action', event.target.value)}
                placeholder="BOOKING_CREATED"
                invalid={Boolean(errors.action)}
              />
            </FormField>
            <FormField label="From" htmlFor="audit-from" error={errors.from}>
              <Input
                id="audit-from"
                type="datetime-local"
                value={draft.from}
                onChange={(event) => updateDraft('from', event.target.value)}
                invalid={Boolean(errors.from)}
              />
            </FormField>
            <FormField label="To" htmlFor="audit-to" error={errors.to}>
              <Input
                id="audit-to"
                type="datetime-local"
                value={draft.to}
                onChange={(event) => updateDraft('to', event.target.value)}
                invalid={Boolean(errors.to)}
              />
            </FormField>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">Apply Filters</Button>
            <Button type="button" variant="secondary" onClick={handleReset}>
              Reset
            </Button>
          </div>
        </form>

        <section
          className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
          aria-label="Audit log entries">
          {isPending ? (
            <StateBlock kind="loading" title="Loading audit logs…" />
          ) : isError ? (
            <StateBlock
              kind="error"
              title={error instanceof Error ? error.message : 'Unable to load audit logs.'}
              onRetry={() => void refetch()}
              retrying={isFetching}
            />
          ) : !data || data.data.length === 0 ? (
            <StateBlock
              kind="empty"
              title="No audit events found"
              description="Adjust the filters or perform an operation to create audit events."
            />
          ) : (
            <>
              <div className="custom-scroll -mx-5 overflow-x-auto px-5">
                <table className="w-full min-w-[900px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                      <th className="pr-3 pb-3">Timestamp</th>
                      <th className="pr-3 pb-3">Actor</th>
                      <th className="pr-3 pb-3">Action</th>
                      <th className="pr-3 pb-3">Entity</th>
                      <th className="pb-3">Metadata</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {data.data.map((entry) => {
                      const summary = summarizeMetadata(entry.metadata)
                      return (
                        <tr key={entry.id} className="transition-colors hover:bg-slate-50/80">
                          <td className="py-3.5 pr-3 whitespace-nowrap text-slate-600">
                            {formatDateTime(entry.createdAt)}
                          </td>
                          <td className="py-3.5 pr-3 font-medium text-text-primary">{entry.actor}</td>
                          <td className="py-3.5 pr-3">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-2xs font-semibold text-slate-700">
                              {entry.action}
                            </span>
                          </td>
                          <td className="py-3.5 pr-3 text-slate-600">
                            <span className="font-semibold text-text-primary">{entry.entityType}</span>{' '}
                            <span className="font-mono text-2xs text-slate-400" title={entry.entityId}>
                              {formatShortId(entry.entityId)}
                            </span>
                          </td>
                          <td className="py-3.5">
                            <code className="block max-w-[260px] truncate text-2xs text-slate-600" title={summary}>
                              {summary}
                            </code>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span>
                  Page {data.meta.page} of {totalPages} · {data.meta.total} events
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}>
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((current) => current + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </MainLayout>
  )
}
