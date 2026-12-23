import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { notifyDanger, notifySuccess } from '@/components/molecules'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useFormModal } from '@/hooks/useFormModal'
import { useHighlightParam } from '@/hooks/useHighlightParam'
import { ApiError } from '@/services/http'
import {
  createTruck,
  deleteTruck,
  listTrucks,
  updateTruck,
  type CreateTruckPayload,
  type Truck,
  type TruckStatus,
} from '@/services/trucks'

export const TRUCKS_PAGE_LIMIT = 10

export function useTrucks() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const highlightId = useHighlightParam()
  const searchParamsString = searchParams.toString()
  const urlSearch = searchParams.get('search') ?? ''
  const formModal = useFormModal()
  const [search, setSearch] = useState(urlSearch)
  const [previousUrlSearch, setPreviousUrlSearch] = useState(urlSearch)
  const [statusFilter, setStatusFilter] = useState<TruckStatus | ''>('')
  const [page, setPage] = useState(1)
  if (urlSearch !== previousUrlSearch) {
    setPreviousUrlSearch(urlSearch)
    setSearch(urlSearch)
    setPage(1)
  }
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
  const [editingTruck, setEditingTruck] = useState<Truck | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Truck | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const debouncedSearch = useDebouncedValue(search)
  const searchTerm = debouncedSearch.trim()

  useEffect(() => {
    const currentParams = new URLSearchParams(searchParamsString)
    const currentUrlSearch = currentParams.get('search') ?? ''
    if (currentUrlSearch === searchTerm) return

    if (searchTerm === '') {
      currentParams.delete('search')
    } else {
      currentParams.set('search', searchTerm)
    }
    const queryString = currentParams.toString()
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false })
  }, [searchTerm, pathname, router, searchParamsString])

  const query = {
    search: searchTerm === '' ? undefined : searchTerm,
    status: statusFilter === '' ? undefined : statusFilter,
    page,
    limit: TRUCKS_PAGE_LIMIT,
  }

  const listQuery = useQuery({
    queryKey: ['trucks', query],
    queryFn: () => listTrucks(query),
    retry: false,
  })

  const mutation = useMutation({
    mutationFn: (variables: {
      mode: 'create' | 'edit'
      truckId?: string
      payload: CreateTruckPayload & { expectedVersion?: number }
    }) =>
      variables.mode === 'create'
        ? createTruck(variables.payload)
        : updateTruck(variables.truckId as string, variables.payload),
    onSuccess: (saved, variables) => {
      setFormMode(null)
      setEditingTruck(null)
      formModal.close()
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
    onError: (mutationFailure, variables) => {
      notifyDanger(
        'Unable to save truck',
        mutationFailure instanceof Error ? mutationFailure.message : 'Unable to save truck.',
      )
      if (variables.mode === 'edit') {
        void queryClient.invalidateQueries({ queryKey: ['trucks'] })
        if (variables.truckId) {
          void queryClient.invalidateQueries({ queryKey: ['truck', variables.truckId] })
        }
        if (mutationFailure instanceof ApiError && mutationFailure.code === 'TRUCK_VERSION_CONFLICT') {
          setFormMode(null)
          setEditingTruck(null)
          formModal.close()
        }
      }
    },
  })

  const invalidateTruckDeletionQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ['trucks'] })
    void queryClient.invalidateQueries({ queryKey: ['bookings'] })
    void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
    void queryClient.invalidateQueries({ queryKey: ['emergency'] })
    void queryClient.invalidateQueries({ queryKey: ['rescue-plans'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['alerts'] })
    void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
  }

  const deleteMutation = useMutation({
    mutationFn: (truck: Truck) => deleteTruck(truck.id),
    onSuccess: (_result, truck) => {
      setDeleteTarget(null)
      setDeleteError(null)
      notifySuccess('Truck deleted', `${truck.truckNumber} was deleted.`)
      invalidateTruckDeletionQueries()
    },
    onError: (mutationFailure) => {
      setDeleteError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to delete truck.')
      invalidateTruckDeletionQueries()
    },
  })

  const updateSearch = (value: string) => {
    setSearch(value)
    setPage(1)
  }

  const updateStatusFilter = (value: TruckStatus | '') => {
    setStatusFilter(value)
    setPage(1)
  }

  const openCreate = () => {
    mutation.reset()
    setEditingTruck(null)
    setFormMode('create')
    formModal.open()
  }

  const openEdit = (truck: Truck) => {
    mutation.reset()
    setEditingTruck(truck)
    setFormMode('edit')
    formModal.open()
  }

  const closeForm = () => {
    setFormMode(null)
    setEditingTruck(null)
    mutation.reset()
    formModal.close()
  }

  const submitTruck = (payload: CreateTruckPayload) => {
    if (formMode === 'edit' && editingTruck) {
      mutation.mutate({
        mode: 'edit',
        truckId: editingTruck.id,
        payload: { ...payload, expectedVersion: editingTruck.version },
      })
    } else {
      mutation.mutate({ mode: 'create', payload })
    }
  }

  const requestDelete = (truck: Truck) => {
    setDeleteError(null)
    setDeleteTarget(truck)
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
    search,
    statusFilter,
    page,
    setPage,
    updateSearch,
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
    editingTruck,
    isSaving: mutation.isPending,
    serverError: mutation.isError
      ? mutation.error instanceof Error
        ? mutation.error.message
        : 'Unable to save truck.'
      : null,
    openCreate,
    openEdit,
    closeForm,
    submitTruck,
    deleteTarget,
    requestDelete,
    dismissDelete,
    confirmDelete,
    isDeleting: deleteMutation.isPending,
    deleteError,
  }
}
