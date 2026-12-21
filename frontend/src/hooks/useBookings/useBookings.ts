import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { notifyDanger, notifySuccess } from '@/components/molecules'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useFormModal } from '@/hooks/useFormModal'
import { useHighlightParam } from '@/hooks/useHighlightParam'
import {
  cancelBooking,
  createBooking,
  deleteBooking,
  listBookings,
  updateBooking,
  type Booking,
  type BookingStatus,
  type CreateBookingPayload,
  type UpdateBookingPayload,
} from '@/services/bookings'

export const BOOKINGS_PAGE_LIMIT = 10

export function useBookings() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const highlightId = useHighlightParam()
  const searchParamsString = searchParams.toString()
  const urlReference = searchParams.get('shipmentReference') ?? ''
  const formModal = useFormModal()
  const [statusFilter, setStatusFilter] = useState<BookingStatus | ''>('')
  const [referenceFilter, setReferenceFilter] = useState(urlReference)
  const [previousUrlReference, setPreviousUrlReference] = useState(urlReference)
  const [page, setPage] = useState(1)
  if (urlReference !== previousUrlReference) {
    setPreviousUrlReference(urlReference)
    setReferenceFilter(urlReference)
    setPage(1)
  }
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null)
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Booking | null>(null)
  const [mutationError, setMutationError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const debouncedReferenceFilter = useDebouncedValue(referenceFilter)
  const referenceTerm = debouncedReferenceFilter.trim()

  const invalidateBookingQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ['bookings'] })
    void queryClient.invalidateQueries({ queryKey: ['trucks'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['rescue-plans'] })
    void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
    void queryClient.invalidateQueries({ queryKey: ['emergency'] })
    void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
    void queryClient.invalidateQueries({ queryKey: ['alerts'] })
  }

  useEffect(() => {
    const currentParams = new URLSearchParams(searchParamsString)
    const currentUrlReference = currentParams.get('shipmentReference') ?? ''
    if (currentUrlReference === referenceTerm) return

    if (referenceTerm === '') {
      currentParams.delete('shipmentReference')
    } else {
      currentParams.set('shipmentReference', referenceTerm)
    }
    const queryString = currentParams.toString()
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false })
  }, [referenceTerm, pathname, router, searchParamsString])

  const query = {
    status: statusFilter === '' ? undefined : statusFilter,
    shipmentReference: referenceTerm === '' ? undefined : referenceTerm,
    page,
    limit: BOOKINGS_PAGE_LIMIT,
  }

  const listQuery = useQuery({
    queryKey: ['bookings', query],
    queryFn: () => listBookings(query),
    retry: false,
  })

  const createMutation = useMutation({
    mutationFn: (variables: { payload: CreateBookingPayload; idempotencyKey: string }) =>
      createBooking(variables.payload, variables.idempotencyKey),
    onSuccess: (result) => {
      setMutationError(null)
      setFormMode(null)
      setEditingBooking(null)
      formModal.resetForm()
      formModal.close()
      const truckLabel = result.allocations.length === 1 ? 'truck' : 'trucks'
      const allocationSummary = result.allocations
        .map((allocation) => `${allocation.truckNumber}: ${allocation.palletCount} pallets`)
        .join(', ')
      notifySuccess(
        'Booking confirmed',
        `Allocated ${result.totalAllocated} pallets across ${result.allocations.length} ${truckLabel} — ${allocationSummary}.`,
      )
      invalidateBookingQueries()
    },
    onError: (mutationFailure) => {
      setMutationError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to create booking.')
      invalidateBookingQueries()
    },
  })

  const updateMutation = useMutation({
    mutationFn: (variables: { bookingId: string; payload: UpdateBookingPayload }) =>
      updateBooking(variables.bookingId, variables.payload),
    onSuccess: (booking) => {
      setMutationError(null)
      setFormMode(null)
      setEditingBooking(null)
      formModal.close()
      notifySuccess('Booking updated', `${booking.shipment.reference} was updated successfully.`)
      invalidateBookingQueries()
    },
    onError: (mutationFailure) => {
      setMutationError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to update booking.')
      invalidateBookingQueries()
    },
  })

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => cancelBooking(bookingId),
    onSuccess: (booking) => {
      setConfirmCancelId(null)
      setMutationError(null)
      notifySuccess('Booking cancelled', `${booking.shipment.reference} cancelled.`)
      invalidateBookingQueries()
    },
    onError: (mutationFailure) => {
      setConfirmCancelId(null)
      notifyDanger(
        'Unable to cancel booking',
        mutationFailure instanceof Error ? mutationFailure.message : 'Unable to cancel booking.',
      )
      invalidateBookingQueries()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (booking: Booking) => deleteBooking(booking.bookingId),
    onSuccess: (_result, booking) => {
      setDeleteTarget(null)
      setDeleteError(null)
      notifySuccess('Booking deleted', `${booking.shipment.reference} was deleted.`)
      invalidateBookingQueries()
    },
    onError: (mutationFailure) => {
      setDeleteError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to delete booking.')
      invalidateBookingQueries()
    },
  })

  const updateReferenceFilter = (value: string) => {
    setReferenceFilter(value)
    setPage(1)
  }

  const updateStatusFilter = (value: BookingStatus | '') => {
    setStatusFilter(value)
    setPage(1)
  }

  const openForm = () => {
    createMutation.reset()
    updateMutation.reset()
    setMutationError(null)
    setEditingBooking(null)
    setFormMode('create')
    formModal.open()
  }

  const openEdit = (booking: Booking) => {
    createMutation.reset()
    updateMutation.reset()
    setMutationError(null)
    setEditingBooking(booking)
    setFormMode('edit')
    formModal.open()
  }

  const closeForm = () => {
    setFormMode(null)
    setEditingBooking(null)
    createMutation.reset()
    updateMutation.reset()
    setMutationError(null)
    formModal.close()
  }

  const submitBooking = (payload: CreateBookingPayload, idempotencyKey: string) => {
    setMutationError(null)
    if (formMode === 'edit' && editingBooking) {
      updateMutation.mutate({
        bookingId: editingBooking.bookingId,
        payload: { shipment: payload.shipment },
      })
      return
    }
    createMutation.mutate({ payload, idempotencyKey })
  }

  const requestCancel = (bookingId: string) => setConfirmCancelId(bookingId)
  const dismissCancel = () => setConfirmCancelId(null)
  const cancelBookingById = (bookingId: string) => cancelMutation.mutate(bookingId)

  const requestDelete = (booking: Booking) => {
    setDeleteError(null)
    setDeleteTarget(booking)
  }

  const dismissDelete = () => {
    if (deleteMutation.isPending) return
    setDeleteTarget(null)
    setDeleteError(null)
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    deleteMutation.mutate(deleteTarget)
  }

  return {
    statusFilter,
    referenceFilter,
    page,
    setPage,
    updateReferenceFilter,
    updateStatusFilter,
    highlightId,
    data: listQuery.data,
    isPending: listQuery.isPending,
    isError: listQuery.isError,
    error: listQuery.error,
    refetch: listQuery.refetch,
    isFetching: listQuery.isFetching,
    isFormOpen: formModal.isOpen,
    formVersion: formModal.formVersion,
    formMode,
    editingBooking,
    isSaving: createMutation.isPending || updateMutation.isPending,
    mutationError,
    openForm,
    openEdit,
    closeForm,
    submitBooking,
    confirmCancelId,
    requestCancel,
    dismissCancel,
    cancelBookingById,
    isCancelling: cancelMutation.isPending,
    deleteTarget,
    requestDelete,
    dismissDelete,
    confirmDelete,
    isDeleting: deleteMutation.isPending,
    deleteError,
  }
}
