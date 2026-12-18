'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Badge, Button, Icon, Input, Label, Select, type BadgeTone } from '@/components/atoms'
import { StateBlock } from '@/components/molecules'
import { MainLayout, Modal } from '@/components/templates'
import {
  cancelBooking,
  createBooking,
  listBookings,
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

  const query = {
    status: statusFilter === '' ? undefined : statusFilter,
    shipmentReference: referenceFilter.trim() === '' ? undefined : referenceFilter.trim(),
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

  const totalPages = data ? Math.max(1, Math.ceil(data.meta.total / Math.max(1, data.meta.limit))) : 1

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

        <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card" aria-label="Bookings list">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="w-full sm:max-w-sm">
              <Label
                htmlFor="bookings-reference-filter"
                className="mb-1.5 block text-xs leading-normal font-medium text-text-secondary">
                Shipment reference
              </Label>
              <Input
                id="bookings-reference-filter"
                value={referenceFilter}
                onChange={(event) => {
                  setReferenceFilter(event.target.value)
                  setPage(1)
                }}
                placeholder="Search by reference"
              />
            </div>
            <div className="w-full sm:w-44">
              <Label
                htmlFor="bookings-status-filter"
                className="mb-1.5 block text-xs leading-normal font-medium text-text-secondary">
                Status
              </Label>
              <Select
                id="bookings-status-filter"
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value as BookingStatus | '')
                  setPage(1)
                }}
                options={statusFilterOptions}
                className="bg-white"
              />
            </div>
          </div>

          {isPending ? (
            <StateBlock kind="loading" title="Loading bookings…" />
          ) : isError ? (
            <StateBlock
              kind="error"
              title={error instanceof Error ? error.message : 'Unable to load bookings.'}
              onRetry={() => void refetch()}
              retrying={isFetching}
            />
          ) : !data || data.data.length === 0 ? (
            <StateBlock
              kind="empty"
              title="No bookings found"
              description={
                referenceFilter || statusFilter
                  ? 'Try different filters.'
                  : 'Create the first booking to allocate cargo.'
              }
            />
          ) : (
            <>
              <div className="custom-scroll -mx-5 overflow-x-auto px-5">
                <table className="w-full min-w-[860px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                      <th className="pr-3 pb-3">Reference</th>
                      <th className="pr-3 pb-3">Route</th>
                      <th className="pr-3 pb-3">Temp. Range</th>
                      <th className="pr-3 pb-3">Pallets</th>
                      <th className="pr-3 pb-3">Status</th>
                      <th className="pr-3 pb-3">Allocations</th>
                      <th className="pr-3 pb-3">Created</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {data.data.map((booking) => {
                      const meta = statusMeta[booking.status]
                      const canCancel = booking.status === 'CONFIRMED' || booking.status === 'DISRUPTED'
                      const isConfirming = confirmCancelId === booking.bookingId
                      return (
                        <tr key={booking.bookingId} className="transition-colors hover:bg-slate-50/80">
                          <td className="py-3.5 pr-3 font-semibold text-text-primary">{booking.shipment.reference}</td>
                          <td className="py-3.5 pr-3 text-slate-600">
                            {booking.shipment.origin} → {booking.shipment.destination}
                          </td>
                          <td className="py-3.5 pr-3 text-slate-600">
                            {formatTemperatureRange(booking.shipment.requiredMinTemp, booking.shipment.requiredMaxTemp)}
                          </td>
                          <td className="py-3.5 pr-3 text-slate-600">{booking.totalAllocated}</td>
                          <td className="py-3.5 pr-3">
                            <Badge label={meta.label} tone={meta.tone} />
                          </td>
                          <td className="py-3.5 pr-3 text-slate-600">
                            {booking.allocations.length > 0
                              ? booking.allocations
                                  .map((allocation) => `${allocation.truckNumber} (${allocation.palletCount})`)
                                  .join(', ')
                              : '—'}
                          </td>
                          <td className="py-3.5 pr-3 text-slate-600">{formatBookingDate(booking.createdAt)}</td>
                          <td className="py-3.5 text-right">
                            {canCancel ? (
                              isConfirming ? (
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
                              ) : (
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  disabled={cancelMutation.isPending}
                                  onClick={() => setConfirmCancelId(booking.bookingId)}>
                                  Cancel
                                </Button>
                              )
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span>
                  Page {data.meta.page} of {totalPages} · {data.meta.total} bookings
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
