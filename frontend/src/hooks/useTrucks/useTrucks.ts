import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifyDanger, notifySuccess } from '@/components/molecules'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useFormModal } from '@/hooks/useFormModal'
import {
  createTruck,
  listTrucks,
  updateTruck,
  type CreateTruckPayload,
  type Truck,
  type TruckStatus,
} from '@/services/trucks'

export const TRUCKS_PAGE_LIMIT = 10

export function useTrucks() {
  const queryClient = useQueryClient()
  const formModal = useFormModal()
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
    limit: TRUCKS_PAGE_LIMIT,
  }

  const listQuery = useQuery({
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
    onError: (mutationFailure) => {
      notifyDanger(
        'Unable to save truck',
        mutationFailure instanceof Error ? mutationFailure.message : 'Unable to save truck.',
      )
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
      mutation.mutate({ mode: 'edit', truckId: editingTruck.id, payload })
    } else {
      mutation.mutate({ mode: 'create', payload })
    }
  }

  return {
    search,
    statusFilter,
    page,
    setPage,
    updateSearch,
    updateStatusFilter,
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
  }
}
