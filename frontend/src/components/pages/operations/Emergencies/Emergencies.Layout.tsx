'use client'

import Link from 'next/link'
import {
  Badge,
  Button,
  Icon,
  LinkButton,
  Select,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  type BadgeTone,
} from '@/components/atoms'
import { StateBlock } from '@/components/molecules'
import { DataTable, type DataTableColumn } from '@/components/organisms'
import { ConfirmDialog, MainLayout, Modal } from '@/components/templates'
import { useEmergencies, EMERGENCIES_PAGE_LIMIT } from '@/hooks/useEmergencies'
import type { Emergency, EmergencyStatus, EmergencyType, Severity } from '@/services/emergencies'
import { formatDateTime } from '@/utils/Format.Utils'
import { EmergencyForm } from './Parts/EmergencyForm.Component'
import { emergencyToFormValues, emptyEmergencyForm } from './Emergencies.Services'

const statusMeta: Record<EmergencyStatus, { label: string; tone: BadgeTone }> = {
  DETECTED: { label: 'Detected', tone: 'danger' },
  PLANNING: { label: 'Planning', tone: 'warning' },
  PENDING_APPROVAL: { label: 'Pending approval', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'info' },
  DISPATCHED: { label: 'Dispatched', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  FAILED: { label: 'Failed', tone: 'danger' },
}

const severityMeta: Record<Severity, { label: string; tone: BadgeTone }> = {
  LOW: { label: 'Low', tone: 'neutral' },
  MEDIUM: { label: 'Medium', tone: 'info' },
  HIGH: { label: 'High', tone: 'warning' },
  CRITICAL: { label: 'Critical', tone: 'danger' },
}

const typeLabels: Record<EmergencyType, string> = {
  COOLING_FAILURE: 'Cooling failure',
  TEMPERATURE_BREACH: 'Temperature breach',
  BREAKDOWN: 'Breakdown',
  DELAY: 'Delay',
}

const emergencyStatuses: EmergencyStatus[] = [
  'DETECTED',
  'PLANNING',
  'PENDING_APPROVAL',
  'APPROVED',
  'DISPATCHED',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
  'FAILED',
]

const statusFilterOptions = [
  { value: '', label: 'All statuses' },
  ...emergencyStatuses.map((status) => ({ value: status, label: statusMeta[status].label })),
]

const severityFilterOptions = [
  { value: '', label: 'All severities' },
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
]

const typeFilterOptions = [
  { value: '', label: 'All types' },
  { value: 'COOLING_FAILURE', label: 'Cooling failure' },
  { value: 'TEMPERATURE_BREACH', label: 'Temperature breach' },
  { value: 'BREAKDOWN', label: 'Breakdown' },
  { value: 'DELAY', label: 'Delay' },
]

function affectedCargoSummary(emergency: Emergency) {
  if (emergency.affectedShipments.length === 0) return '—'
  const affectedPallets = emergency.affectedShipments.reduce((sum, shipment) => sum + shipment.affectedPallets, 0)
  return `${emergency.affectedShipments.length} shipment${emergency.affectedShipments.length === 1 ? '' : 's'} · ${affectedPallets} pallets`
}

const emergencyColumns: DataTableColumn<Emergency>[] = [
  {
    id: 'truck',
    accessorFn: (emergency) => emergency.truckNumber,
    header: 'Truck',
    cell: ({ row }) => (
      <Link
        href={`/emergencies/${row.original.id}`}
        className="font-semibold text-brand-700 hover:text-brand-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
        {row.original.truckNumber}
      </Link>
    ),
  },
  {
    id: 'type',
    accessorFn: (emergency) => typeLabels[emergency.type],
    header: 'Type',
    cell: ({ row }) => <span className="text-slate-600">{typeLabels[row.original.type]}</span>,
  },
  {
    id: 'severity',
    accessorFn: (emergency) => emergency.severity,
    header: 'Severity',
    cell: ({ row }) => {
      const severity = severityMeta[row.original.severity]
      return <Badge label={severity.label} tone={severity.tone} />
    },
  },
  {
    id: 'status',
    accessorFn: (emergency) => emergency.status,
    header: 'Status',
    cell: ({ row }) => {
      const status = statusMeta[row.original.status]
      return <Badge label={status.label} tone={status.tone} />
    },
  },
  {
    id: 'affectedCargo',
    accessorFn: (emergency) => affectedCargoSummary(emergency),
    header: 'Affected Cargo',
    cell: ({ row }) => <span className="text-slate-600">{affectedCargoSummary(row.original)}</span>,
  },
  {
    id: 'reported',
    accessorFn: (emergency) => emergency.createdAt,
    header: 'Reported',
    cell: ({ row }) => <span className="text-slate-600">{formatDateTime(row.original.createdAt)}</span>,
  },
]

export function Emergencies() {
  const {
    statusFilter,
    severityFilter,
    typeFilter,
    page,
    setPage,
    updateStatusFilter,
    updateSeverityFilter,
    updateTypeFilter,
    data,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
    trucks,
    isFormOpen,
    formVersion,
    formMode,
    editingEmergency,
    isSaving,
    mutationError,
    openForm,
    openEdit,
    closeForm,
    submitEmergency,
    deleteTarget,
    requestDelete,
    dismissDelete,
    confirmDelete,
    isDeleting,
    deleteError,
  } = useEmergencies()

  const columns: DataTableColumn<Emergency>[] = [
    ...emergencyColumns,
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
                  href={`/emergencies/${row.original.id}`}
                  variant="secondary"
                  size="icon-sm"
                  aria-label={`View details for ${row.original.truckNumber}`}>
                  <Icon name="clipboard" size={15} strokeWidth={2} />
                </LinkButton>
              }
            />
            <TooltipContent>View details</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="secondary"
                  size="icon-sm"
                  aria-label={`Edit emergency for ${row.original.truckNumber}`}
                  onClick={() => openEdit(row.original)}
                />
              }>
              <Icon name="pencil" size={15} strokeWidth={2} />
            </TooltipTrigger>
            <TooltipContent>Edit emergency</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="destructive-text"
                  size="icon-sm"
                  aria-label={`Delete emergency for ${row.original.truckNumber}`}
                  onClick={() => requestDelete(row.original)}
                />
              }>
              <Icon name="trash" size={15} strokeWidth={2} />
            </TooltipTrigger>
            <TooltipContent>Delete emergency</TooltipContent>
          </Tooltip>
        </div>
      ),
    },
  ]

  return (
    <MainLayout active="emergencies">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">Emergencies</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Report cooling failures and temperature breaches, then plan rescue capacity.
            </p>
          </div>
          <Button onClick={openForm}>
            <Icon name="plus" size={16} strokeWidth={2} />
            New Emergency
          </Button>
        </div>

        {formMode && isFormOpen ? (
          <Modal
            open
            title={formMode === 'create' ? 'Report Emergency' : `Edit Emergency ${editingEmergency?.truckNumber ?? ''}`}
            description={
              formMode === 'create'
                ? 'Report cooling failures and temperature breaches for immediate rescue planning.'
                : 'Update severity, observed temperature and report notes. Truck and type stay fixed.'
            }
            size="lg"
            closeDisabled={isSaving}
            onClose={closeForm}>
            <EmergencyForm
              key={formVersion}
              mode={formMode}
              trucks={trucks}
              truckNumber={editingEmergency?.truckNumber}
              initialValues={
                editingEmergency
                  ? emergencyToFormValues(editingEmergency)
                  : { ...emptyEmergencyForm(), truckId: trucks[0]?.id ?? '' }
              }
              pending={isSaving}
              serverError={mutationError}
              onCancel={closeForm}
              onSubmit={submitEmergency}
            />
          </Modal>
        ) : null}

        <section aria-label="Emergencies list">
          {isError ? (
            <StateBlock
              kind="error"
              title={error instanceof Error ? error.message : 'Unable to load emergencies.'}
              onRetry={() => void refetch()}
              retrying={isFetching}
            />
          ) : (
            <DataTable
              columns={columns}
              data={data?.data ?? []}
              isLoading={isPending}
              loadingLabel="Loading emergencies…"
              emptyState={
                <StateBlock
                  kind="empty"
                  icon="alert-triangle"
                  title="No emergencies found"
                  description={
                    statusFilter || severityFilter || typeFilter
                      ? 'Try different filters.'
                      : 'Report an emergency when a truck loses cooling.'
                  }
                />
              }
              getRowId={(emergency) => emergency.id}
              ariaLabel="Emergencies"
              total={data?.meta.total ?? 0}
              page={data?.meta.page ?? page}
              pageSize={data?.meta.limit ?? EMERGENCIES_PAGE_LIMIT}
              onPageChange={setPage}
              itemLabel="emergencies"
              minWidthClassName="min-w-[820px]"
              toolbar={
                <div className="flex flex-wrap items-center gap-3">
                  <Select
                    aria-label="Status"
                    value={statusFilter}
                    onValueChange={(value) => updateStatusFilter(value as EmergencyStatus | '')}
                    options={statusFilterOptions}
                    className="w-full bg-surface sm:w-44"
                  />
                  <Select
                    aria-label="Severity"
                    value={severityFilter}
                    onValueChange={(value) => updateSeverityFilter(value as Severity | '')}
                    options={severityFilterOptions}
                    className="w-full bg-surface sm:w-40"
                  />
                  <Select
                    aria-label="Type"
                    value={typeFilter}
                    onValueChange={(value) => updateTypeFilter(value as EmergencyType | '')}
                    options={typeFilterOptions}
                    className="w-full bg-surface sm:w-48"
                  />
                </div>
              }
            />
          )}
        </section>

        <ConfirmDialog
          open={deleteTarget !== null}
          title={deleteTarget ? `Delete emergency for ${deleteTarget.truckNumber}?` : 'Delete emergency?'}
          description={
            deleteTarget
              ? `Deleting the emergency report for ${deleteTarget.truckNumber} removes its rescue plans, proposed rescue allocations and linked planning records. Audit history is kept. This action cannot be undone.`
              : ''
          }
          confirmLabel="Delete emergency"
          pending={isDeleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onClose={dismissDelete}
        />
      </div>
    </MainLayout>
  )
}
