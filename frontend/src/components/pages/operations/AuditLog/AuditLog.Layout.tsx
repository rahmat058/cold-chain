'use client'

import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { Button, Input } from '@/components/atoms'
import { DateTimePicker, FormField, StateBlock } from '@/components/molecules'
import { DataTable, type DataTableColumn } from '@/components/organisms'
import { MainLayout } from '@/components/templates'
import { listAuditLogs, type AuditLog as AuditLogEntry } from '@/services/audit'
import { formatDateTime, formatShortId } from '@/utils/Format.Utils'
import { auditFilterFormSchema, emptyAuditFilters, summarizeMetadata, toAuditFilterQuery } from './AuditLog.Services'
import type { AuditFilterDraft, AuditFilterQuery } from './AuditLog.Types'

const PAGE_LIMIT = 10

const auditColumns: DataTableColumn<AuditLogEntry>[] = [
  {
    id: 'timestamp',
    accessorFn: (entry) => entry.createdAt,
    header: 'Timestamp',
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-slate-600">{formatDateTime(row.original.createdAt)}</span>
    ),
  },
  {
    id: 'actor',
    accessorFn: (entry) => entry.actor,
    header: 'Actor',
    cell: ({ row }) => <span className="font-medium text-text-primary">{row.original.actor}</span>,
  },
  {
    id: 'action',
    accessorFn: (entry) => entry.action,
    header: 'Action',
    cell: ({ row }) => (
      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-2xs font-semibold text-slate-700">
        {row.original.action}
      </span>
    ),
  },
  {
    id: 'entity',
    accessorFn: (entry) => entry.entityType,
    header: 'Entity',
    cell: ({ row }) => (
      <span className="text-slate-600">
        <span className="font-semibold text-text-primary">{row.original.entityType}</span>{' '}
        <span className="font-mono text-2xs text-slate-400" title={row.original.entityId}>
          {formatShortId(row.original.entityId)}
        </span>
      </span>
    ),
  },
  {
    id: 'metadata',
    accessorFn: (entry) => summarizeMetadata(entry.metadata),
    header: 'Metadata',
    cell: ({ row }) => {
      const summary = summarizeMetadata(row.original.metadata)
      return (
        <code className="block max-w-[260px] truncate text-2xs text-slate-600" title={summary}>
          {summary}
        </code>
      )
    },
  },
]

export function AuditLog() {
  const [applied, setApplied] = useState<AuditFilterQuery>({})
  const [page, setPage] = useState(1)
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AuditFilterDraft>({
    resolver: zodResolver(auditFilterFormSchema),
    defaultValues: emptyAuditFilters(),
    mode: 'onSubmit',
  })

  const query = { ...applied, page, limit: PAGE_LIMIT }

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['audit-logs', query],
    queryFn: () => listAuditLogs(query),
    retry: false,
  })

  const handleApply = handleSubmit((values) => {
    setApplied(toAuditFilterQuery(values))
    setPage(1)
  })

  const handleReset = () => {
    reset(emptyAuditFilters())
    setApplied({})
    setPage(1)
  }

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
            <FormField label="Entity type" htmlFor="audit-entity-type" error={errors.entityType?.message}>
              <Input
                id="audit-entity-type"
                placeholder="TRUCK"
                invalid={Boolean(errors.entityType)}
                {...register('entityType')}
              />
            </FormField>
            <FormField label="Entity ID" htmlFor="audit-entity-id" error={errors.entityId?.message}>
              <Input
                id="audit-entity-id"
                placeholder="UUID"
                invalid={Boolean(errors.entityId)}
                {...register('entityId')}
              />
            </FormField>
            <FormField label="Action" htmlFor="audit-action" error={errors.action?.message}>
              <Input
                id="audit-action"
                placeholder="BOOKING_CREATED"
                invalid={Boolean(errors.action)}
                {...register('action')}
              />
            </FormField>
            <FormField label="From" htmlFor="audit-from" error={errors.from?.message}>
              <Controller
                control={control}
                name="from"
                render={({ field }) => (
                  <DateTimePicker
                    id="audit-from"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={Boolean(errors.from)}
                    placeholder="Start date & time"
                  />
                )}
              />
            </FormField>
            <FormField label="To" htmlFor="audit-to" error={errors.to?.message}>
              <Controller
                control={control}
                name="to"
                render={({ field }) => (
                  <DateTimePicker
                    id="audit-to"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={Boolean(errors.to)}
                    placeholder="End date & time"
                  />
                )}
              />
            </FormField>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">Apply Filters</Button>
            <Button type="button" variant="destructive-soft" onClick={handleReset}>
              Reset
            </Button>
          </div>
        </form>

        <section aria-label="Audit log entries">
          {isError ? (
            <StateBlock
              kind="error"
              title={error instanceof Error ? error.message : 'Unable to load audit logs.'}
              onRetry={() => void refetch()}
              retrying={isFetching}
            />
          ) : !isPending && (!data || data.data.length === 0) ? (
            <StateBlock
              kind="empty"
              title="No audit events found"
              description="Adjust the filters or perform an operation to create audit events."
            />
          ) : (
            <DataTable
              columns={auditColumns}
              data={data?.data ?? []}
              isLoading={isPending}
              loadingLabel="Loading audit logs…"
              getRowId={(entry) => entry.id}
              ariaLabel="Audit log entries"
              total={data?.meta.total ?? 0}
              page={data?.meta.page ?? page}
              pageSize={data?.meta.limit ?? PAGE_LIMIT}
              onPageChange={setPage}
              itemLabel="events"
              minWidthClassName="min-w-[900px]"
            />
          )}
        </section>
      </div>
    </MainLayout>
  )
}
