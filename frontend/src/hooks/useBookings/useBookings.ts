import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifyDanger, notifySuccess } from '@/components/molecules'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useFormModal } from '@/hooks/useFormModal'
import { cancelBooking, createBooking, listBookings, type BookingStatus } from '@/services/bookings'

export const BOOKINGS_PAGE_LIMIT = 10

export function useBookings() {
  const queryClient = useQueryClient()
  const formModal = useFormModal()
  const [statusFilter, setStatusFilter] = useState<BookingStatus | ''>('')
  const [referenceFilter, setReferenceFilter] = useState('')
  const [page, setPage] = useState(1)
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null)
  const [mutationError, setMutationError] = useState<string | null>(null)
  const debouncedReferenceFilter = useDebouncedValue(referenceFilter)
  const referenceTerm = debouncedReferenceFilter.trim()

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
    mutationFn: (variables: { payload: Parameters<typeof createBooking>[0]; idempotencyKey: string }) =>
      createBooking(variables.payload, variables.idempotencyKey),
    onSuccess: (result) => {
      setMutationError(null)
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
      void queryClient.invalidateQueries({ queryKey: ['bookings'] })
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (mutationFailure) => {
      setMutationError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to create booking.')
      void queryClient.invalidateQueries({ queryKey: ['bookings'] })
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => cancelBooking(bookingId),
    onSuccess: (booking) => {
      setConfirmCancelId(null)
      setMutationError(null)
      notifySuccess('Booking cancelled', `${booking.shipment.reference} cancelled.`)
      void queryClient.invalidateQueries({ queryKey: ['bookings'] })
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (mutationFailure) => {
      setConfirmCancelId(null)
      notifyDanger(
        'Unable to cancel booking',
        mutationFailure instanceof Error ? mutationFailure.message : 'Unable to cancel booking.',
      )
      void queryClient.invalidateQueries({ queryKey: ['bookings'] })
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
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
    setMutationError(null)
    formModal.open()
  }

  const closeForm = () => {
    formModal.close()
    createMutation.reset()
    setMutationError(null)
  }

  const submitBooking = (payload: Parameters<typeof createBooking>[0], idempotencyKey: string) => {
    setMutationError(null)
    createMutation.mutate({ payload, idempotencyKey })
  }

  const requestCancel = (bookingId: string) => setConfirmCancelId(bookingId)
  const dismissCancel = () => setConfirmCancelId(null)
  const cancelBookingById = (bookingId: string) => cancelMutation.mutate(bookingId)

  return {
    statusFilter,
    referenceFilter,
    page,
    setPage,
    updateReferenceFilter,
    updateStatusFilter,
    data: listQuery.data,
    isPending: listQuery.isPending,
    isError: listQuery.isError,
    error: listQuery.error,
    refetch: listQuery.refetch,
    isFetching: listQuery.isFetching,
    isFormOpen: formModal.isOpen,
    formVersion: formModal.formVersion,
    isCreating: createMutation.isPending,
    mutationError,
    openForm,
    closeForm,
    submitBooking,
    confirmCancelId,
    requestCancel,
    dismissCancel,
    cancelBookingById,
    isCancelling: cancelMutation.isPending,
  }
}
