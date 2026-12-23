'use client'

import Link from 'next/link'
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
import { StateBlock } from '@/components/molecules'
import { DataTable, type DataTableColumn } from '@/components/organisms'
import { MainLayout, Modal, ConfirmDialog } from '@/components/templates'
import { useTrucks, TRUCKS_PAGE_LIMIT } from '@/hooks/useTrucks'
import type { Truck, TruckStatus } from '@/services/trucks'
import { TruckForm } from './Parts/TruckForm.Component'
import { emptyTruckForm, formatTemperatureZones, truckToFormValues } from './Trucks.Services'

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
    cell: ({ row }) => (
      <Link
        href={`/trucks/${row.original.id}`}
        className="font-semibold text-brand-700 hover:text-brand-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
        {row.original.truckNumber}
      </Link>
    ),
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
    header: 'Capacity (pallets)',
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
  const {
    search,
    statusFilter,
    page,
    setPage,
    updateSearch,
    updateStatusFilter,
    data,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
    isFormOpen,
    formVersion,
    formMode,
    editingTruck,
    isSaving,
    serverError,
    openCreate,
    openEdit,
    closeForm,
    submitTruck,
    highlightId,
    deleteTarget,
    requestDelete,
    dismissDelete,
    confirmDelete,
    isDeleting,
    deleteError,
  } = useTrucks()

  const columns: DataTableColumn<Truck>[] = [
    ...truckColumns,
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
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="destructive-text"
                  size="icon-sm"
                  aria-label={`Delete ${row.original.truckNumber}`}
                  onClick={() => requestDelete(row.original)}
                />
              }>
              <Icon name="trash" size={15} strokeWidth={2} />
            </TooltipTrigger>
            <TooltipContent>Delete truck</TooltipContent>
          </Tooltip>
        </div>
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

        {formMode && isFormOpen ? (
          <Modal
            open
            title={formMode === 'create' ? 'Add Truck' : `Edit ${editingTruck?.truckNumber ?? 'Truck'}`}
            description="Manage fleet status, routes, temperature zones and derived pallet capacity."
            size="lg"
            closeDisabled={isSaving}
            onClose={closeForm}>
            <TruckForm
              key={formVersion}
              mode={formMode}
              truckNumber={editingTruck?.truckNumber}
              initialValues={editingTruck ? truckToFormValues(editingTruck) : emptyTruckForm()}
              pending={isSaving}
              serverError={serverError}
              onCancel={closeForm}
              onSubmit={submitTruck}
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
              pageSize={data?.meta.limit ?? TRUCKS_PAGE_LIMIT}
              onPageChange={setPage}
              itemLabel="trucks"
              highlightRowId={highlightId}
              minWidthClassName="min-w-[760px]"
              search={{
                value: search,
                onChange: updateSearch,
                placeholder: 'Truck number, origin or destination',
              }}
              toolbar={
                <Select
                  aria-label="Status"
                  value={statusFilter}
                  onValueChange={(value) => updateStatusFilter(value as TruckStatus | '')}
                  options={statusFilterOptions}
                  className="w-full bg-surface sm:w-44"
                />
              }
            />
          )}
        </section>

        <ConfirmDialog
          open={deleteTarget !== null}
          title={deleteTarget ? `Delete truck ${deleteTarget.truckNumber}?` : 'Delete truck?'}
          description={
            deleteTarget
              ? `Deleting ${deleteTarget.truckNumber} permanently removes its temperature zones, pallet allocations, linked emergencies and rescue plans, and affected bookings and shipments. Audit history is kept. This action cannot be undone.`
              : ''
          }
          confirmLabel="Delete truck"
          pending={isDeleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onClose={dismissDelete}
        />
      </div>
    </MainLayout>
  )
}
