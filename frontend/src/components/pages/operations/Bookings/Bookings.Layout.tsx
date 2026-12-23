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
import { ConfirmDialog, MainLayout, Modal } from '@/components/templates'
import { useBookings, BOOKINGS_PAGE_LIMIT } from '@/hooks/useBookings'
import type { Booking, BookingStatus } from '@/services/bookings'
import { formatTemperatureRange } from '@/utils/Format.Utils'
import { BookingForm } from './Parts/BookingForm.Component'
import { bookingToFormValues, emptyBookingForm, formatBookingDate } from './Bookings.Services'

const statusFilterOptions = [
  { value: '', label: 'All statuses' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'DISRUPTED', label: 'Disrupted' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const statusMeta: Record<BookingStatus, { label: string; tone: BadgeTone }> = {
  CONFIRMED: { label: 'Confirmed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
  DISRUPTED: { label: 'Disrupted', tone: 'danger' },
  COMPLETED: { label: 'Completed', tone: 'info' },
}

const bookingColumns: DataTableColumn<Booking>[] = [
  {
    id: 'reference',
    accessorFn: (booking) => booking.shipment.reference,
    header: 'Reference',
    cell: ({ row }) => (
      <Link
        href={`/bookings/${row.original.bookingId}`}
        className="font-semibold text-brand-700 hover:text-brand-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
        {row.original.shipment.reference}
      </Link>
    ),
  },
  {
    id: 'route',
    accessorFn: (booking) => `${booking.shipment.origin} → ${booking.shipment.destination}`,
    header: 'Route',
    cell: ({ row }) => (
      <span className="text-slate-600">
        {row.original.shipment.origin} → {row.original.shipment.destination}
      </span>
    ),
  },
  {
    id: 'temperature',
    accessorFn: (booking) => formatTemperatureRange(booking.shipment.requiredMinTemp, booking.shipment.requiredMaxTemp),
    header: 'Required temperature range',
    cell: ({ row }) => (
      <span className="text-slate-600">
        {formatTemperatureRange(row.original.shipment.requiredMinTemp, row.original.shipment.requiredMaxTemp)}
      </span>
    ),
  },
  {
    id: 'pallets',
    accessorFn: (booking) => booking.totalAllocated,
    header: 'Capacity (pallets)',
    cell: ({ row }) => <span className="text-slate-600">{row.original.totalAllocated}</span>,
  },
  {
    id: 'status',
    accessorFn: (booking) => booking.status,
    header: 'Status',
    cell: ({ row }) => {
      const meta = statusMeta[row.original.status]
      return <Badge label={meta.label} tone={meta.tone} />
    },
  },
  {
    id: 'allocations',
    accessorFn: (booking) =>
      booking.allocations.length > 0
        ? booking.allocations.map((allocation) => `${allocation.truckNumber} (${allocation.palletCount})`).join(', ')
        : '—',
    header: 'Allocations',
    cell: ({ row }) => (
      <span className="text-slate-600">
        {row.original.allocations.length > 0
          ? row.original.allocations
              .map((allocation) => `${allocation.truckNumber} (${allocation.palletCount})`)
              .join(', ')
          : '—'}
      </span>
    ),
  },
  {
    id: 'created',
    accessorFn: (booking) => booking.createdAt,
    header: 'Created',
    cell: ({ row }) => <span className="text-slate-600">{formatBookingDate(row.original.createdAt)}</span>,
  },
]

export function Bookings() {
  const {
    statusFilter,
    referenceFilter,
    page,
    setPage,
    updateReferenceFilter,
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
    editingBooking,
    isSaving,
    mutationError,
    openForm,
    openEdit,
    closeForm,
    submitBooking,
    cancelTarget,
    requestCancel,
    dismissCancel,
    confirmCancel,
    isCancelling,
    cancelError,
    highlightId,
  } = useBookings()

  const columns: DataTableColumn<Booking>[] = [
    ...bookingColumns,
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      enableHiding: false,
      meta: { align: 'right', headerClassName: 'text-right', cellClassName: 'text-right' },
      cell: ({ row }) => {
        const booking = row.original
        const canCancel = booking.status === 'CONFIRMED' || booking.status === 'DISRUPTED'
        return (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {canCancel ? (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="secondary"
                      size="icon-sm"
                      aria-label={`Edit booking ${booking.shipment.reference}`}
                      onClick={() => openEdit(booking)}
                    />
                  }>
                  <Icon name="pencil" size={15} strokeWidth={2} />
                </TooltipTrigger>
                <TooltipContent>Edit booking</TooltipContent>
              </Tooltip>
            ) : null}

            {canCancel ? (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="destructive"
                      size="icon-sm"
                      aria-label={`Cancel booking ${booking.shipment.reference}`}
                      disabled={isCancelling}
                      onClick={() => requestCancel(booking)}
                    />
                  }>
                  <Icon name="x" size={15} strokeWidth={2} />
                </TooltipTrigger>
                <TooltipContent>Cancel booking</TooltipContent>
              </Tooltip>
            ) : null}
          </div>
        )
      },
    },
  ]

  return (
    <MainLayout active="bookings">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">Bookings</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Book pallet slots atomically, inspect allocations and manage shipments.
            </p>
          </div>
          <Button onClick={openForm}>
            <Icon name="plus" size={16} strokeWidth={2} />
            New Booking
          </Button>
        </div>

        {formMode && isFormOpen ? (
          <Modal
            open
            title={formMode === 'edit' ? `Edit Booking ${editingBooking?.shipment.reference ?? ''}` : 'New Booking'}
            description={
              formMode === 'edit'
                ? 'Update shipment details and re-allocate pallet slots atomically.'
                : 'Allocate pallet slots atomically across eligible trucks.'
            }
            size="lg"
            closeDisabled={isSaving}
            onClose={closeForm}>
            <BookingForm
              key={formVersion}
              mode={formMode}
              initialValues={editingBooking ? bookingToFormValues(editingBooking) : emptyBookingForm()}
              pending={isSaving}
              serverError={mutationError}
              onCancel={closeForm}
              onSubmit={submitBooking}
            />
          </Modal>
        ) : null}

        <section aria-label="Bookings list">
          {isError ? (
            <StateBlock
              kind="error"
              title={error instanceof Error ? error.message : 'Unable to load bookings.'}
              onRetry={() => void refetch()}
              retrying={isFetching}
            />
          ) : (
            <DataTable
              columns={columns}
              data={data?.data ?? []}
              isLoading={isPending}
              loadingLabel="Loading bookings…"
              emptyState={
                <StateBlock
                  kind="empty"
                  icon="box"
                  title="No bookings found"
                  description={
                    referenceFilter || statusFilter
                      ? 'Try different filters.'
                      : 'Create the first booking to allocate cargo.'
                  }
                />
              }
              getRowId={(booking) => booking.bookingId}
              ariaLabel="Bookings"
              total={data?.meta.total ?? 0}
              page={data?.meta.page ?? page}
              pageSize={data?.meta.limit ?? BOOKINGS_PAGE_LIMIT}
              onPageChange={setPage}
              itemLabel="bookings"
              highlightRowId={highlightId}
              minWidthClassName="min-w-[860px]"
              search={{
                value: referenceFilter,
                onChange: updateReferenceFilter,
                placeholder: 'Filter shipment reference...',
              }}
              toolbar={
                <Select
                  aria-label="Status"
                  value={statusFilter}
                  onValueChange={(value) => updateStatusFilter(value as BookingStatus | '')}
                  options={statusFilterOptions}
                  className="w-full bg-surface sm:w-44"
                />
              }
            />
          )}
        </section>

        <ConfirmDialog
          open={cancelTarget !== null}
          title={cancelTarget ? `Cancel booking ${cancelTarget.shipment.reference}?` : 'Cancel booking?'}
          description={
            cancelTarget
              ? `Cancelling ${cancelTarget.shipment.reference} releases its ${cancelTarget.totalAllocated} allocated pallets and marks the booking and shipment as cancelled. This action cannot be undone.`
              : ''
          }
          confirmLabel="Cancel booking"
          cancelLabel="Keep booking"
          pending={isCancelling}
          error={cancelError}
          onConfirm={confirmCancel}
          onClose={dismissCancel}
        />
      </div>
    </MainLayout>
  )
}
