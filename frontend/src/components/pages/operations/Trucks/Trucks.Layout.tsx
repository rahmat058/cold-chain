'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Badge,
  Button,
  Icon,
  Select,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  type BadgeTone,
} from '@/components/atoms'
import { notifyDanger, notifySuccess, StateBlock } from '@/components/molecules'
import { DataTable, type DataTableColumn } from '@/components/organisms'
import { MainLayout, Modal } from '@/components/templates'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import {
  createTruck,
  listTrucks,
  updateTruck,
  type CreateTruckPayload,
  type Truck,
  type TruckStatus,
} from '@/services/trucks'
import { TruckForm } from './Parts/TruckForm.Component'
import { emptyTruckForm, formatTemperatureZones, truckToFormValues } from './Trucks.Services'

const PAGE_LIMIT = 10

const statusFilterOptions = [
  { value: '', label: 'All statuses' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'IN_TRANSIT', label: 'In transit' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'OUT_OF_SERVICE', label: 'Out of service' },
]

const statusMeta: Record<TruckStatus, { label: string; tone: BadgeTone }> = {
  AVAILABLE: { label: 'Available', tone: 'success' },
  IN_TRANSIT: { label: 'In transit', tone: 'info' },
  MAINTENANCE: { label: 'Maintenance', tone: 'warning' },
  OUT_OF_SERVICE: { label: 'Out of service', tone: 'danger' },
}

const truckColumns: DataTableColumn<Truck>[] = [
  {
    id: 'truck',
    accessorFn: (truck) => truck.truckNumber,
    header: 'Truck',
    cell: ({ row }) => <span className="font-semibold text-text-primary">{row.original.truckNumber}</span>,
  },
  {
    id: 'status',
    accessorFn: (truck) => statusMeta[truck.status].label,
    header: 'Status',
    cell: ({ row }) => {
      const meta = statusMeta[row.original.status]
      return <Badge label={meta.label} tone={meta.tone} />
    },
  },
  {
    id: 'temperatureZones',
    accessorFn: (truck) => formatTemperatureZones(truck.temperatureZones),
    header: 'Temp. Zones',
    cell: ({ row }) => <span className="text-slate-600">{formatTemperatureZones(row.original.temperatureZones)}</span>,
  },
  {
    id: 'route',
    accessorFn: (truck) => (truck.origin && truck.destination ? `${truck.origin} → ${truck.destination}` : '—'),
    header: 'Route',
    cell: ({ row }) => {
      const { origin, destination } = row.original
      return <span className="text-slate-600">{origin && destination ? `${origin} → ${destination}` : '—'}</span>
    },
  },
  {
    id: 'capacity',
    accessorFn: (truck) =>
      truck.totalCapacity > 0 ? Math.round((truck.allocatedPallets / truck.totalCapacity) * 100) : 0,
    header: 'Capacity',
    cell: ({ row }) => {
      const truck = row.original
      const utilization = truck.totalCapacity > 0 ? Math.round((truck.allocatedPallets / truck.totalCapacity) * 100) : 0
      return (
        <div>
          <div className="font-semibold text-text-primary">
            {truck.allocatedPallets}/{truck.totalCapacity}{' '}
            <span className="font-normal text-slate-400">({utilization}%)</span>
          </div>
          <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${utilization}%` }} />
          </div>
          <div className="mt-1 text-2xs text-slate-400">{truck.availablePallets} available</div>
        </div>
      )
    },
  },
]

export function Trucks() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TruckStatus | ''>('')
  const [page, setPage] = useState(1)
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
  const [editingTruck, setEditingTruck] = useState<Truck | null>(null)
  const debouncedSearch = useDebouncedValue(search)
  const searchTerm = debouncedSearch.trim()

  const query = {
    search: searchTerm === '' ? undefined : searchTerm,
    status: statusFilter === '' ? undefined : statusFilter,
    page,
    limit: PAGE_LIMIT,
  }

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['trucks', query],
    queryFn: () => listTrucks(query),
    retry: false,
  })

  const mutation = useMutation({
    mutationFn: (variables: { mode: 'create' | 'edit'; truckId?: string; payload: CreateTruckPayload }) =>
      variables.mode === 'create'
        ? createTruck(variables.payload)
        : updateTruck(variables.truckId as string, variables.payload),
    onSuccess: (saved, variables) => {
      setFormMode(null)
      setEditingTruck(null)
      if (variables.mode === 'create') {
        setPage(1)
      }
      notifySuccess(
        variables.mode === 'create' ? 'Truck created' : 'Truck updated',
        `${saved.truckNumber} ${variables.mode === 'create' ? 'was created' : 'was updated'} successfully.`,
      )
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (mutationFailure) => {
      notifyDanger(
        'Unable to save truck',
        mutationFailure instanceof Error ? mutationFailure.message : 'Unable to save truck.',
      )
    },
  })

  const openCreate = () => {
    mutation.reset()
    setEditingTruck(null)
    setFormMode('create')
  }

  const openEdit = (truck: Truck) => {
    mutation.reset()
    setEditingTruck(truck)
    setFormMode('edit')
  }

  const closeForm = () => {
    setFormMode(null)
    setEditingTruck(null)
    mutation.reset()
  }

  const handleSubmit = (payload: CreateTruckPayload) => {
    if (formMode === 'edit' && editingTruck) {
      mutation.mutate({ mode: 'edit', truckId: editingTruck.id, payload })
    } else {
      mutation.mutate({ mode: 'create', payload })
    }
  }

  const columns: DataTableColumn<Truck>[] = [
    ...truckColumns,
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      enableHiding: false,
      meta: { align: 'right', headerClassName: 'text-right', cellClassName: 'text-right' },
      cell: ({ row }) => (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="secondary"
                size="icon-sm"
                aria-label={`Edit ${row.original.truckNumber}`}
                onClick={() => openEdit(row.original)}
              />
            }>
            <Icon name="pencil" size={15} strokeWidth={2} />
          </TooltipTrigger>
          <TooltipContent>Edit truck</TooltipContent>
        </Tooltip>
      ),
    },
  ]

  return (
    <MainLayout active="trucks">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">Trucks</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Manage fleet status, routes, temperature zones and derived pallet capacity.
            </p>
          </div>
          <Button onClick={openCreate}>
            <Icon name="plus" size={16} strokeWidth={2} />
            Add Truck
          </Button>
        </div>

        {formMode ? (
          <Modal
            open
            title={formMode === 'create' ? 'Add Truck' : `Edit ${editingTruck?.truckNumber ?? 'Truck'}`}
            description="Manage fleet status, routes, temperature zones and derived pallet capacity."
            size="lg"
            closeDisabled={mutation.isPending}
            onClose={closeForm}>
            <TruckForm
              key={editingTruck?.id ?? 'create'}
              mode={formMode}
              truckNumber={editingTruck?.truckNumber}
              initialValues={editingTruck ? truckToFormValues(editingTruck) : emptyTruckForm()}
              pending={mutation.isPending}
              serverError={
                mutation.isError
                  ? mutation.error instanceof Error
                    ? mutation.error.message
                    : 'Unable to save truck.'
                  : null
              }
              onCancel={closeForm}
              onSubmit={handleSubmit}
            />
          </Modal>
        ) : null}

        <section aria-label="Fleet list">
          {isError ? (
            <StateBlock
              kind="error"
              title={error instanceof Error ? error.message : 'Unable to load trucks.'}
              onRetry={() => void refetch()}
              retrying={isFetching}
            />
          ) : (
            <DataTable
              columns={columns}
              data={data?.data ?? []}
              isLoading={isPending}
              loadingLabel="Loading trucks…"
              emptyState={
                <StateBlock
                  kind="empty"
                  icon="truck"
                  title="No trucks found"
                  description={
                    search || statusFilter
                      ? 'Try different filters or add a new truck.'
                      : 'Add the first truck to start planning capacity.'
                  }
                />
              }
              getRowId={(truck) => truck.id}
              ariaLabel="Fleet"
              total={data?.meta.total ?? 0}
              page={data?.meta.page ?? page}
              pageSize={data?.meta.limit ?? PAGE_LIMIT}
              onPageChange={setPage}
              itemLabel="trucks"
              minWidthClassName="min-w-[760px]"
              search={{
                value: search,
                onChange: (value) => {
                  setSearch(value)
                  setPage(1)
                },
                placeholder: 'Truck number, origin or destination',
              }}
              toolbar={
                <Select
                  aria-label="Status"
                  value={statusFilter}
                  onValueChange={(value) => {
                    setStatusFilter(value as TruckStatus | '')
                    setPage(1)
                  }}
                  options={statusFilterOptions}
                  className="w-full bg-surface sm:w-44"
                />
              }
            />
          )}
        </section>
      </div>
    </MainLayout>
  )
}
