'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Badge, Button, Icon, Select, type BadgeTone } from '@/components/atoms'
import { StateBlock } from '@/components/molecules'
import { DataTable, type DataTableColumn } from '@/components/organisms'
import { MainLayout, Modal } from '@/components/templates'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import {
  cancelBooking,
  createBooking,
  listBookings,
  type Booking,
  type BookingCreation,
  type BookingStatus,
} from '@/services/bookings'
import { formatTemperatureRange } from '@/utils/Format.Utils'
import { BookingForm } from './Parts/BookingForm.Component'
import { emptyBookingForm, formatBookingDate } from './Bookings.Services'

const PAGE_LIMIT = 10

const statusFilterOptions = [
  { value: '', label: 'All statuses' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'DISRUPTED', label: 'Disrupted' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const statusMeta: Record<BookingStatus, { label: string; tone: BadgeTone }> = {
  CONFIRMED: { label: 'Confirmed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  DISRUPTED: { label: 'Disrupted', tone: 'danger' },
  COMPLETED: { label: 'Completed', tone: 'info' },
}

const bookingColumns: DataTableColumn<Booking>[] = [
  {
    id: 'reference',
    accessorFn: (booking) => booking.shipment.reference,
    header: 'Reference',
    cell: ({ row }) => <span className="font-semibold text-text-primary">{row.original.shipment.reference}</span>,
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
    header: 'Temp. Range',
    cell: ({ row }) => (
      <span className="text-slate-600">
        {formatTemperatureRange(row.original.shipment.requiredMinTemp, row.original.shipment.requiredMaxTemp)}
      </span>
    ),
  },
  {
    id: 'pallets',
    accessorFn: (booking) => booking.totalAllocated,
    header: 'Pallets',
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
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<BookingStatus | ''>('')
  const [referenceFilter, setReferenceFilter] = useState('')
  const [page, setPage] = useState(1)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formVersion, setFormVersion] = useState(0)
  const [notice, setNotice] = useState<string | null>(null)
  const [creation, setCreation] = useState<BookingCreation | null>(null)
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null)
  const [mutationError, setMutationError] = useState<string | null>(null)
  const debouncedReferenceFilter = useDebouncedValue(referenceFilter, 300)
  const referenceTerm = debouncedReferenceFilter.trim()

  const query = {
    status: statusFilter === '' ? undefined : statusFilter,
    shipmentReference: referenceTerm === '' ? undefined : referenceTerm,
    page,
    limit: PAGE_LIMIT,
  }

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['bookings', query],
    queryFn: () => listBookings(query),
    retry: false,
  })

  const createMutation = useMutation({
    mutationFn: (variables: { payload: Parameters<typeof createBooking>[0]; idempotencyKey: string }) =>
      createBooking(variables.payload, variables.idempotencyKey),
    onSuccess: (result) => {
      setCreation(result)
      setIsFormOpen(false)
      setNotice(null)
      setMutationError(null)
      setFormVersion((version) => version + 1)
      void queryClient.invalidateQueries({ queryKey: ['bookings'] })
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (mutationFailure) => {
      setMutationError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to create booking.')
    },
  })

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => cancelBooking(bookingId),
    onSuccess: (booking) => {
      setConfirmCancelId(null)
      setNotice(`${booking.shipment.reference} cancelled.`)
      setMutationError(null)
      void queryClient.invalidateQueries({ queryKey: ['bookings'] })
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (mutationFailure) => {
      setConfirmCancelId(null)
      setMutationError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to cancel booking.')
      void queryClient.invalidateQueries({ queryKey: ['bookings'] })
    },
  })

  const openForm = () => {
    setCreation(null)
    setMutationError(null)
    setNotice(null)
    setFormVersion((version) => version + 1)
    setIsFormOpen(true)
  }

  const closeForm = () => {
    setIsFormOpen(false)
    createMutation.reset()
    setMutationError(null)
  }

  const handleSubmit = (payload: Parameters<typeof createBooking>[0], idempotencyKey: string) => {
    setMutationError(null)
    createMutation.mutate({ payload, idempotencyKey })
  }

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
        const isConfirming = confirmCancelId === booking.bookingId
        if (!canCancel) return <span className="text-slate-400">—</span>
        if (isConfirming) {
          return (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                variant="destructive"
                size="sm"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate(booking.bookingId)}>
                {cancelMutation.isPending ? 'Cancelling…' : 'Confirm cancel'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={cancelMutation.isPending}
                onClick={() => setConfirmCancelId(null)}>
                Keep
              </Button>
            </div>
          )
        }
        return (
          <Button
            variant="destructive"
            size="sm"
            disabled={cancelMutation.isPending}
            onClick={() => setConfirmCancelId(booking.bookingId)}>
            Cancel
          </Button>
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
              Book pallet slots atomically, inspect allocations and cancel shipments.
            </p>
          </div>
          <Button onClick={openForm}>
            <Icon name="plus" size={16} strokeWidth={2} />
            New Booking
          </Button>
        </div>

        {notice ? (
          <p
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
            role="status">
            {notice}
          </p>
        ) : null}

        {mutationError && !isFormOpen ? (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
            {mutationError}
          </p>
        ) : null}

        {creation ? (
          <section
            className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800"
            aria-label="Booking result"
            role="status">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="m-0 text-base font-bold">Booking confirmed</h2>
              <button
                type="button"
                className="cursor-pointer rounded text-xs font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                onClick={() => setCreation(null)}>
                Dismiss
              </button>
            </div>
            <p className="m-0">
              Allocated {creation.totalAllocated} pallets across {creation.allocations.length}{' '}
              {creation.allocations.length === 1 ? 'truck' : 'trucks'}.
            </p>
            <ul className="m-0 list-none space-y-1 p-0">
              {creation.allocations.map((allocation) => (
                <li key={allocation.truckId} className="text-xs">
                  {allocation.truckNumber}: {allocation.palletCount} pallets
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {isFormOpen ? (
          <Modal
            open
            title="New Booking"
            description="Allocate pallet slots atomically across eligible trucks."
            size="lg"
            closeDisabled={createMutation.isPending}
            onClose={closeForm}>
            <BookingForm
              key={formVersion}
              initialValues={emptyBookingForm()}
              pending={createMutation.isPending}
              serverError={mutationError}
              onCancel={closeForm}
              onSubmit={handleSubmit}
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
              pageSize={data?.meta.limit ?? PAGE_LIMIT}
              onPageChange={setPage}
              itemLabel="bookings"
              minWidthClassName="min-w-[860px]"
              search={{
                value: referenceFilter,
                onChange: (value) => {
                  setReferenceFilter(value)
                  setPage(1)
                },
                placeholder: 'Filter shipment reference...',
              }}
              toolbar={
                <Select
                  aria-label="Status"
                  value={statusFilter}
                  onValueChange={(value) => {
                    setStatusFilter(value as BookingStatus | '')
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
