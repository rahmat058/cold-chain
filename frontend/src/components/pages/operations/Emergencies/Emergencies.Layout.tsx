'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Badge, Button, Icon, LinkButton, Select, type BadgeTone } from '@/components/atoms'
import { StateBlock } from '@/components/molecules'
import { DataTable, type DataTableColumn } from '@/components/organisms'
import { MainLayout, Modal } from '@/components/templates'
import {
  createEmergency,
  listEmergencies,
  type Emergency,
  type EmergencyStatus,
  type EmergencyType,
  type Severity,
} from '@/services/emergencies'
import { listTrucks } from '@/services/trucks'
import { formatDateTime } from '@/utils/Format.Utils'
import { EmergencyForm } from './Parts/EmergencyForm.Component'

const PAGE_LIMIT = 10

const statusMeta: Record<EmergencyStatus, { label: string; tone: BadgeTone }> = {
  DETECTED: { label: 'Detected', tone: 'danger' },
  PLANNING: { label: 'Planning', tone: 'warning' },
  PENDING_APPROVAL: { label: 'Pending approval', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'info' },
  DISPATCHED: { label: 'Dispatched', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'neutral' },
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
    cell: ({ row }) => <span className="font-semibold text-text-primary">{row.original.truckNumber}</span>,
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
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<EmergencyStatus | ''>('')
  const [severityFilter, setSeverityFilter] = useState<Severity | ''>('')
  const [typeFilter, setTypeFilter] = useState<EmergencyType | ''>('')
  const [page, setPage] = useState(1)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formVersion, setFormVersion] = useState(0)
  const [created, setCreated] = useState<Emergency | null>(null)
  const [mutationError, setMutationError] = useState<string | null>(null)

  const query = {
    status: statusFilter === '' ? undefined : statusFilter,
    severity: severityFilter === '' ? undefined : severityFilter,
    type: typeFilter === '' ? undefined : typeFilter,
    page,
    limit: PAGE_LIMIT,
  }

  const emergenciesQuery = useQuery({
    queryKey: ['emergencies', query],
    queryFn: () => listEmergencies(query),
    retry: false,
  })

  const trucksQuery = useQuery({
    queryKey: ['trucks', 'all'],
    queryFn: () => listTrucks({ limit: 100 }),
    retry: false,
  })

  const createMutation = useMutation({
    mutationFn: (variables: Parameters<typeof createEmergency>[0]) => createEmergency(variables),
    onSuccess: (emergency) => {
      setCreated(emergency)
      setIsFormOpen(false)
      setMutationError(null)
      setFormVersion((version) => version + 1)
      void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
    },
    onError: (mutationFailure) => {
      setMutationError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to create emergency.')
    },
  })

  const openForm = () => {
    setCreated(null)
    setMutationError(null)
    setFormVersion((version) => version + 1)
    setIsFormOpen(true)
  }

  const closeForm = () => {
    setIsFormOpen(false)
    createMutation.reset()
    setMutationError(null)
  }

  const handleSubmit = (payload: Parameters<typeof createEmergency>[0]) => {
    setMutationError(null)
    createMutation.mutate(payload)
  }

  const { data, isPending, isError, error, refetch, isFetching } = emergenciesQuery
  const trucks = trucksQuery.data?.data ?? []
  const columns: DataTableColumn<Emergency>[] = [
    ...emergencyColumns,
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      enableHiding: false,
      meta: { align: 'right', headerClassName: 'text-right', cellClassName: 'text-right' },
      cell: ({ row }) => (
        <LinkButton href={`/emergencies/${row.original.id}`} variant="secondary" size="sm">
          View Details
        </LinkButton>
      ),
    },
  ]

  return (
    <MainLayout active="emergencies" alertCount={data?.meta.total ?? 0}>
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

        {mutationError && !isFormOpen ? (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
            {mutationError}
          </p>
        ) : null}

        {created ? (
          <section
            className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"
            aria-label="Emergency created"
            role="status">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="m-0 text-base font-bold">Emergency reported for {created.truckNumber}</h2>
              <Link
                href={`/emergencies/${created.id}`}
                className="text-xs font-semibold text-brand-600 hover:underline">
                Open emergency detail
              </Link>
            </div>
            <p className="m-0">
              {typeLabels[created.type]} · {severityMeta[created.severity].label} severity ·{' '}
              {created.affectedShipments.length} affected shipment
              {created.affectedShipments.length === 1 ? '' : 's'}
            </p>
            {created.affectedShipments.length > 0 ? (
              <ul className="m-0 list-none space-y-1 p-0">
                {created.affectedShipments.map((shipment) => (
                  <li key={shipment.shipmentId} className="text-xs">
                    {shipment.shipmentReference}: {shipment.affectedPallets} pallets ({shipment.requiredMinTemp}°C to{' '}
                    {shipment.requiredMaxTemp}°C)
                  </li>
                ))}
              </ul>
            ) : null}
            <button
              type="button"
              className="cursor-pointer text-xs font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
              onClick={() => setCreated(null)}>
              Dismiss
            </button>
          </section>
        ) : null}

        {isFormOpen ? (
          <Modal
            open
            title="Report Emergency"
            description="Report cooling failures and temperature breaches for immediate rescue planning."
            size="lg"
            closeDisabled={createMutation.isPending}
            onClose={closeForm}>
            <EmergencyForm
              key={formVersion}
              trucks={trucks}
              pending={createMutation.isPending}
              serverError={mutationError}
              onCancel={closeForm}
              onSubmit={handleSubmit}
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
              pageSize={data?.meta.limit ?? PAGE_LIMIT}
              onPageChange={setPage}
              itemLabel="emergencies"
              minWidthClassName="min-w-[820px]"
              toolbar={
                <div className="flex flex-wrap items-center gap-3">
                  <Select
                    aria-label="Status"
                    value={statusFilter}
                    onValueChange={(value) => {
                      setStatusFilter(value as EmergencyStatus | '')
                      setPage(1)
                    }}
                    options={statusFilterOptions}
                    className="w-full bg-surface sm:w-44"
                  />
                  <Select
                    aria-label="Severity"
                    value={severityFilter}
                    onValueChange={(value) => {
                      setSeverityFilter(value as Severity | '')
                      setPage(1)
                    }}
                    options={severityFilterOptions}
                    className="w-full bg-surface sm:w-40"
                  />
                  <Select
                    aria-label="Type"
                    value={typeFilter}
                    onValueChange={(value) => {
                      setTypeFilter(value as EmergencyType | '')
                      setPage(1)
                    }}
                    options={typeFilterOptions}
                    className="w-full bg-surface sm:w-48"
                  />
                </div>
              }
            />
          )}
        </section>
      </div>
    </MainLayout>
  )
}
