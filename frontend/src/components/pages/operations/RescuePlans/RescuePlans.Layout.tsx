'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Badge, Button, Icon, LinkButton, Select, Tooltip, TooltipContent, TooltipTrigger } from '@/components/atoms'
import { StateBlock } from '@/components/molecules'
import { DataTable, type DataTableColumn } from '@/components/organisms'
import { ConfirmDialog, MainLayout } from '@/components/templates'
import { useDeleteRescuePlan } from '@/hooks/useDeleteRescuePlan'
import type { RescuePlanStatus } from '@/services/rescue'
import { formatDateTime, formatShortId } from '@/utils/Format.Utils'
import { emergencyTypeLabels, rescuePlanStatusMeta } from '@/utils/Status.Utils'
import { loadRescuePlans } from './RescuePlans.Services'
import type { RescuePlanListItem } from './RescuePlans.Types'

const PAGE_LIMIT = 10

const statusFilterOptions = [
  { value: '', label: 'All statuses' },
  { value: 'PENDING_APPROVAL', label: 'Pending approval' },
  { value: 'DISPATCHED', label: 'Dispatched' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const rescuePlanColumns: DataTableColumn<RescuePlanListItem>[] = [
  {
    id: 'plan',
    accessorFn: (plan) => plan.rescuePlanId,
    header: 'Plan',
    cell: ({ row }) => (
      <Link
        href={`/rescue-plans/${row.original.rescuePlanId}`}
        className="font-semibold text-brand-700 hover:text-brand-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
        {formatShortId(row.original.rescuePlanId)}
      </Link>
    ),
  },
  {
    id: 'truck',
    accessorFn: (plan) => plan.truckNumber,
    header: 'Truck',
    cell: ({ row }) => <span className="text-slate-600">{row.original.truckNumber}</span>,
  },
  {
    id: 'emergency',
    accessorFn: (plan) => emergencyTypeLabels[plan.emergencyType],
    header: 'Emergency',
    cell: ({ row }) => <span className="text-slate-600">{emergencyTypeLabels[row.original.emergencyType]}</span>,
  },
  {
    id: 'status',
    accessorFn: (plan) => plan.status,
    header: 'Status',
    cell: ({ row }) => {
      const status = rescuePlanStatusMeta[row.original.status]
      return <Badge label={status.label} tone={status.tone} />
    },
  },
  {
    id: 'revision',
    accessorFn: (plan) => plan.revision,
    header: 'Revision',
    cell: ({ row }) => <span className="text-slate-600">{row.original.revision}</span>,
  },
  {
    id: 'coverage',
    accessorFn: (plan) => plan.complete,
    header: 'Coverage',
    cell: ({ row }) => (
      <Badge
        label={row.original.complete ? 'Complete' : 'Incomplete'}
        tone={row.original.complete ? 'success' : 'warning'}
      />
    ),
  },
  {
    id: 'created',
    accessorFn: (plan) => plan.createdAt,
    header: 'Created',
    cell: ({ row }) => <span className="text-slate-600">{formatDateTime(row.original.createdAt)}</span>,
  },
]

export function RescuePlans() {
  const [statusFilter, setStatusFilter] = useState<RescuePlanStatus | ''>('')
  const [page, setPage] = useState(1)
  const { deleteTarget, requestDelete, dismissDelete, confirmDelete, isDeleting, deleteError } = useDeleteRescuePlan()

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['rescue-plans'],
    queryFn: loadRescuePlans,
    retry: false,
  })

  const plans = (data ?? []).filter((plan) => statusFilter === '' || plan.status === statusFilter)
  const totalPages = Math.max(1, Math.ceil(plans.length / PAGE_LIMIT))
  const currentPage = Math.min(page, totalPages)
  const pagePlans = plans.slice((currentPage - 1) * PAGE_LIMIT, currentPage * PAGE_LIMIT)

  const columns: DataTableColumn<RescuePlanListItem>[] = [
    ...rescuePlanColumns,
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      enableHiding: false,
      meta: { align: 'right', headerClassName: 'text-right', cellClassName: 'text-right' },
      cell: ({ row }) => (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <LinkButton
                  href={`/emergencies/${row.original.emergencyId}`}
                  variant="outline"
                  size="icon-sm"
                  className="border-amber-200 bg-amber-50 text-amber-600 hover:border-amber-300 hover:bg-amber-100"
                  aria-label={`View emergency for ${row.original.truckNumber}`}>
                  <Icon name="alert-triangle" size={15} strokeWidth={2} />
                </LinkButton>
              }
            />
            <TooltipContent>View emergency</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <LinkButton
                  href={`/rescue-plans/${row.original.rescuePlanId}`}
                  variant="secondary"
                  size="icon-sm"
                  aria-label={`View plan ${formatShortId(row.original.rescuePlanId)}`}>
                  <Icon name="clipboard" size={15} strokeWidth={2} />
                </LinkButton>
              }
            />
            <TooltipContent>View plan</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="destructive-text"
                  size="icon-sm"
                  aria-label={`Delete plan ${formatShortId(row.original.rescuePlanId)}`}
                  onClick={() =>
                    requestDelete({
                      rescuePlanId: row.original.rescuePlanId,
                      label: `${formatShortId(row.original.rescuePlanId)} for ${row.original.truckNumber}`,
                    })
                  }
                />
              }>
              <Icon name="trash" size={15} strokeWidth={2} />
            </TooltipTrigger>
            <TooltipContent>Delete plan</TooltipContent>
          </Tooltip>
        </div>
      ),
    },
  ]

  return (
    <MainLayout active="rescue">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">Rescue Operations</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Review rescue plans generated from emergencies and open each plan for approval or rejection.
            </p>
          </div>
          <Link
            href="/emergencies"
            className="inline-flex items-center justify-center rounded-lg border border-brand-600/40 bg-white/90 px-6 py-2.5 text-sm font-semibold text-brand-600 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
            View Emergencies
          </Link>
        </div>

        <section aria-label="Rescue plans list">
          {isError ? (
            <StateBlock
              kind="error"
              title={error instanceof Error ? error.message : 'Unable to load rescue plans.'}
              onRetry={() => void refetch()}
              retrying={isFetching}
            />
          ) : (
            <DataTable
              columns={columns}
              data={pagePlans}
              isLoading={isPending}
              loadingLabel="Loading rescue plans…"
              emptyState={
                <StateBlock
                  kind="empty"
                  icon="shield-plus"
                  title="No rescue plans found"
                  description="Open an emergency and generate a rescue plan to see it here."
                />
              }
              getRowId={(plan) => plan.rescuePlanId}
              ariaLabel="Rescue plans"
              total={plans.length}
              page={currentPage}
              pageSize={PAGE_LIMIT}
              onPageChange={setPage}
              itemLabel="rescue plans"
              minWidthClassName="min-w-[820px]"
              toolbar={
                <Select
                  aria-label="Status"
                  value={statusFilter}
                  onValueChange={(value) => {
                    setStatusFilter(value as RescuePlanStatus | '')
                    setPage(1)
                  }}
                  options={statusFilterOptions}
                  className="w-full bg-surface sm:w-52"
                />
              }
            />
          )}
        </section>

        <ConfirmDialog
          open={deleteTarget !== null}
          title={deleteTarget ? `Delete rescue plan ${deleteTarget.label}?` : 'Delete rescue plan?'}
          description={
            deleteTarget
              ? `Deleting rescue plan ${deleteTarget.label} removes its proposed candidates, rescue allocations and planning history from the emergency. Audit history is kept. This action cannot be undone.`
              : ''
          }
          confirmLabel="Delete rescue plan"
          pending={isDeleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onClose={dismissDelete}
        />
      </div>
    </MainLayout>
  )
}
